import { useEffect, useState } from 'react';
import { useNavigation } from '../context/NavigationContext';
import { authAPI } from '../services/api';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';

export const EmailVerification = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const { navigateTo } = useNavigation();

  useEffect(() => {
    verifyEmail();
  }, []);

  const verifyEmail = async () => {
    try {
      // Get token from URL
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token');

      if (!token) {
        setStatus('error');
        setMessage('Invalid verification link. No token provided.');
        return;
      }

      console.log('🔍 Verifying email with token...');
      
      // Call backend API to verify email
      const response = await authAPI.verifyEmail(token);
      
      if (response.data.success) {
        console.log('✅ Email verified successfully!');
        setStatus('success');
        setMessage(response.data.message || 'Email verified successfully! You can now log in.');
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          window.location.href = '/';
        }, 3000);
      } else {
        setStatus('error');
        setMessage(response.data.message || 'Email verification failed.');
      }
    } catch (error: any) {
      console.error('❌ Email verification error:', error);
      setStatus('error');
      setMessage(
        error.response?.data?.message || 
        'Email verification failed. The link may be invalid or expired.'
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Email Verification</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-6">
          {status === 'loading' && (
            <>
              <Loader2 className="h-16 w-16 animate-spin text-blue-600" />
              <p className="text-center text-gray-600">
                Verifying your email address...
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="rounded-full bg-green-100 p-4">
                <CheckCircle className="h-16 w-16 text-green-600" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold text-green-600">
                  Verification Successful! 🎉
                </h3>
                <p className="text-gray-600">{message}</p>
                <p className="text-sm text-gray-500">
                  Redirecting to login page...
                </p>
              </div>
              <Button 
                onClick={() => window.location.href = '/'}
                className="w-full"
              >
                Go to Login
              </Button>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="rounded-full bg-red-100 p-4">
                <XCircle className="h-16 w-16 text-red-600" />
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-semibold text-red-600">
                  Verification Failed
                </h3>
                <p className="text-gray-600">{message}</p>
              </div>
              <div className="flex flex-col gap-2 w-full">
                <Button 
                  onClick={() => window.location.href = '/'}
                  className="w-full"
                >
                  Go to Login
                </Button>
                <Button 
                  onClick={() => window.location.href = '/'}
                  variant="outline"
                  className="w-full"
                >
                  Register Again
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
