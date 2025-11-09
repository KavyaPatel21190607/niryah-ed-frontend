import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { CourseCard } from '../../components/CourseCard';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '../../context/NavigationContext';
import { enrollmentAPI } from '../../services/api';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Search, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export const MyCourses = () => {
  const { user } = useAuth();
  const { navigateTo, setPageData } = useNavigation();
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  useEffect(() => {
    fetchMyCourses();
  }, []);

  const fetchMyCourses = async () => {
    try {
      setLoading(true);
      console.log('📚 My Courses: Fetching enrolled courses...');
      
      const enrollments = await enrollmentAPI.getMyEnrollments();
      console.log('✅ My Courses: Enrollments received:', Array.isArray(enrollments) ? enrollments.length : 0);
      
      if (!Array.isArray(enrollments)) {
        console.warn('⚠️ Enrollments is not an array:', enrollments);
        setEnrolledCourses([]);
        return;
      }

      // Map enrollments to include course data with all details
      const coursesWithEnrollment = enrollments
        .map((enrollment: any) => {
          const courseData = enrollment.courseId || enrollment.course;
          if (!courseData) {
            console.warn('⚠️ Enrollment missing course data:', enrollment._id);
            return null;
          }
          
          return {
            ...courseData,
            _id: courseData._id || courseData.id,
            id: courseData.id || courseData._id,
            enrollment: {
              _id: enrollment._id,
              progress: enrollment.progress || 0,
              lastAccessed: enrollment.lastAccessed,
              lessonsProgress: enrollment.lessonsProgress || [],
              completedAt: enrollment.completedAt,
              createdAt: enrollment.createdAt,
              rating: enrollment.rating,
              review: enrollment.review
            }
          };
        })
        .filter(Boolean); // Remove null entries
      
      console.log('✅ My Courses: Courses mapped:', coursesWithEnrollment.length);
      
      // Calculate statistics
      const inProgress = coursesWithEnrollment.filter((c: any) => c.enrollment.progress < 100);
      const completed = coursesWithEnrollment.filter((c: any) => c.enrollment.progress === 100);
      
      console.log('📊 Statistics:');
      console.log('   Total:', coursesWithEnrollment.length);
      console.log('   In Progress:', inProgress.length);
      console.log('   Completed:', completed.length);
      
      setEnrolledCourses(coursesWithEnrollment);
    } catch (error: any) {
      console.error('❌ Failed to fetch courses:', error);
      console.error('   Error details:', error.response?.data || error.message);
      toast.error(error.response?.data?.message || 'Failed to load your courses');
      setEnrolledCourses([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter courses by search query
  const filteredCourses = enrolledCourses.filter((course: any) =>
    course.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const inProgressCourses = filteredCourses.filter((c: any) => c.enrollment.progress < 100);
  const completedCourses = filteredCourses.filter((c: any) => c.enrollment.progress === 100);

  const handleContinue = (course: any) => {
    setPageData({ course, enrollmentId: course.enrollment._id });
    navigateTo('course-detail');
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading your courses...</p>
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
            <p className="text-gray-600">Manage and track your enrolled courses</p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchMyCourses}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input 
              placeholder="Search your courses..." 
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <Tabs defaultValue="all" className="w-full">
          <TabsList>
            <TabsTrigger value="all">
              All Courses ({filteredCourses.length})
            </TabsTrigger>
            <TabsTrigger value="progress">
              In Progress ({inProgressCourses.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed ({completedCourses.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-6">
            {filteredCourses.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 mb-4">
                  {searchQuery 
                    ? 'No courses match your search' 
                    : 'You haven\'t enrolled in any courses yet'}
                </p>
                {!searchQuery && (
                  <Button 
                    onClick={() => navigateTo('browse')}
                    className="mt-2"
                  >
                    Browse Courses
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map((course: any) => (
                  <CourseCard
                    key={course._id || course.id}
                    course={course}
                    enrolled={true}
                    progress={course.enrollment.progress}
                    onContinue={() => handleContinue(course)}
                  />
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="progress" className="mt-6">
            {inProgressCourses.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500">
                  {filteredCourses.length === 0 
                    ? 'No courses in progress' 
                    : 'All your courses are completed! 🎉'}
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {inProgressCourses.map((course: any) => (
                  <CourseCard
                    key={course._id || course.id}
                    course={course}
                    enrolled={true}
                    progress={course.enrollment.progress}
                    onContinue={() => handleContinue(course)}
                  />
                ))}
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="completed" className="mt-6">
            {completedCourses.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500">No completed courses yet</p>
                <p className="text-sm text-gray-400 mt-2">Complete your in-progress courses to earn certificates</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {completedCourses.map((course: any) => (
                  <CourseCard
                    key={course._id || course.id}
                    course={course}
                    enrolled={true}
                    progress={course.enrollment.progress}
                    onContinue={() => handleContinue(course)}
                  />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};
