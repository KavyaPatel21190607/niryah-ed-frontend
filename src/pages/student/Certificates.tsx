import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { enrollmentAPI } from '../../services/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Award, Download, Share2, Calendar } from 'lucide-react';
import { toast } from 'sonner';

export const Certificates = () => {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchCertificates();
  }, []);

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      const enrollments = await enrollmentAPI.getMyEnrollments();
      
      // Filter completed courses with certificates
      const completed = enrollments.filter(
        (e: any) => e.progress === 100 && e.certificateUrl
      );
      
      setCertificates(completed);
    } catch (error: any) {
      console.error('Failed to fetch certificates:', error);
      toast.error('Failed to load certificates');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (certificateUrl: string, courseName: string) => {
    if (certificateUrl) {
      window.open(certificateUrl, '_blank');
      toast.success('Opening certificate...');
    } else {
      toast.error('Certificate not available');
    }
  };

  const handleShare = (courseName: string) => {
    const text = `I just completed "${courseName}" on Niryah Education! 🎓`;
    if (navigator.share) {
      navigator.share({
        title: 'Course Certificate',
        text: text,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      toast.success('Link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading certificates...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="mb-2 text-3xl">My Certificates</h1>
          <p className="text-gray-600">Download and share your course completion certificates</p>
        </div>

        {certificates.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gray-100">
                <Award className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="mb-2">No Certificates Yet</h3>
              <p className="mb-4 text-center text-sm text-gray-600">
                Complete courses to earn certificates
              </p>
              <Button>Browse Courses</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="rounded-lg bg-gradient-to-r from-blue-50 to-purple-50 p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-purple-600">
                  <Award className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h2 className="mb-1">Congratulations! 🎉</h2>
                  <p className="text-sm text-gray-600">
                    You have earned {certificates.length} certificate{certificates.length !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {certificates.map((enrollment: any) => (
                <Card key={enrollment._id} className="overflow-hidden">
                  <div className="relative aspect-[16/10] border-b bg-gradient-to-br from-blue-600 to-purple-600 p-8">
                    <div className="flex h-full flex-col items-center justify-center text-white">
                      <Award className="mb-4 h-16 w-16" />
                      <h3 className="mb-2 text-center text-xl text-white">Certificate of Completion</h3>
                      <p className="text-center text-sm text-blue-100">Niryah Education</p>
                    </div>
                    <div className="absolute right-4 top-4">
                      <Badge className="bg-white text-blue-700">Verified</Badge>
                    </div>
                  </div>
                  
                  <CardContent className="p-6">
                    <h4 className="mb-2">{enrollment.course?.title || 'Course'}</h4>
                    <p className="mb-4 text-sm text-gray-600">
                      Completed on {new Date(enrollment.updatedAt || enrollment.enrolledAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>

                    <div className="mb-4 flex items-center gap-2 text-xs text-gray-500">
                      <Calendar className="h-3 w-3" />
                      <span>Issued: {new Date(enrollment.updatedAt || enrollment.enrolledAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex gap-2">
                      <Button 
                        className="flex-1 gap-2" 
                        onClick={() => handleDownload(enrollment.certificateUrl, enrollment.course?.title)}
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </Button>
                      <Button 
                        variant="outline" 
                        className="flex-1 gap-2"
                        onClick={() => handleShare(enrollment.course?.title)}
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
