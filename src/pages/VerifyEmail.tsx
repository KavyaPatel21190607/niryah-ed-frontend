import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { CheckCircle2, XCircle, Loader2, Mail } from 'lucide-react';
import { toast } from 'sonner';

export const VerifyEmail = () => {
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        // Get token from URL
        const params = new URLSearchParams(window.location.search);
        const token = params.get('token');

        if (!token) {
          setStatus('error');
          setMessage('Invalid verification link');
          return;
        }

        // Verify email
        const response = await authAPI.verifyEmail(token);
        setStatus('success');
        setMessage(response.data?.message || 'Email verified successfully!');
        toast.success('Email verified! You can now login.');

        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate('/login');
        }, 3000);
      } catch (error: any) {
        setStatus('error');
        setMessage(error.response?.data?.message || 'Email verification failed');
        toast.error('Verification failed');
      }
    };

    verifyEmail();
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">Email Verification</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6 text-center">
            {status === 'verifying' && (
              <>
                <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2">Verifying Your Email</h3>
                  <p className="text-sm text-gray-600">Please wait while we verify your email address...</p>
                </div>
              </>
            )}

            {status === 'success' && (
              <>
                <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-green-700">Email Verified!</h3>
                  <p className="text-sm text-gray-600 mb-4">{message}</p>
                  <p className="text-xs text-gray-500">Redirecting to login page...</p>
                </div>
                <Button onClick={() => navigate('/login')} className="w-full">
                  Go to Login
                </Button>
              </>
            )}

            {status === 'error' && (
              <>
                <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                  <XCircle className="h-8 w-8 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold mb-2 text-red-700">Verification Failed</h3>
                  <p className="text-sm text-gray-600 mb-4">{message}</p>
                  <p className="text-xs text-gray-500">The link may have expired or is invalid.</p>
                </div>
                <div className="space-y-2">
                  <Button onClick={() => navigate('/login')} className="w-full">
                    Back to Login
                  </Button>
                  <p className="text-xs text-gray-500">
                    Need help? Contact support@niryah.com
                  </p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
