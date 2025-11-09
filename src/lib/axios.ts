import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Create axios instance with enhanced configuration
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 120000, // 2 minutes timeout (increased from 30s)
  maxContentLength: 50 * 1024 * 1024, // 50MB
  maxBodyLength: 50 * 1024 * 1024, // 50MB
  withCredentials: true,
  // Enable keep-alive
  httpAgent: undefined, // Will use default Node.js http agent
  httpsAgent: undefined, // Will use default Node.js https agent
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    // Try multiple token storage keys for compatibility
    const token = localStorage.getItem('niryah_token') || 
                  localStorage.getItem('token') || 
                  localStorage.getItem('access_token') ||
                  localStorage.getItem('accessToken');
    
    if (token) {
      // Clean the token (remove any quotes or extra spaces)
      const cleanToken = token.replace(/^["']|["']$/g, '').trim();
      config.headers.Authorization = `Bearer ${cleanToken}`;
    }
    
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors and token expiration
api.interceptors.response.use(
  (response) => {
    // Check if token is expiring soon
    const tokenExpiringSoon = response.headers['x-token-expiring-soon'];
    const expiresIn = response.headers['x-token-expires-in'];
    
    if (tokenExpiringSoon === 'true' && expiresIn) {
      const minutesRemaining = Math.floor(parseInt(expiresIn) / 60);
      console.warn(`⚠️ Token expiring in ${minutesRemaining} minutes. Please save your work.`);
      
      // Show warning to user if less than 30 minutes remaining
      if (minutesRemaining < 30) {
        console.warn('Session expiring soon. Please save your work and refresh the page.');
      }
    }
    
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    // Handle network errors (server down, no internet, etc.) - AUTO RETRY
    if (!error.response) {
      console.error('🔴 Network error - attempting to reconnect...');
      
      // Auto-retry network errors up to 3 times
      if (!originalRequest._retryCount) {
        originalRequest._retryCount = 0;
      }
      
      if (originalRequest._retryCount < 3) {
        originalRequest._retryCount++;
        console.log(`🔄 Retry attempt ${originalRequest._retryCount}/3...`);
        
        // Wait before retrying (exponential backoff)
        await new Promise(resolve => setTimeout(resolve, 1000 * originalRequest._retryCount));
        
        return api(originalRequest);
      }
      
      console.error('❌ Server unreachable after 3 retries');
      return Promise.reject({
        response: {
          data: {
            success: false,
            message: 'Unable to connect to server. The server may be temporarily unavailable. Please try again.',
            code: 'NETWORK_ERROR'
          }
        }
      });
    }

    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      const errorCode = error.response?.data?.code;
      const errorMessage = error.response?.data?.message;
      
      console.log('🔴 401 Unauthorized:', { code: errorCode, message: errorMessage });
      
      // Only redirect to login if token is actually invalid/expired
      if (
        errorCode === 'TOKEN_EXPIRED' || 
        errorCode === 'INVALID_TOKEN' || 
        errorCode === 'USER_NOT_FOUND' ||
        errorCode === 'NO_TOKEN' ||
        errorCode === 'TOKEN_VERIFICATION_FAILED'
      ) {
        console.log('🔴 Clearing session due to:', errorCode);
        
        // Clear all possible token storage keys
        localStorage.removeItem('niryah_token');
        localStorage.removeItem('niryah_user');
        localStorage.removeItem('token');
        localStorage.removeItem('access_token');
        localStorage.removeItem('accessToken');
        
        // Only redirect if not already on login page
        if (!window.location.pathname.includes('/login') && window.location.pathname !== '/') {
          console.log('🔄 Redirecting to login...');
          alert('Your session has expired. Please login again.');
          window.location.href = '/';
        }
      }
      
      return Promise.reject(error);
    }

    // Handle 500 Internal Server Error - retry with backoff
    if (error.response?.status === 500) {
      if (!originalRequest._serverRetryCount) {
        originalRequest._serverRetryCount = 0;
      }
      
      if (originalRequest._serverRetryCount < 2) {
        originalRequest._serverRetryCount++;
        console.log(`🔄 Server error - retry ${originalRequest._serverRetryCount}/2...`);
        
        // Wait before retrying (2 seconds, then 4 seconds)
        await new Promise(resolve => setTimeout(resolve, 2000 * originalRequest._serverRetryCount));
        
        return api(originalRequest);
      }
    }

    // Handle timeout errors - retry once
    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      if (!originalRequest._timeoutRetry) {
        originalRequest._timeoutRetry = true;
        console.log('⏱️  Request timeout - retrying with extended timeout...');
        
        // Increase timeout for retry
        originalRequest.timeout = 180000; // 3 minutes
        
        await new Promise(resolve => setTimeout(resolve, 2000));
        return api(originalRequest);
      }
      
      console.error('❌ Request timed out after retry');
      return Promise.reject({
        response: {
          data: {
            success: false,
            message: 'Request timed out. The server is processing your request but it\'s taking longer than expected.',
            code: 'TIMEOUT'
          }
        }
      });
    }

    // Handle 503 Service Unavailable - retry
    if (error.response?.status === 503) {
      if (!originalRequest._serviceRetryCount) {
        originalRequest._serviceRetryCount = 0;
      }
      
      if (originalRequest._serviceRetryCount < 3) {
        originalRequest._serviceRetryCount++;
        console.log(`🔄 Service unavailable - retry ${originalRequest._serviceRetryCount}/3...`);
        
        await new Promise(resolve => setTimeout(resolve, 3000 * originalRequest._serviceRetryCount));
        return api(originalRequest);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
