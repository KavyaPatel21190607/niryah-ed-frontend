import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { authAPI } from '../services/api';
import { toast } from 'sonner';
import { initializeSocket, disconnectSocket } from '../services/socket';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (name: string, email: string, password: string, role?: string) => Promise<boolean>;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('niryah_token');
    const storedUser = localStorage.getItem('niryah_user');
    
    console.log('AuthContext: Checking for stored token');
    
    if (token && storedUser) {
      // Verify token is valid by fetching current user
      fetchCurrentUser();
    } else {
      // No token or user data, clear everything to be safe
      console.log('AuthContext: No valid session, clearing storage');
      clearAllStorage();
      setLoading(false);
    }
  }, []);

  const clearAllStorage = () => {
    console.log('AuthContext: Clearing all localStorage');
    localStorage.removeItem('niryah_token');
    localStorage.removeItem('niryah_user');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    // Clear anything else that might be there
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.toLowerCase().includes('token') || key.toLowerCase().includes('auth')) {
        localStorage.removeItem(key);
      }
    });
  };

  const fetchCurrentUser = async () => {
    try {
      console.log('AuthContext: Fetching current user...');
      const response = await authAPI.getMe();
      if (response.data.success && response.data.user) {
        console.log('AuthContext: Valid user session found:', response.data.user.email);
        setUser(response.data.user);
        
        // Initialize Socket.IO for real-time features
        const token = localStorage.getItem('niryah_token');
        if (token) {
          try {
            initializeSocket(token);
          } catch (error) {
            console.error('Failed to initialize socket:', error);
          }
        }
      } else {
        // Invalid response, clear everything
        console.log('AuthContext: Invalid response, clearing session');
        clearAllStorage();
        setUser(null);
      }
    } catch (error) {
      console.error('AuthContext: Failed to fetch user, clearing session:', error);
      clearAllStorage();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      console.log('AuthContext: Attempting login for:', email);
      const response = await authAPI.login({ email, password });
      
      // Check if email verification is required
      if (response.data.requiresVerification) {
        toast.error(response.data.message || 'Please verify your email before logging in');
        return false;
      }
      
      if (response.data.success && response.data.token && response.data.user) {
        const { token, user: userData } = response.data;
        console.log('AuthContext: Login successful, storing session for:', userData.email);
        
        localStorage.setItem('niryah_token', token);
        localStorage.setItem('niryah_user', JSON.stringify(userData));
        setUser(userData);
        
        // Initialize Socket.IO for real-time features
        try {
          initializeSocket(token);
        } catch (error) {
          console.error('Failed to initialize socket:', error);
        }
        
        toast.success(`Welcome back, ${userData.name}!`);
        return true;
      } else {
        console.error('AuthContext: Invalid login response');
        toast.error('Invalid login response from server');
        return false;
      }
    } catch (error: any) {
      console.error('AuthContext: Login error:', error);
      const message = error.response?.data?.message || 'Login failed';
      
      // Show special message for email verification
      if (error.response?.data?.requiresVerification) {
        toast.error('Please verify your email before logging in. Check your inbox!', {
          duration: 5000,
        });
      } else {
        toast.error(message);
      }
      return false;
    }
  };

  const logout = () => {
    console.log('AuthContext: Logging out user');
    setUser(null);
    clearAllStorage();
    
    // Disconnect Socket.IO
    try {
      disconnectSocket();
    } catch (error) {
      console.error('Failed to disconnect socket:', error);
    }
    
    toast.success('Logged out successfully');
    // Force reload to clear all state
    window.location.href = '/';
  };

  const register = async (name: string, email: string, password: string, role: string = 'student'): Promise<boolean> => {
    try {
      const response = await authAPI.register({ name, email, password, role });
      if (response.data.success) {
        // Don't store token or login user - they need to verify email first
        if (response.data.requiresVerification) {
          toast.success('Registration successful! Please check your email to verify your account.', {
            duration: 5000,
          });
          return true;
        }
        
        // Fallback for old behavior (if verification is not required)
        const { token, user: userData } = response.data;
        if (token && userData) {
          localStorage.setItem('niryah_token', token);
          localStorage.setItem('niryah_user', JSON.stringify(userData));
          setUser(userData);
        }
        toast.success('Registration successful!');
        return true;
      }
      return false;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Registration failed';
      toast.error(message);
      return false;
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      localStorage.setItem('niryah_user', JSON.stringify(updatedUser));
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
