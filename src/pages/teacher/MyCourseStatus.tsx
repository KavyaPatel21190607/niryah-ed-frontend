import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { 
  BookOpen, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  RefreshCw,
  Eye,
  Edit
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';
import { useNavigation } from '../../context/NavigationContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Course {
  _id: string;
  title: string;
  description: string;
  thumbnail?: string;
  category: string;
  level: string;
  price: number;
  modules: any[];
  approvalStatus: 'pending' | 'approved' | 'rejected';
  rejectedReason?: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function MyCourseStatus() {
  const { navigateTo } = useNavigation();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  useEffect(() => {
    fetchMyCourses();
  }, []);

  const fetchMyCourses = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      
      if (!token) {
        toast.error('Please login again');
        navigateTo('dashboard');
        return;
      }
      
      console.log('🔍 Fetching teacher courses...');
      const response = await axios.get(`${API_URL}/courses/teacher/my-courses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      console.log('📦 Response:', response.data);
      const fetchedCourses = response.data.courses || response.data.data || response.data || [];
      console.log('✅ Found courses:', fetchedCourses.length);
      setCourses(Array.isArray(fetchedCourses) ? fetchedCourses : []);
    } catch (error: any) {
      console.error('❌ Failed to fetch courses:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to load courses');
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  const getFilteredCourses = () => {
    if (filter === 'all') return courses;
    return courses.filter(course => course.approvalStatus === filter);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <Badge className="bg-green-600 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            Rejected
          </Badge>
        );
      case 'pending':
      default:
        return (
          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300 flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Pending
          </Badge>
        );
    }
  };

  const getStatusCount = (status: 'pending' | 'approved' | 'rejected') => {
    return courses.filter(course => course.approvalStatus === status).length;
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

  const filteredCourses = getFilteredCourses();

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">My Courses Status</h1>
            <p className="text-muted-foreground">Track the approval status of your courses</p>
          </div>
          <Button 
            onClick={fetchMyCourses} 
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${filter === 'all' ? 'ring-2 ring-primary' : ''}`}
            onClick={() => setFilter('all')}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Courses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{courses.length}</div>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${filter === 'pending' ? 'ring-2 ring-yellow-500' : ''}`}
            onClick={() => setFilter('pending')}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-600" />
                Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{getStatusCount('pending')}</div>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${filter === 'approved' ? 'ring-2 ring-green-500' : ''}`}
            onClick={() => setFilter('approved')}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                Approved
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{getStatusCount('approved')}</div>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${filter === 'rejected' ? 'ring-2 ring-red-500' : ''}`}
            onClick={() => setFilter('rejected')}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-600" />
                Rejected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{getStatusCount('rejected')}</div>
            </CardContent>
          </Card>
        </div>

        {/* Courses List */}
        {filteredCourses.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BookOpen className="h-16 w-16 text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-semibold mb-2">No Courses Found</h3>
              <p className="text-muted-foreground mb-4">
                {filter === 'all' 
                  ? "You haven't created any courses yet."
                  : `You don't have any ${filter} courses.`}
              </p>
              {filter === 'all' && (
                <Button onClick={() => navigateTo('create-course')}>
                  Create Your First Course
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6">
            {filteredCourses.map((course) => (
              <Card key={course._id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-2xl">{course.title}</CardTitle>
                        {getStatusBadge(course.approvalStatus)}
                      </div>
                      <CardDescription className="text-base">
                        {course.description}
                      </CardDescription>
                      <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                        <span>Category: {course.category}</span>
                        <span>•</span>
                        <span>Level: {course.level}</span>
                        <span>•</span>
                        <span>₹{course.price}</span>
                        <span>•</span>
                        <span>{course.modules?.length || 0} modules</span>
                      </div>
                    </div>
                    {course.thumbnail && (
                      <img 
                        src={course.thumbnail} 
                        alt={course.title}
                        className="w-40 h-24 object-cover rounded-lg ml-4"
                      />
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-6">
                  {/* Approval Status Details */}
                  {course.approvalStatus === 'pending' && (
                    <Alert className="bg-yellow-50 border-yellow-300 mb-4">
                      <Clock className="h-4 w-4 text-yellow-600" />
                      <AlertDescription className="text-yellow-800">
                        Your course is under review. The admin will approve or reject it soon.
                      </AlertDescription>
                    </Alert>
                  )}

                  {course.approvalStatus === 'approved' && (
                    <Alert className="bg-green-50 border-green-300 mb-4">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <AlertDescription className="text-green-800">
                        🎉 Congratulations! Your course has been approved and is now published. Students can enroll.
                      </AlertDescription>
                    </Alert>
                  )}

                  {course.approvalStatus === 'rejected' && course.rejectedReason && (
                    <Alert variant="destructive" className="mb-4">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <div>
                          <strong>Rejection Reason:</strong>
                          <p className="mt-1">{course.rejectedReason}</p>
                          <p className="text-sm mt-2">
                            Please make the necessary changes and create a new course or contact admin.
                          </p>
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Course Timeline */}
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                    <span>Created: {new Date(course.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>Updated: {new Date(course.updatedAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      {course.isPublished ? (
                        <>
                          <CheckCircle className="h-3 w-3 text-green-600" />
                          Published
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3 text-red-600" />
                          Not Published
                        </>
                      )}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 justify-end">
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                    {course.approvalStatus !== 'approved' && (
                      <Button variant="outline" size="sm" onClick={() => navigateTo('create-course')}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Course
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
