import { useState, useEffect } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { StatsCard } from '../components/StatsCard';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { courseAPI, enrollmentAPI, userAPI } from '../services/api';
import { BookOpen, Users, Star, TrendingUp, Video, Plus, FileText, Upload } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const { navigateTo } = useNavigation();
  const [teacherCourses, setTeacherCourses] = useState<any[]>([]);
  const [courseEnrollments, setCourseEnrollments] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Get teacher's courses
      const coursesData = await courseAPI.getTeacherCourses();
      const courses = Array.isArray(coursesData) ? coursesData : [];
      setTeacherCourses(courses);
      
      if (courses.length === 0) {
        setLoading(false);
        return;
      }
      
      // Get all enrollments for teacher's courses
      const allEnrollments: any[] = [];
      for (const course of courses) {
        try {
          const enrollmentsData = await enrollmentAPI.getCourseEnrollments(course._id || course.id);
          const enrollments = Array.isArray(enrollmentsData) ? enrollmentsData : [];
          allEnrollments.push(...enrollments);
        } catch (error) {
          console.error(`Failed to fetch enrollments for course ${course._id || course.id}:`, error);
        }
      }
      setCourseEnrollments(allEnrollments);
      
      // Get unique students - handle both populated and unpopulated studentId
      const uniqueStudentIds = [...new Set(
        allEnrollments.map((e: any) => {
          // If studentId is populated (object), use its _id
          if (e.studentId && typeof e.studentId === 'object') {
            return e.studentId._id || e.studentId.id;
          }
          // Otherwise use the studentId directly
          return e.studentId || e.student;
        }).filter(Boolean)
      )];
      
      // If studentId was already populated, use that data
      const populatedStudents = allEnrollments
        .filter((e: any) => e.studentId && typeof e.studentId === 'object')
        .map((e: any) => e.studentId);
      
      if (populatedStudents.length > 0) {
        // Remove duplicates
        const uniquePopulatedStudents = populatedStudents.filter((student: any, index: number, self: any[]) => 
          index === self.findIndex((s: any) => (s._id || s.id) === (student._id || student.id))
        );
        setStudents(uniquePopulatedStudents);
      } else {
        // Fetch student details if not populated
        const studentPromises = uniqueStudentIds.map(async (studentId: any) => {
          try {
            return await userAPI.getById(studentId);
          } catch (error) {
            console.error(`Failed to fetch student ${studentId}:`, error);
            return null;
          }
        });
        
        const studentDetails = await Promise.all(studentPromises);
        setStudents(studentDetails.filter(s => s !== null));
      }
    } catch (error: any) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error(error.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };
  
  // Calculate stats
  const totalStudents = students.length;
  const avgRating = teacherCourses.length > 0
    ? (teacherCourses.reduce((acc: number, c: any) => acc + (parseFloat(c.rating) || 0), 0) / teacherCourses.length)
    : 0;
  const totalRevenue = courseEnrollments.reduce((acc: number, enrollment: any) => {
    const courseId = enrollment.courseId || enrollment.course;
    const course = teacherCourses.find((c: any) => (c._id || c.id) === courseId);
    return acc + (parseFloat(course?.price) || 0);
  }, 0);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading dashboard...</p>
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
            <h1 className="mb-2 text-3xl">Teacher Dashboard</h1>
            <p className="text-gray-600">Manage your courses and students</p>
          </div>
          <Button className="gap-2" onClick={() => navigateTo('create-course')}>
            <Plus className="h-4 w-4" />
            Create New Course
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Total Courses"
            value={teacherCourses.length}
            icon={BookOpen}
            color="blue"
          />
          <StatsCard
            title="Total Students"
            value={totalStudents}
            icon={Users}
            color="green"
            trend={{ value: 15, isPositive: true }}
          />
          <StatsCard
            title="Average Rating"
            value={avgRating.toFixed(1)}
            icon={Star}
            color="orange"
          />
          <StatsCard
            title="Revenue"
            value={`₹${(totalRevenue / 1000).toFixed(0)}K`}
            icon={TrendingUp}
            color="purple"
            trend={{ value: 23, isPositive: true }}
          />
        </div>

        {/* Course Performance */}
        <Card>
          <CardHeader>
            <CardTitle>My Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course Name</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teacherCourses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                      No courses found. Create your first course to get started!
                    </TableCell>
                  </TableRow>
                ) : (
                  teacherCourses.map(course => {
                    const courseId = course._id || course.id;
                    const enrollments = courseEnrollments.filter((e: any) => 
                      (e.courseId || e.course) === courseId
                    );
                    const revenue = enrollments.length * (parseFloat(course.price) || 0);
                    const lessonsCount = course.lessons?.length || 0;
                    
                    return (
                      <TableRow key={courseId}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{course.title || 'Untitled Course'}</p>
                            <p className="text-xs text-gray-500">{lessonsCount} lessons</p>
                          </div>
                        </TableCell>
                        <TableCell>{enrollments.length}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            {parseFloat(course.rating || 0).toFixed(1)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={course.type === 'free' ? 'secondary' : 'default'}>
                            {course.type || 'paid'}
                          </Badge>
                        </TableCell>
                        <TableCell>₹{revenue.toLocaleString()}</TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => {
                              localStorage.setItem('selectedCourseId', courseId);
                              navigateTo('manage-course');
                            }}
                          >
                            Manage
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Students */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Students</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {students.length === 0 ? (
                  <p className="text-center text-sm text-gray-500 py-8">
                    No students enrolled yet
                  </p>
                ) : (
                  students.slice(0, 5).map(student => {
                    const studentId = student._id || student.id;
                    const studentEnrollments = courseEnrollments.filter((e: any) => {
                      const enrollmentStudentId = typeof e.studentId === 'object' 
                        ? (e.studentId._id || e.studentId.id)
                        : (e.studentId || e.student);
                      return enrollmentStudentId === studentId;
                    });
                    const avgProgress = studentEnrollments.length > 0
                      ? studentEnrollments.reduce((acc: number, e: any) => acc + (parseFloat(e.progress) || 0), 0) / studentEnrollments.length
                      : 0;
                    
                    return (
                      <div key={studentId} className="flex items-center gap-4">
                        <Avatar>
                          <AvatarImage src={student.avatar} />
                          <AvatarFallback className="bg-blue-600 text-white">
                            {student.name?.charAt(0)?.toUpperCase() || 'S'}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{student.name || 'Unknown Student'}</p>
                          <p className="text-xs text-gray-500">{student.email || ''}</p>
                          <div className="mt-1">
                            <Progress value={avgProgress} className="h-1" />
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold">{Math.round(avgProgress)}%</p>
                          <p className="text-xs text-gray-500">{studentEnrollments.length} courses</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2"
                onClick={() => navigateTo('live')}
              >
                <Video className="h-4 w-4" />
                Schedule Live Class
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2"
                onClick={() => navigateTo('assignments')}
              >
                <FileText className="h-4 w-4" />
                Create Assignment
              </Button>
              <Button 
                variant="outline" 
                className="w-full justify-start gap-2"
                onClick={() => navigateTo('courses')}
              >
                <Upload className="h-4 w-4" />
                Upload New Lesson
              </Button>
              
              <div className="mt-6 rounded-lg bg-gradient-to-br from-blue-50 to-purple-50 p-4">
                <h4 className="mb-2">Upcoming Live Class</h4>
                <p className="mb-1 text-sm text-gray-600">Web Development - React Basics</p>
                <p className="text-xs text-gray-500">Tomorrow, 10:00 AM</p>
                <Button size="sm" className="mt-3 w-full">
                  Join Class
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Student Activity Timeline */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { student: 'Kavya Sharma', action: 'completed', item: 'JavaScript Fundamentals Quiz', time: '2 hours ago', course: 'Web Development' },
                { student: 'Rahul Verma', action: 'enrolled in', item: 'your course', time: '5 hours ago', course: 'Web Development' },
                { student: 'Priya Singh', action: 'submitted', item: 'Assignment 3', time: '1 day ago', course: 'Digital Marketing' },
              ].map((activity, index) => (
                <div key={index} className="flex gap-4 border-l-2 border-blue-200 pl-4">
                  <div className="flex-1">
                    <p className="text-sm">
                      <span>{activity.student}</span>
                      <span className="text-gray-600"> {activity.action} </span>
                      <span>{activity.item}</span>
                    </p>
                    <p className="text-xs text-gray-500">{activity.course} • {activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};
