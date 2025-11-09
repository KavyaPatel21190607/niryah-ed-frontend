import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Textarea } from '../../components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { CheckCircle, XCircle, Clock, User, BookOpen, Video, FileText, AlertCircle, RefreshCw } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Lesson {
  _id: string;
  title: string;
  description?: string;
  duration?: number;
  videoUrl?: string;
  resources?: Array<{ title: string; url: string }>;
  order: number;
}

interface Module {
  _id: string;
  title: string;
  description?: string;
  order: number;
  lessons: Lesson[];
}

interface Course {
  _id: string;
  title: string;
  description: string;
  thumbnail?: string;
  category: string;
  level: string;
  price: number;
  duration?: number;
  modules: Module[];
  lessons: Lesson[];
  teacherId: {
    _id: string;
    name: string;
    email: string;
  };
  teacherName?: string;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export default function CourseApproval() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPendingCourses();
  }, []);

  const fetchPendingCourses = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      
      console.log('🔑 Token found:', !!token);
      
      if (!token) {
        setError('Please login again');
        return;
      }
      
      console.log('📡 Fetching pending courses from API...');
      const response = await axios.get(`${API_URL}/courses/admin/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('📦 Pending courses response:', response.data);
      console.log('📊 Response structure:', {
        success: response.data.success,
        count: response.data.count,
        coursesLength: response.data.courses?.length
      });
      
      // Backend returns { success, count, courses }
      const fetchedCourses = response.data.courses || response.data.data || [];
      console.log('📝 Found pending courses:', fetchedCourses.length);
      
      if (fetchedCourses.length > 0) {
        console.log('   First course:', fetchedCourses[0].title, '- Status:', fetchedCourses[0].approvalStatus);
      }
      
      setCourses(fetchedCourses);
    } catch (err: any) {
      console.error('❌ Error fetching pending courses:', err);
      console.error('   Status:', err.response?.status);
      console.error('   Message:', err.response?.data?.message);
      
      if (err.response?.status === 401) {
        setError('Session expired. Please login again.');
        localStorage.clear();
        window.location.href = '/';
      } else {
        setError(err.response?.data?.message || 'Failed to fetch pending courses');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (courseId: string) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      await axios.put(
        `${API_URL}/courses/${courseId}/approve`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Remove from pending list
      setCourses(courses.filter(c => c._id !== courseId));
      setSelectedCourse(null);
      setError('');
      toast.success('Course approved successfully!');
    } catch (err: any) {
      if (err.response?.status === 401) {
        setError('Session expired. Please login again.');
        toast.error('Session expired. Please login again.');
        localStorage.clear();
        window.location.href = '/';
      } else {
        const errorMsg = err.response?.data?.message || 'Failed to approve course';
        setError(errorMsg);
        toast.error(errorMsg);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!selectedCourse || !rejectionReason.trim()) {
      setError('Please provide a rejection reason');
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      setActionLoading(true);
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      await axios.put(
        `${API_URL}/courses/${selectedCourse._id}/reject`,
        { reason: rejectionReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Remove from pending list
      setCourses(courses.filter(c => c._id !== selectedCourse._id));
      setShowRejectDialog(false);
      setSelectedCourse(null);
      setRejectionReason('');
      setError('');
      toast.success('Course rejected successfully');
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Failed to reject course';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const getTotalLessons = (course: Course) => {
    const moduleLessons = course.modules?.reduce((sum, mod) => sum + (mod.lessons?.length || 0), 0) || 0;
    const directLessons = course.lessons?.length || 0;
    return moduleLessons + directLessons;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">Course Approval</h1>
            <p className="text-muted-foreground">Review and approve courses submitted by teachers</p>
          </div>
          <Button 
            onClick={fetchPendingCourses} 
            variant="outline"
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {courses.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
              <h3 className="text-xl font-semibold mb-2">All Caught Up!</h3>
              <p className="text-muted-foreground">No courses pending approval at the moment.</p>
            </CardContent>
          </Card>
        ) : (
        <div className="grid gap-6">
          {courses.map((course) => (
            <Card key={course._id} className="overflow-hidden border-2 hover:shadow-lg transition-shadow">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <CardTitle className="text-2xl">{course.title}</CardTitle>
                      <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
                        <Clock className="h-3 w-3 mr-1" />
                        Pending
                      </Badge>
                    </div>
                    <CardDescription className="text-base">
                      <div className="flex items-center gap-4 mt-2">
                        <span className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          {course.teacherId?.name || course.teacherName || 'Unknown Teacher'}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {new Date(course.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </CardDescription>
                  </div>
                  {course.thumbnail && (
                    <img 
                      src={course.thumbnail} 
                      alt={course.title}
                      className="w-32 h-20 object-cover rounded-lg ml-4"
                    />
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Course Info */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-lg mb-2">Course Details</h4>
                      <p className="text-muted-foreground line-clamp-3">{course.description}</p>
                    </div>
                    
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="secondary">{course.category}</Badge>
                      <Badge variant="outline">{course.level}</Badge>
                      <Badge variant="outline">₹{course.price}</Badge>
                      {course.duration && <Badge variant="outline">{course.duration} hours</Badge>}
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div className="flex items-center gap-2 text-sm">
                        <BookOpen className="h-4 w-4 text-primary" />
                        <span>{course.modules?.length || 0} Modules</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Video className="h-4 w-4 text-primary" />
                        <span>{getTotalLessons(course)} Lessons</span>
                      </div>
                    </div>
                  </div>

                  {/* Course Structure */}
                  <div className="border rounded-lg p-4 bg-muted/30 max-h-64 overflow-y-auto">
                    <h4 className="font-semibold mb-3">Course Structure</h4>
                    
                    {course.modules && course.modules.length > 0 ? (
                      <div className="space-y-3">
                        {course.modules.map((module, idx) => (
                          <div key={module._id} className="bg-background rounded p-3 border">
                            <div className="font-medium mb-2">
                              Module {idx + 1}: {module.title}
                            </div>
                            {module.description && (
                              <p className="text-sm text-muted-foreground mb-2">{module.description}</p>
                            )}
                            <div className="text-xs text-muted-foreground">
                              {module.lessons?.length || 0} lessons
                            </div>
                            {module.lessons && module.lessons.length > 0 && (
                              <ul className="mt-2 ml-4 space-y-1">
                                {module.lessons.map((lesson, lIdx) => (
                                  <li key={lesson._id} className="text-sm flex items-center gap-2">
                                    <FileText className="h-3 w-3" />
                                    {lIdx + 1}. {lesson.title}
                                    {lesson.videoUrl && <Video className="h-3 w-3 text-primary" />}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : course.lessons && course.lessons.length > 0 ? (
                      <div className="space-y-2">
                        {course.lessons.map((lesson, idx) => (
                          <div key={lesson._id} className="bg-background rounded p-2 border text-sm flex items-center gap-2">
                            <FileText className="h-3 w-3" />
                            {idx + 1}. {lesson.title}
                            {lesson.videoUrl && <Video className="h-3 w-3 text-primary" />}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No content added yet</p>
                    )}
                  </div>
                </div>
              </CardContent>

              <CardFooter className="bg-muted/30 flex justify-between items-center gap-4 p-6">
                <div className="text-sm text-muted-foreground">
                  Review this course and approve or reject
                </div>
                <div className="flex gap-3 ">
                  <Button
                    onClick={() => handleApprove(course._id)}
                    disabled={actionLoading}
                    size="lg"
                  >
                    
                    <CheckCircle className="h-5 w-5 mr-2" />
                    {actionLoading ? 'Approving...' : 'APPROVE COURSE'}
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      setSelectedCourse(course);
                      setShowRejectDialog(true);
                    }}
                    disabled={actionLoading}
                    className="border-2 border-red-400 text-red-600 hover:bg-red-50 font-bold px-8 shadow-md"
                  >
                    <XCircle className="h-5 w-5 mr-2" />
                    REJECT
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Course</DialogTitle>
            <DialogDescription>
              Please provide a reason for rejecting "{selectedCourse?.title}". This will be sent to the teacher.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <Textarea
              placeholder="Enter rejection reason (e.g., Content quality issues, Missing prerequisites, etc.)"
              value={rejectionReason}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRejectionReason(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectDialog(false);
                setRejectionReason('');
              }}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={actionLoading || !rejectionReason.trim()}
            >
              {actionLoading ? 'Rejecting...' : 'Confirm Rejection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </DashboardLayout>
  );
}
