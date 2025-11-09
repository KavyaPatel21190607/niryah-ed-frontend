import { useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useNavigation } from '../../context/NavigationContext';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { CheckCircle, Download, Home, Mail } from 'lucide-react';
import { toast } from 'sonner';

export const PaymentSuccess = () => {
  const { navigateTo, pageData } = useNavigation();
  const [downloading, setDownloading] = useState(false);

  // Get passed data from payment page
  const course = pageData?.course;
  const paymentData = pageData?.paymentData;
  
  // Fallback values if no data passed
  const transactionId = paymentData?.transactionId || `TXN-${Date.now()}`;
  const courseName = paymentData?.courseName || course?.title || 'Course';
  const amount = paymentData?.amount || course?.price || 999;
  const paymentDate = paymentData?.date ? new Date(paymentData.date) : new Date();
  const paymentStatus = paymentData?.status || 'completed';

  console.log('💳 PaymentSuccess - Received data:', { course, paymentData, amount });

  const generateReceipt = async () => {
    try {
      setDownloading(true);
      const receiptTransactionId = transactionId;
      const date = paymentDate.toLocaleDateString('en-IN', { 
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      const time = paymentDate.toLocaleTimeString('en-IN');
      
      // Create receipt content with real data
      const receiptContent = `
╔════════════════════════════════════════════════════════════╗
║                   NIRYAH EDUCATION                         ║
║                  PAYMENT RECEIPT                           ║
╚════════════════════════════════════════════════════════════╝

Date: ${date}
Time: ${time}
Transaction ID: ${receiptTransactionId}

────────────────────────────────────────────────────────────

COURSE PURCHASED:
${courseName}

────────────────────────────────────────────────────────────

PAYMENT DETAILS:
Course Price:        ₹${amount}
Tax/Fee:             ₹0
────────────────────────────────────────────────────────────
TOTAL PAID:          ₹${amount}

────────────────────────────────────────────────────────────

PAYMENT METHOD: UPI
UPI Provider: Your Bank/App
Payment Status: ${paymentStatus === 'pending_verification' ? 'PENDING VERIFICATION' : 'SUCCESSFUL'} ✓

────────────────────────────────────────────────────────────

COURSE ACCESS:
✓ Lifetime Access
✓ All Video Lessons
✓ Course Materials
✓ Certificate of Completion
✓ 30-Day Money Back Guarantee

────────────────────────────────────────────────────────────

For support, contact: support@niryah.com
Tax Receipt: INV-${receiptTransactionId.replace('TXN-', '')}

════════════════════════════════════════════════════════════
This is an electronic receipt. No signature required.
════════════════════════════════════════════════════════════
      `;

      // Create blob and download
      const element = document.createElement('a');
      const file = new Blob([receiptContent], { type: 'text/plain' });
      element.href = URL.createObjectURL(file);
      element.download = `niryah-receipt-${receiptTransactionId}.txt`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);

      toast.success('Receipt downloaded successfully!');
    } catch (error) {
      console.error('Failed to download receipt:', error);
      toast.error('Failed to download receipt');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl py-12">
        <Card>
          <CardContent className="p-12 text-center">
            {/* Success Icon */}
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-12 w-12 text-green-600" />
            </div>
            
            {/* Header */}
            <h1 className="mb-2 text-3xl font-bold">Payment Successful! 🎉</h1>
            <p className="mb-8 text-gray-600">
              Your enrollment is confirmed. You can now start learning!
            </p>

            {/* Transaction Details */}
            <div className="mb-8 rounded-lg bg-gradient-to-r from-green-50 to-blue-50 p-6 border border-green-200">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 font-medium">Transaction ID</span>
                  <span className="font-mono bg-white px-3 py-1 rounded">
                    {transactionId}
                  </span>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 font-medium">Course</span>
                  <span className="font-semibold">{courseName}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 font-medium">Date & Time</span>
                  <span className="font-mono">
                    {paymentDate.toLocaleDateString('en-IN')} {paymentDate.toLocaleTimeString('en-IN')}
                  </span>
                </div>

                <div className="border-t border-gray-300 pt-3 flex items-center justify-between">
                  <span className="text-gray-600 font-medium">Amount Paid</span>
                  <span className="text-2xl font-bold text-green-600">₹{amount}</span>
                </div>
                
                {paymentStatus === 'pending_verification' && (
                  <div className="border-t border-yellow-300 pt-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></span>
                      <span className="text-sm text-yellow-700 font-medium">Payment under verification</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* What's Next */}
            <div className="mb-8 rounded-lg bg-blue-50 border border-blue-200 p-6 text-left">
              <h3 className="font-semibold text-blue-900 mb-3">What's Next?</h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 font-bold mt-1">✓</span>
                  <span>Access your course immediately in "My Courses"</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 font-bold mt-1">✓</span>
                  <span>Download all course materials and resources</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 font-bold mt-1">✓</span>
                  <span>Earn a certificate upon course completion</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 font-bold mt-1">✓</span>
                  <span>Lifetime access to all course content</span>
                </li>
              </ul>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mb-6">
              <Button 
                variant="outline" 
                className="flex-1 gap-2 h-12"
                onClick={generateReceipt}
                disabled={downloading}
              >
                <Download className="h-4 w-4" />
                {downloading ? 'Downloading...' : 'Download Receipt'}
              </Button>
              <Button 
                className="flex-1 gap-2 h-12"
                onClick={() => navigateTo('courses')}
              >
                <Home className="h-4 w-4" />
                Go to My Courses
              </Button>
            </div>

            {/* Confirmation Info */}
            <div className="rounded-lg bg-gray-50 p-4 text-sm">
              <div className="flex items-start gap-2 mb-3">
                <Mail className="h-4 w-4 text-gray-600 mt-1 flex-shrink-0" />
                <div className="text-left">
                  <p className="font-semibold text-gray-700 mb-1">Confirmation Email Sent</p>
                  <p className="text-gray-600">
                    A detailed receipt and course access instructions have been sent to your registered email
                  </p>
                </div>
              </div>
            </div>

            {/* Footer */}
            <p className="mt-6 text-xs text-gray-500">
              Questions? Contact support@niryah.com | Course access typically available within 5 minutes
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};
