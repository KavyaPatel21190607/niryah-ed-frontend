import { DashboardLayout } from '../components/DashboardLayout';
import { StatsCard } from '../components/StatsCard';
import { CourseCard } from '../components/CourseCard';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { enrollmentAPI, courseAPI, quizAPI } from '../services/api';
import { BookOpen, Award, Clock, TrendingUp, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const { navigateTo, setPageData } = useNavigation();
  
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [enrolledCourses, setEnrolledCourses] = useState<any[]>([]);
  const [upcomingQuizzes, setUpcomingQuizzes] = useState<any[]>([]);
  const [recommendedCourses, setRecommendedCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  // Calculate stats from REAL data
  const completedCourses = enrollments.filter(e => e.progress === 100).length;
  const totalEnrollments = enrollments.length;
  const avgProgress = totalEnrollments > 0 
    ? enrollments.reduce((acc, e) => acc + (e.progress || 0), 0) / totalEnrollments 
    : 0;
  
  // Calculate total hours from actual watch time
  const totalHoursLearned = enrollments.reduce((acc, e) => {
    const lessonsProgress = e.lessonsProgress || [];
    const totalMinutes = lessonsProgress.reduce((sum: number, lp: any) => sum + (lp.watchTime || 0), 0);
    return acc + totalMinutes;
  }, 0) / 60; // Convert minutes to hours

  // Calculate streak from last accessed dates
  const calculateStreak = () => {
    if (enrollments.length === 0) return 0;
    
    const sortedEnrollments = [...enrollments]
      .filter(e => e.lastAccessed)
      .sort((a, b) => new Date(b.lastAccessed).getTime() - new Date(a.lastAccessed).getTime());
    
    if (sortedEnrollments.length === 0) return 0;
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    for (const enrollment of sortedEnrollments) {
      const accessDate = new Date(enrollment.lastAccessed);
      accessDate.setHours(0, 0, 0, 0);
      
      const diffDays = Math.floor((currentDate.getTime() - accessDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffDays === streak) {
        streak++;
      } else if (diffDays > streak) {
        break;
      }
    }
    
    return streak;
  };

  const learningStreak = calculateStreak();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      console.log('🔍 Student Dashboard: Fetching all data...');

      // Fetch student's enrollments with populated course data
      const enrollmentsData = await enrollmentAPI.getMyEnrollments();
      console.log('📦 Raw enrollments data:', enrollmentsData);
      
      const enrollmentsArray = Array.isArray(enrollmentsData) ? enrollmentsData : [];
      console.log('✅ Total enrollments:', enrollmentsArray.length);
      
      setEnrollments(enrollmentsArray);

      // Map enrollments to course data with enrollment info
      const enrolledCoursesData = enrollmentsArray
        .map((enrollment: any) => {
          const course = enrollment.courseId || enrollment.course;
          if (!course) {
            console.warn('⚠️ Enrollment missing course data:', enrollment._id);
            return null;
          }
          
          return {
            ...course,
            _id: course._id || course.id,
            id: course.id || course._id,
            enrollment: {
              _id: enrollment._id,
              progress: enrollment.progress || 0,
              lastAccessed: enrollment.lastAccessed,
              lessonsProgress: enrollment.lessonsProgress || [],
              completedAt: enrollment.completedAt,
              createdAt: enrollment.createdAt
            }
          };
        })
        .filter(Boolean); // Remove null entries
      
      console.log('✅ Enrolled courses processed:', enrolledCoursesData.length);
      setEnrolledCourses(enrolledCoursesData);

      // Get recent activity (sort by last accessed)
      const recentActivityData = enrolledCoursesData
        .filter((course: any) => course.enrollment.lastAccessed)
        .sort((a: any, b: any) => 
          new Date(b.enrollment.lastAccessed).getTime() - new Date(a.enrollment.lastAccessed).getTime()
        )
        .slice(0, 5)
        .map((course: any) => ({
          title: course.title,
          lastAccessed: course.enrollment.lastAccessed
        }));
      
      setRecentActivity(recentActivityData);
      console.log('✅ Recent activity:', recentActivityData.length);

      // Fetch all approved courses for recommendations
      const allCourses = await courseAPI.getAll();
      console.log('📚 All available courses:', Array.isArray(allCourses) ? allCourses.length : 0);
      
      const coursesArray = Array.isArray(allCourses) ? allCourses : [];
      const enrolledCourseIds = enrollmentsArray.map((e: any) => {
        const course = e.courseId || e.course;
        return course?._id || course?.id || course;
      }).filter(Boolean);

      // Get recommended courses (not enrolled, approved, published)
      const recommended = coursesArray.filter(
        (course: any) => 
          !enrolledCourseIds.includes(course._id) && 
          !enrolledCourseIds.includes(course.id)
      );
      
      console.log('💡 Recommended courses:', recommended.length);
      setRecommendedCourses(recommended.slice(0, 3));

      // Fetch quizzes for enrolled courses
      const enrolledCourseIdList = enrolledCourseIds.filter(Boolean);
      if (enrolledCourseIdList.length > 0) {
        console.log('📝 Fetching quizzes for', enrolledCourseIdList.length, 'courses...');
        const quizzesPromises = enrolledCourseIdList.map((courseId: string) => 
          quizAPI.getByCourse(courseId).catch(err => {
            console.warn('⚠️ Failed to fetch quizzes for course:', courseId, err.message);
            return [];
          })
        );
        const quizzesArrays = await Promise.all(quizzesPromises);
        const allQuizzes = quizzesArrays.flat().filter(Boolean);
        console.log('✅ Total quizzes found:', allQuizzes.length);
        setUpcomingQuizzes(Array.isArray(allQuizzes) ? allQuizzes.slice(0, 5) : []);
      } else {
        console.log('ℹ️ No enrolled courses, skipping quiz fetch');
        setUpcomingQuizzes([]);
      }

      console.log('✨ Dashboard data loaded successfully!');
    } catch (error: any) {
      console.error('❌ Failed to fetch dashboard data:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to load dashboard data');
      
      // Set empty arrays on error
      setEnrollments([]);
      setEnrolledCourses([]);
      setRecommendedCourses([]);
      setUpcomingQuizzes([]);
      setRecentActivity([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading your dashboard...</p>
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
            <h1 className="mb-2 text-3xl">Welcome back, {user?.name}! 👋</h1>
            <p className="text-gray-600">Continue your learning journey</p>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={fetchDashboardData}
            disabled={loading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Stats Grid - Real-time data from database */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Enrolled Courses"
            value={totalEnrollments}
            icon={BookOpen}
            color="blue"
            trend={{ 
              value: totalEnrollments > 0 ? Math.round((totalEnrollments / (totalEnrollments + completedCourses || 1)) * 100) : 0, 
              isPositive: true 
            }}
          />
          <StatsCard
            title="Completed Courses"
            value={completedCourses}
            icon={Award}
            color="green"
            description="Certificates earned"
          />
          <StatsCard
            title="Hours Learned"
            value={Math.round(totalHoursLearned)}
            icon={Clock}
            color="purple"
            trend={{ 
              value: totalHoursLearned > 0 ? Math.round((totalHoursLearned / (totalHoursLearned + 10)) * 100) : 0, 
              isPositive: true 
            }}
          />
          <StatsCard
            title="Avg Progress"
            value={`${Math.round(avgProgress)}%`}
            icon={TrendingUp}
            color="orange"
          />
        </div>

        {/* Continue Learning */}
        <div>
          <h2 className="mb-4">Continue Learning</h2>
          {enrolledCourses.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <BookOpen className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold mb-2">No Enrolled Courses Yet</h3>
                <p className="text-gray-600 mb-4">Start your learning journey by browsing our courses</p>
                <button
                  onClick={() => navigateTo('browse')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Browse Courses
                </button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {enrolledCourses.slice(0, 3).map((course: any) => (
                <CourseCard
                  key={course._id || course.id}
                  course={course}
                  enrolled={true}
                  progress={course.enrollment?.progress || 0}
                  onContinue={() => {
                    setPageData({ course, enrollment: course.enrollment });
                    navigateTo('course-detail');
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Upcoming Quizzes - Real data */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Quizzes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingQuizzes.length === 0 ? (
                  <p className="text-center text-sm text-gray-500 py-4">No upcoming quizzes</p>
                ) : (
                  upcomingQuizzes.map(quiz => {
                    const hasDeadline = quiz.deadline && new Date(quiz.deadline).getTime() > Date.now();
                    const daysUntil = hasDeadline 
                      ? Math.ceil((new Date(quiz.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                      : null;
                    
                    return (
                      <div key={quiz._id || quiz.id} className="flex items-center justify-between rounded-lg border p-4">
                        <div className="flex-1">
                          <h4 className="mb-1 font-medium">{quiz.title || 'Quiz'}</h4>
                          <p className="text-sm text-gray-600">
                            {quiz.courseId?.title || quiz.course?.title || 'Course'}
                          </p>
                          <div className="flex items-center gap-3 mt-2">
                            <p className="text-xs text-gray-500">
                              {quiz.questions?.length || 0} questions
                            </p>
                            {quiz.duration && (
                              <p className="text-xs text-gray-500">
                                {quiz.duration} minutes
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          {hasDeadline && daysUntil !== null ? (
                            <Badge variant={daysUntil <= 3 ? 'destructive' : 'secondary'}>
                              {daysUntil > 0 ? `${daysUntil} days left` : 'Due today'}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Available</Badge>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* Learning Activity - Real-time data */}
          <Card>
            <CardHeader>
              <CardTitle>Learning Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm">Weekly Goal</span>
                    <span className="text-sm">{Math.round(totalHoursLearned)}/20 hours</span>
                  </div>
                  <Progress value={Math.min((totalHoursLearned / 20) * 100, 100)} className="h-2" />
                </div>
                
                <div className="rounded-lg bg-gradient-to-br from-blue-50 to-purple-50 p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-2xl">🔥</span>
                    <div>
                      <p className="text-sm text-gray-600">Current Streak</p>
                      <p className="text-2xl">{learningStreak} days</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600">
                    {learningStreak > 0 
                      ? 'Keep learning to maintain your streak!' 
                      : 'Start learning today to build your streak!'}
                  </p>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm">Recent Activity</h4>
                  {recentActivity.length === 0 ? (
                    <p className="text-xs text-gray-500 py-2">No recent activity</p>
                  ) : (
                    recentActivity.map((activity: any, index: number) => {
                      const timeAgo = activity.lastAccessed 
                        ? Math.floor((Date.now() - new Date(activity.lastAccessed).getTime()) / (1000 * 60 * 60))
                        : 0;
                      
                      return (
                        <div key={index} className="flex items-center gap-3 text-sm">
                          <div className="h-2 w-2 rounded-full bg-green-500" />
                          <span className="flex-1 text-gray-600 truncate">{activity.title}</span>
                          <span className="text-xs text-gray-500">
                            {timeAgo < 1 ? 'Just now' : 
                             timeAgo < 24 ? `${timeAgo}h ago` : 
                             `${Math.floor(timeAgo / 24)}d ago`}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recommended Courses */}
        {recommendedCourses.length > 0 && (
          <div>
            <h2 className="mb-4">Recommended for You</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {recommendedCourses.map(course => (
                <CourseCard
                  key={course._id}
                  course={course}
                  onEnroll={() => {
                    setPageData({ course });
                    navigateTo(course.isPaid ? 'payment' : 'course-detail');
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
