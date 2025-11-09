import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useNavigation } from '../../context/NavigationContext';
import { courseAPI, paymentAPI, enrollmentAPI } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Separator } from '../../components/ui/separator';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { 
  IndianRupee, 
  Shield, 
  CheckCircle,
  ChevronLeft,
  Smartphone,
  Copy,
  AlertCircle,
  QrCode
} from 'lucide-react';
import { ImageWithFallback } from '../../components/figma/ImageWithFallback';
import { toast } from 'sonner';

// UPI ID Configuration
const UPI_ID = import.meta.env.VITE_UPI_ID || '7698929831@fam';
const UPI_NAME = import.meta.env.VITE_UPI_NAME || 'Niryah Education';

export const Payment = () => {
  const { pageData, navigateTo, setPageData } = useNavigation();
  const [course, setCourse] = useState<any>(null);
  const [processing, setProcessing] = useState(false);
  const [upiTransactionId, setUpiTransactionId] = useState('');
  const [showVerification, setShowVerification] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentId, setPaymentId] = useState('');
  const [qrRetries, setQrRetries] = useState(0);
  
  const initialCourse = pageData?.course;

  useEffect(() => {
    if (initialCourse) {
      fetchCourseDetails();
    }
  }, [initialCourse]);

  const fetchCourseDetails = async () => {
    try {
      setLoading(true);
      console.log('💳 Payment: Fetching course details...');
      
      const courseId = initialCourse._id || initialCourse.id;
      const fullCourse = await courseAPI.getById(courseId);
      
      console.log('✅ Payment: Course loaded:', fullCourse.title, '- Price: ₹' + fullCourse.price);
      setCourse(fullCourse);
    } catch (error: any) {
      console.error('❌ Failed to fetch course details:', error);
      toast.error('Failed to load course details');
    } finally {
      setLoading(false);
    }
  };

    const generateUPILink = (): { upiLink: string; transactionRef: string } => {
    if (!course) return { upiLink: '', transactionRef: '' };
    
    const amount = course.price || 0;
    const transactionRef = `NIRYAH-${Date.now()}`;
    const upiLink = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${amount}&tn=Payment%20for%20${encodeURIComponent(course.title)}&tr=${transactionRef}`;
    
    return { upiLink, transactionRef };
  };

  const generateQRCode = (upiString: string): string => {
    // Use the most reliable QR service - QR Server
    const qrData = encodeURIComponent(upiString);
    console.log('🔍 Generating QR for UPI string:', upiString);
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrData}&format=png&margin=0&bgcolor=FFFFFF&color=000000`;
    console.log('🔗 QR URL:', qrUrl);
    return qrUrl;
  };

  const handleQRError = (e: any) => {
    console.log('❌ QR code failed to load, trying fallback...', qrRetries);
    const upiString = upiLink;
    const qrData = encodeURIComponent(upiString);
    
    const fallbackUrls = [
      `https://quickchart.io/qr?text=${qrData}&size=300&format=png`,
      `https://chart.googleapis.com/chart?chs=300x300&cht=qr&chl=${qrData}&choe=UTF-8`,
      `https://qr-generator.qrcode.studio/qr/create?download=false&data=${qrData}&size=300`,
      // Simple working QR service
      `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${qrData}&format=png&bgcolor=white&color=black&margin=10`
    ];
    
    if (qrRetries < fallbackUrls.length) {
      console.log(`🔄 Trying fallback ${qrRetries + 1}:`, fallbackUrls[qrRetries]);
      e.currentTarget.src = fallbackUrls[qrRetries];
      setQrRetries(prev => prev + 1);
    } else {
      console.log('❌ All QR services failed');
      // Show a placeholder
      e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDMwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbGw9IiNmOWZhZmIiIHN0cm9rZT0iI2Q1ZDVkNSIgc3Ryb2tlLXdpZHRoPSIyIi8+PGNpcmNsZSBjeD0iMTUwIiBjeT0iMTIwIiByPSI0MCIgZmlsbD0iI2Y1OWU0YiIvPjx0ZXh0IHg9IjE1MCIgeT0iMTMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMzAiIGZpbGw9IndoaXRlIj7wn5OxPC90ZXh0Pjx0ZXh0IHg9IjE1MCIgeT0iMTgwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IiM2YjcyODAiPkNhbid0IGxvYWQgUVI8L3RleHQ+PHRleHQgeD0iMTUwIiB5PSIyMTAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzZiNzI4MCI+VXNlIE9wdGlvbiAxIG9yIDI8L3RleHQ+PHRleHQgeD0iMTUwIiB5PSIyMzAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzZiNzI4MCI+b3IgUmVmcmVzaCBRUjwvdGV4dD48L3N2Zz4=';
    }
  };

  const handlePaymentInitiate = async () => {
    try {
      setProcessing(true);
      console.log('💳 Initiating payment for:', course.title);
      
      // Create payment record
      const paymentResponse = await paymentAPI.generateQR(course._id);
      setPaymentId(paymentResponse._id || paymentResponse.payment?._id);
      
      console.log('✅ Payment initiated');
      setShowVerification(true);
      toast.success('Ready to pay! Complete payment and enter transaction ID');
    } catch (error: any) {
      console.error('❌ Failed to initiate payment:', error);
      toast.error(error.response?.data?.message || 'Failed to initiate payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleVerifyPayment = async () => {
    if (!upiTransactionId.trim()) {
      toast.error('Please enter UPI transaction ID');
      return;
    }

    try {
      setVerifying(true);
      console.log('✅ Verifying payment with transaction ID:', upiTransactionId);
      
      // Generate payment ID if not already created
      let currentPaymentId = paymentId;
      if (!currentPaymentId) {
        console.log('💳 Creating payment record for verification...');
        try {
          const paymentResponse = await paymentAPI.generateQR(course._id);
          currentPaymentId = paymentResponse._id || paymentResponse.payment?._id || paymentResponse.id;
          setPaymentId(currentPaymentId);
          console.log('✅ Payment ID created:', currentPaymentId);
          console.log('📋 Full payment response:', paymentResponse);
        } catch (error: any) {
          console.error('❌ Failed to create payment record:', error);
          console.error('❌ Payment creation error details:', {
            status: error.response?.status,
            data: error.response?.data,
            message: error.message
          });
          toast.error('Failed to create payment record. Please try again.');
          return;
        }
      }

      if (!currentPaymentId) {
        console.error('❌ Payment ID is still null after creation attempt');
        toast.error('Unable to create payment record. Please refresh and try again.');
        return;
      }

      // Validate payment ID format (should be a valid MongoDB ObjectId)
      if (typeof currentPaymentId !== 'string' || currentPaymentId.length !== 24) {
        console.error('❌ Invalid payment ID format:', currentPaymentId);
        toast.error('Invalid payment ID format. Please try again.');
        return;
      }

      console.log('🔍 Verifying with Payment ID:', currentPaymentId, 'Transaction ID:', upiTransactionId);
      
      try {
        await paymentAPI.verify(currentPaymentId, upiTransactionId);
        console.log('✅ Payment verification request successful');
        
        // Enroll user in course
        try {
          await enrollmentAPI.enroll(course._id);
          console.log('✅ User enrolled in course');
        } catch (enrollError) {
          console.warn('⚠️ Enrollment may be pending approval:', enrollError);
        }

        toast.success('Payment verified! Course access activated');
        
        // Pass payment and course data to success page
        setPageData({ 
          course: course,
          paymentData: {
            transactionId: upiTransactionId,
            amount: course.price,
            date: new Date().toISOString(),
            courseName: course.title
          }
        });
        navigateTo('payment-success');
      } catch (verifyError: any) {
        console.error('❌ Payment verification failed:', verifyError);
        console.error('❌ Error details:', {
          status: verifyError.response?.status,
          statusText: verifyError.response?.statusText,
          data: verifyError.response?.data,
          message: verifyError.message
        });
        
        let errorMessage = 'Payment verification failed';
        if (verifyError.response?.data?.message) {
          errorMessage = verifyError.response.data.message;
        } else if (verifyError.response?.status === 404) {
          errorMessage = 'Payment record not found. Please try creating a new payment.';
        } else if (verifyError.response?.status === 403) {
          errorMessage = 'Not authorized to verify this payment.';
        } else if (verifyError.message) {
          errorMessage = verifyError.message;
        }
        
        toast.error(errorMessage + ' Admin will review manually if payment was completed.');
        
        // Still try to show success page if payment was actually made
        if (verifyError.response?.status !== 401) {
          console.log('ℹ️ Proceeding to success page despite verification error');
          setTimeout(() => {
            // Pass whatever data we have
            setPageData({ 
              course: course,
              paymentData: {
                transactionId: upiTransactionId,
                amount: course.price,
                date: new Date().toISOString(),
                courseName: course.title,
                status: 'pending_verification'
              }
            });
            navigateTo('payment-success');
          }, 3000);
        }
      }
    } catch (error: any) {
      console.error('❌ Failed to verify payment:', error);
      toast.error(error.response?.data?.message || 'Payment verification failed. Admin will review manually');
    } finally {
      setVerifying(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading payment details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!course && !initialCourse) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p className="text-red-600">Course not found</p>
        </div>
      </DashboardLayout>
    );
  }

  const displayCourse = course || initialCourse;
  const { upiLink, transactionRef } = generateUPILink();

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <Button 
          variant="ghost" 
          className="gap-2"
          onClick={() => navigateTo('browse')}
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Courses
        </Button>

        <div>
          <h1 className="mb-2 text-3xl">Complete Your Purchase</h1>
          <p className="text-gray-600">Secure UPI payment to {UPI_NAME}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {!showVerification ? (
              <>
                {/* UPI Payment Options */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Smartphone className="h-5 w-5 text-blue-600" />
                      Pay via UPI
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        Payment will be received directly to our UPI: <strong>{UPI_ID}</strong>
                      </AlertDescription>
                    </Alert>

                    {/* Option 1: Direct Link */}
                    <div className="space-y-3">
                      <h3 className="font-semibold">Option 1: Click to Pay (Recommended)</h3>
                      <Button 
                        className="w-full h-12" 
                        size="lg"
                        onClick={() => {
                          window.location.href = upiLink;
                          // Show verification after a delay
                          setTimeout(() => setShowVerification(true), 2000);
                        }}
                        disabled={processing}
                      >
                        <Smartphone className="mr-2 h-5 w-5" />
                        {processing ? 'Opening UPI App...' : 'Pay Now with UPI'}
                      </Button>
                      <p className="text-xs text-gray-500">
                        This will open your default UPI app with pre-filled details
                      </p>
                    </div>

                    <Separator className="my-4" />

                    {/* Option 2: Manual UPI */}
                    <div className="space-y-3">
                      <h3 className="font-semibold">Option 2: Manual Payment</h3>
                      <p className="text-sm text-gray-600">Or enter these details manually in your UPI app:</p>
                      
                      <div className="space-y-2 bg-gray-50 p-4 rounded-lg">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-xs text-gray-600">UPI ID</p>
                            <p className="font-mono font-semibold">{UPI_ID}</p>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => copyToClipboard(UPI_ID, 'UPI ID')}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <Separator />
                        
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-xs text-gray-600">Amount</p>
                            <p className="font-mono font-semibold">₹{displayCourse.price?.toLocaleString()}</p>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => copyToClipboard(displayCourse.price?.toString() || '', 'Amount')}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>

                        <Separator />
                        
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-xs text-gray-600">Ref ID</p>
                            <p className="font-mono font-semibold text-xs">{transactionRef}</p>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => copyToClipboard(transactionRef, 'Ref ID')}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <Button 
                        variant="outline"
                        className="w-full"
                        onClick={() => setShowVerification(true)}
                      >
                        I've Completed Payment
                      </Button>
                    </div>

                    <Separator className="my-4" />

                    {/* Option 3: QR Code */}
                    <div className="space-y-3">
                      <h3 className="font-semibold">Option 3: Scan QR Code</h3>
                      <p className="text-sm text-gray-600">Scan this QR code with any UPI app:</p>
                      
                      <div className="flex justify-center">
                        <div className="rounded-lg border-2 border-blue-500 p-4 bg-white">
                          <img 
                            src={generateQRCode(upiLink)} 
                            alt="UPI QR Code" 
                            className="h-48 w-48"
                            onLoad={() => {
                              console.log('✅ QR Code loaded successfully');
                              setQrRetries(0); // Reset retries on success
                            }}
                            onError={handleQRError}
                            style={{ 
                              display: 'block',
                              maxWidth: '100%',
                              height: 'auto'
                            }}
                          />
                        </div>
                      </div>
                      
                      {/* Debug info */}
                      <div className="text-center">
                        <details className="text-xs text-gray-500">
                          <summary className="cursor-pointer hover:text-gray-700">🔧 Debug & Alternative Methods</summary>
                          <div className="mt-2 p-3 bg-gray-50 rounded text-left space-y-2">
                            <div>
                              <strong>UPI String:</strong> 
                              <code className="block mt-1 p-1 bg-white rounded text-xs break-all">{upiLink}</code>
                            </div>
                            <div>
                              <strong>Current QR URL:</strong> 
                              <code className="block mt-1 p-1 bg-white rounded text-xs break-all">{generateQRCode(upiLink)}</code>
                            </div>
                            <div className="pt-2 border-t">
                              <p className="font-medium mb-1">Alternative QR Services:</p>
                              <div className="space-y-1">
                                <button 
                                  onClick={() => {
                                    const img = document.querySelector('img[alt="UPI QR Code"]') as HTMLImageElement;
                                    if (img) img.src = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiLink)}`;
                                  }}
                                  className="block w-full text-left text-blue-600 hover:underline text-xs"
                                >
                                  Try QR Server
                                </button>
                                <button 
                                  onClick={() => {
                                    const img = document.querySelector('img[alt="UPI QR Code"]') as HTMLImageElement;
                                    if (img) img.src = `https://quickchart.io/qr?text=${encodeURIComponent(upiLink)}&size=300`;
                                  }}
                                  className="block w-full text-left text-blue-600 hover:underline text-xs"
                                >
                                  Try QuickChart
                                </button>
                              </div>
                            </div>
                          </div>
                        </details>
                      </div>
                      
                      <div className="text-center space-y-2">
                        <div className="flex items-center justify-center gap-2">
                          <QrCode className="h-4 w-4 text-blue-600" />
                          <span className="text-sm font-medium">Scan & Pay ₹{displayCourse.price?.toLocaleString()}</span>
                        </div>
                        <p className="text-xs text-gray-500">
                          Open any UPI app → Scan Code → Complete Payment
                        </p>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => {
                            setQrRetries(0);
                            const newQrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(upiLink)}&size=300&format=png`;
                            const img = document.querySelector('img[alt="UPI QR Code"]') as HTMLImageElement;
                            if (img) {
                              img.src = newQrUrl;
                              console.log('🔄 Refreshing QR with URL:', newQrUrl);
                            }
                          }}
                          className="text-xs"
                        >
                          🔄 Refresh QR Code
                        </Button>
                        
                        {qrRetries >= 2 && (
                          <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
                            <p className="font-medium text-yellow-800">QR Code having issues?</p>
                            <p className="text-yellow-700">Use Option 1 (Click to Pay) or Option 2 (Manual) instead</p>
                          </div>
                        )}
                      </div>

                      <Button 
                        variant="outline"
                        className="w-full"
                        onClick={() => setShowVerification(true)}
                      >
                        I've Scanned & Paid
                      </Button>
                    </div>

                    <Alert className="bg-blue-50 border-blue-200">
                      <QrCode className="h-4 w-4" />
                      <AlertDescription className="text-sm">
                        <p className="font-semibold mb-2">Choose any payment method above:</p>
                        <div className="space-y-2">
                          <p className="text-xs text-gray-600">Supported UPI Apps:</p>
                          <div className="flex flex-wrap gap-2">
                            <Badge variant="outline" className="text-xs">Google Pay</Badge>
                            <Badge variant="outline" className="text-xs">PhonePe</Badge>
                            <Badge variant="outline" className="text-xs">Paytm</Badge>
                            <Badge variant="outline" className="text-xs">BHIM</Badge>
                            <Badge variant="outline" className="text-xs">Amazon Pay</Badge>
                            <Badge variant="outline" className="text-xs">All UPI Apps</Badge>
                          </div>
                        </div>
                      </AlertDescription>
                    </Alert>
                  </CardContent>
                </Card>

                {/* Security Badge */}
                <div className="flex items-center gap-3 rounded-lg border bg-green-50 p-4">
                  <Shield className="h-8 w-8 text-green-600" />
                  <div>
                    <p className="text-sm font-semibold">Secure Payment</p>
                    <p className="text-xs text-gray-600">
                      Direct UPI payment - No card details required
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Complete Your Payment</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <Alert className="bg-yellow-50 border-yellow-200">
                    <AlertDescription className="space-y-2">
                      <p className="font-semibold">Payment Instructions:</p>
                      <ol className="list-decimal list-inside space-y-1 text-sm ml-2">
                        <li>Open any UPI app (Google Pay, PhonePe, etc.)</li>
                        <li>Scan QR or enter UPI details above</li>
                        <li>Send payment of ₹{displayCourse.price?.toLocaleString()}</li>
                        <li>Enter the transaction ID below</li>
                      </ol>
                    </AlertDescription>
                  </Alert>

                  {/* QR Code in verification step */}
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="text-center space-y-3">
                      <h3 className="font-semibold text-blue-900">Quick Scan & Pay</h3>
                      <div className="flex justify-center">
                        <div className="rounded-lg border-2 border-blue-500 p-3 bg-white">
                          <img 
                            src={generateQRCode(upiLink)} 
                            alt="UPI QR Code" 
                            className="h-32 w-32"
                            onLoad={() => console.log('✅ Verification QR Code loaded')}
                            onError={(e) => {
                              console.log('❌ Verification QR failed, using fallback');
                              e.currentTarget.src = `https://quickchart.io/qr?text=${encodeURIComponent(upiLink)}&size=150&format=png`;
                            }}
                            style={{ 
                              display: 'block',
                              maxWidth: '100%',
                              height: 'auto'
                            }}
                          />
                        </div>
                      </div>
                      <p className="text-sm text-blue-700">
                        Scan this QR code with any UPI app to pay ₹{displayCourse.price?.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Transaction ID Input */}
                  <div className="space-y-3">
                    <Label htmlFor="transaction-id" className="text-base font-semibold">
                      UPI Transaction ID *
                    </Label>
                    <Input 
                      id="transaction-id" 
                      placeholder="e.g., 234567890123456"
                      value={upiTransactionId}
                      onChange={(e) => setUpiTransactionId(e.target.value.toUpperCase())}
                      className="font-mono"
                    />
                    <p className="text-xs text-gray-500">
                      You'll find this in your UPI app's transaction history (usually starts with letters/numbers)
                    </p>
                  </div>

                  {/* Debug Information */}
                  <div className="bg-gray-50 border rounded-lg p-3 text-xs">
                    <details>
                      <summary className="cursor-pointer font-medium text-gray-700 hover:text-gray-900">
                        🔧 Debug Info (Click to expand)
                      </summary>
                      <div className="mt-2 space-y-1 text-gray-600">
                        <p><strong>Course ID:</strong> <code>{course?._id || 'Not found'}</code></p>
                        <p><strong>Payment ID:</strong> <code>{paymentId || 'Will be generated'}</code></p>
                        <p><strong>Transaction ID:</strong> <code>{upiTransactionId || 'Enter above'}</code></p>
                        <p><strong>User ID:</strong> <code>{course?.studentId || 'From auth'}</code></p>
                        <p className="pt-1 border-t text-xs">
                          If verification fails, check these values and ensure transaction ID matches your UPI app.
                        </p>
                      </div>
                    </details>
                  </div>

                  <div className="flex gap-3">
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setShowVerification(false);
                        setUpiTransactionId('');
                      }}
                      className="flex-1"
                    >
                      Back
                    </Button>
                    <Button 
                      onClick={handleVerifyPayment}
                      disabled={verifying || !upiTransactionId.trim()}
                      className="flex-1"
                    >
                      {verifying ? 'Verifying...' : 'Verify & Complete'}
                    </Button>
                  </div>

                  <Alert className="bg-blue-50">
                    <AlertDescription className="text-xs">
                      After verification, you'll get instant access to the course
                    </AlertDescription>
                  </Alert>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary */}
          <div>
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="aspect-video w-full overflow-hidden rounded-lg bg-gray-100">
                  <ImageWithFallback
                    src={displayCourse.thumbnail}
                    alt={displayCourse.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div>
                  <h4 className="mb-1 font-semibold line-clamp-2">{displayCourse.title}</h4>
                  <p className="text-sm text-gray-600">By {displayCourse.teacherName || 'Instructor'}</p>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-700">
                    <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    <span>{displayCourse.lessons?.length || 0} video lessons</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-700">
                    <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    Lifetime access
                  </div>
                  <div className="flex items-center gap-2 text-gray-700">
                    <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    Certificate of completion
                  </div>
                  <div className="flex items-center gap-2 text-gray-700">
                    <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0" />
                    30-day money-back guarantee
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Course Price</span>
                    <span>₹{displayCourse.price?.toLocaleString() || '0'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax/Fee</span>
                    <span className="text-green-600">Free</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold">
                    <span>Total Amount</span>
                    <span className="flex items-center text-xl">
                      <IndianRupee className="h-5 w-5" />
                      {displayCourse.price?.toLocaleString() || '0'}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-gray-500 text-center pt-2">
                  Powered by UPI Direct Payment
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
  };