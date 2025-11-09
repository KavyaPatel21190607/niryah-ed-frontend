import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '../../context/NavigationContext';
import { courseAPI, enrollmentAPI } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Plus, Search, Edit, Users, Star, MoreVertical } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { ImageWithFallback } from '../../components/figma/ImageWithFallback';
import { toast } from 'sonner';

export const TeacherMyCourses = () => {
  const { user } = useAuth();
  const { navigateTo, setPageData } = useNavigation();
  const [teacherCourses, setTeacherCourses] = useState<any[]>([]);
  const [enrollmentsMap, setEnrollmentsMap] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching teacher courses...');
      const coursesData = await courseAPI.getTeacherCourses();
      console.log('📦 Courses data:', coursesData);
      
      const courses = Array.isArray(coursesData) ? coursesData : [];
      console.log('✅ Found courses:', courses.length);
      setTeacherCourses(courses);

      // Fetch enrollments for each course
      const enrollmentsData: Record<string, any[]> = {};
      await Promise.all(
        courses.map(async (course: any) => {
          try {
            const courseId = course._id || course.id;
            const enrollments = await enrollmentAPI.getCourseEnrollments(courseId);
            enrollmentsData[courseId] = Array.isArray(enrollments) ? enrollments : [];
          } catch (error) {
            console.error(`Failed to fetch enrollments for course:`, error);
            enrollmentsData[course._id || course.id] = [];
          }
        })
      );
      setEnrollmentsMap(enrollmentsData);
    } catch (error: any) {
      console.error('❌ Failed to fetch data:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to load your courses');
      setTeacherCourses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEditCourse = (course: any) => {
    setPageData({ course });
    navigateTo('edit-course');
  };

  const handleCreateCourse = () => {
    navigateTo('create-course');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading courses...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-3xl">My Courses</h1>
            <p className="text-gray-600">Create and manage your courses</p>
          </div>
          <Button className="gap-2" onClick={handleCreateCourse}>
            <Plus className="h-4 w-4" />
            Create New Course
          </Button>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search your courses..." className="pl-10" />
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {teacherCourses.length === 0 ? (
            <div className="col-span-full">
              <Card className="flex items-center justify-center border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                    <Plus className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold">No Courses Yet</h3>
                  <p className="mb-4 text-sm text-gray-600">
                    Start building your first course and share your knowledge
                  </p>
                  <Button onClick={handleCreateCourse}>Create Your First Course</Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <>
              {teacherCourses.map(course => {
                const courseId = course._id || course.id;
                const enrollments = enrollmentsMap[courseId] || [];
                
                return (
                  <Card key={courseId} className="overflow-hidden">
                    <div className="relative aspect-video w-full overflow-hidden">
                      <ImageWithFallback
                        src={course.thumbnail}
                        alt={course.title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute right-2 top-2">
                        <Badge variant={course.price === 0 ? 'secondary' : 'default'}>
                          {course.price === 0 ? 'free' : 'paid'}
                        </Badge>
                      </div>
                    </div>
                    
                    <CardContent className="p-4">
                      <div className="mb-3">
                        <h3 className="mb-1 line-clamp-2 font-semibold">{course.title}</h3>
                        <Badge variant="outline" className="text-xs">
                          {course.category}
                        </Badge>
                      </div>

                      <div className="mb-4 grid grid-cols-3 gap-2 text-center text-sm">
                        <div className="rounded-lg bg-gray-50 p-2">
                          <p className="text-xs text-gray-500">Students</p>
                          <p className="font-semibold">{enrollments.length}</p>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-2">
                          <p className="text-xs text-gray-500">Modules</p>
                          <p className="font-semibold">{course.modules?.length || 0}</p>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-2">
                          <p className="text-xs text-gray-500">Status</p>
                          <p className="font-semibold text-xs">
                            {course.approvalStatus === 'approved' ? '✓ Live' : '⏳ Pending'}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button 
                          className="flex-1 gap-2" 
                          size="sm"
                          onClick={() => {
                            localStorage.setItem('selectedCourseId', courseId);
                            navigateTo('manage-course');
                          }}
                        >
                          <Edit className="h-4 w-4" />
                          Manage
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigateTo('course-status')}>
                              View Status
                            </DropdownMenuItem>
                            <DropdownMenuItem>Analytics</DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {/* Create Course Card */}
              <Card className="flex items-center justify-center border-dashed">
                <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                    <Plus className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="mb-2">Create New Course</h3>
                  <p className="mb-4 text-sm text-gray-600">
                    Start building your next course
                  </p>
                  <Button onClick={handleCreateCourse}>Get Started</Button>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};
