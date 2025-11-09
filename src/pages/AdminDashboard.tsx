import { useState, useEffect } from 'react';
import { DashboardLayout } from '../components/DashboardLayout';
import { StatsCard } from '../components/StatsCard';
import { courseAPI, enrollmentAPI, userAPI, paymentAPI } from '../services/api';
import { Users, BookOpen, IndianRupee, TrendingUp, UserCheck, GraduationCap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Avatar, AvatarFallback, AvatarImage } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { toast } from 'sonner';

export const AdminDashboard = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  console.log('AdminDashboard component rendered', { courses: courses.length, users: users.length, loading });

  useEffect(() => {
    console.log('AdminDashboard useEffect triggered');
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔄 AdminDashboard: Starting to fetch dashboard data...');
      
      // Fetch main data - Admin should see ALL courses (pending, approved, rejected)
      console.log('📊 AdminDashboard: Fetching courses, users, and payments...');
      const [coursesData, usersData, paymentsData] = await Promise.all([
        courseAPI.getAllAdmin().catch(err => {
          console.error('❌ Course API error:', err);
          toast.error('Failed to fetch courses');
          return [];
        }),
        userAPI.getAll().catch(err => {
          console.error('❌ User API error:', err);
          toast.error('Failed to fetch users');
          return [];
        }),
        paymentAPI.getAll().catch(err => {
          console.error('❌ Payment API error:', err);
          // Payments are optional
          return [];
        }),
      ]);

      console.log('✅ AdminDashboard: Raw API Data received:', { 
        coursesCount: Array.isArray(coursesData) ? coursesData.length : 'not array',
        usersCount: Array.isArray(usersData) ? usersData.length : 'not array',
        paymentsCount: Array.isArray(paymentsData) ? paymentsData.length : 'not array'
      });

      // Normalize data to use 'id' instead of '_id'
      const normalizedCourses = Array.isArray(coursesData) 
        ? coursesData.map((c: any) => ({ ...c, id: c._id || c.id }))
        : [];
      const normalizedUsers = Array.isArray(usersData)
        ? usersData.map((u: any) => ({ ...u, id: u._id || u.id }))
        : [];
      const normalizedPayments = Array.isArray(paymentsData)
        ? paymentsData.map((p: any) => ({ ...p, id: p._id || p.id }))
        : [];

      console.log('✅ AdminDashboard: Normalized Data:', { 
        courses: normalizedCourses.length, 
        users: normalizedUsers.length, 
        payments: normalizedPayments.length 
      });

      setCourses(normalizedCourses);
      setUsers(normalizedUsers);
      setPayments(normalizedPayments);

      // Fetch all enrollments
      console.log('📚 AdminDashboard: Fetching enrollments for courses...');
      const allEnrollments: any[] = [];
      if (normalizedCourses.length > 0) {
        for (const course of normalizedCourses) {
          try {
            const courseEnrollments = await enrollmentAPI.getCourseEnrollments(course.id);
            const normalized = Array.isArray(courseEnrollments)
              ? courseEnrollments.map((e: any) => ({ ...e, id: e._id || e.id }))
              : [];
            allEnrollments.push(...normalized);
          } catch (error) {
            console.error(`⚠️ Failed to fetch enrollments for course ${course.title}:`, error);
          }
        }
      }
      console.log('✅ AdminDashboard: Total Enrollments fetched:', allEnrollments.length);
      setEnrollments(allEnrollments);
      
      console.log('✅ AdminDashboard: All data loaded successfully!');
    } catch (error: any) {
      console.error('❌ AdminDashboard: Failed to fetch dashboard data:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to load dashboard data';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // Calculate stats
  const totalStudents = users.filter((u: any) => u.role === 'student').length;
  const totalTeachers = users.filter((u: any) => u.role === 'teacher').length;
  const totalRevenue = payments.reduce((acc: number, p: any) => acc + (p.amount || 0), 0);
  const activeEnrollments = enrollments.filter((e: any) => (e.progress || 0) < 100).length;

  // Revenue data for chart
  const monthlyRevenue = [
    { month: 'Jan', revenue: 45000, students: 120 },
    { month: 'Feb', revenue: 52000, students: 145 },
    { month: 'Mar', revenue: 48000, students: 135 },
    { month: 'Apr', revenue: 61000, students: 167 },
    { month: 'May', revenue: 55000, students: 152 },
    { month: 'Jun', revenue: 67000, students: 189 },
  ];

  // Course distribution
  const courseDistribution = [
    { name: 'Paid', value: courses.filter((c: any) => c.type === 'paid').length, color: '#3b82f6' },
    { name: 'Free', value: courses.filter((c: any) => c.type === 'free').length, color: '#10b981' },
  ];

  // Top performing courses
  const topCourses = courses
    .map(course => ({
      ...course,
      enrollments: enrollments.filter((e: any) => e.courseId === course.id).length,
    }))
    .sort((a, b) => b.enrollments - a.enrollments)
    .slice(0, 5);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading dashboard data...</p>
            <p className="text-sm text-gray-500 mt-2">This may take a few seconds</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 text-red-500 text-5xl">⚠️</div>
            <p className="text-red-600 font-semibold">Error Loading Dashboard</p>
            <p className="text-gray-600 mt-2">{error}</p>
            <Button onClick={fetchDashboardData} className="mt-4">
              Retry
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (courses.length === 0 && users.length === 0) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 text-gray-400 text-5xl">📊</div>
            <p className="text-gray-600 font-semibold">No Data Available</p>
            <p className="text-gray-500 mt-2">The database appears to be empty. Please seed the database first.</p>
            <Button onClick={fetchDashboardData} className="mt-4">
              Refresh
            </Button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="mb-2 text-3xl">Admin Dashboard</h1>
          <p className="text-gray-600">Platform overview and analytics</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Total Students"
            value={totalStudents}
            icon={Users}
            color="blue"
            trend={{ value: 12, isPositive: true }}
          />
          <StatsCard
            title="Total Teachers"
            value={totalTeachers}
            icon={UserCheck}
            color="green"
            trend={{ value: 8, isPositive: true }}
          />
          <StatsCard
            title="Total Revenue"
            value={`₹${(totalRevenue / 1000).toFixed(0)}K`}
            icon={IndianRupee}
            color="purple"
            trend={{ value: 23, isPositive: true }}
          />
          <StatsCard
            title="Active Enrollments"
            value={activeEnrollments}
            icon={GraduationCap}
            color="orange"
          />
        </div>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Revenue & Growth Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#8b5cf6" name="Revenue (₹)" strokeWidth={2} />
                  <Line yAxisId="right" type="monotone" dataKey="students" stroke="#3b82f6" name="New Students" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Course Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={courseDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {courseDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Total Courses</span>
                  <span>{courses.length}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Total Enrollments</span>
                  <span>{enrollments.length}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Performing Courses */}
        <Card>
          <CardHeader>
            <CardTitle>Top Performing Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course Name</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Enrollments</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topCourses.map(course => {
                  const revenue = course.enrollments * (course.price || 0);
                  const lessonsCount = Array.isArray(course.lessons) ? course.lessons.length : (course.lessons || 0);
                  
                  return (
                    <TableRow key={course.id}>
                      <TableCell>
                        <div>
                          <p>{course.title}</p>
                          <p className="text-xs text-gray-500">{lessonsCount} lessons</p>
                        </div>
                      </TableCell>
                      <TableCell>{course.teacherName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{course.category}</Badge>
                      </TableCell>
                      <TableCell>{course.enrollments}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          ⭐ {course.rating}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={course.type === 'free' ? 'secondary' : 'default'}>
                          {course.type}
                        </Badge>
                      </TableCell>
                      <TableCell>₹{revenue.toLocaleString()}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Teachers */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Teachers</CardTitle>
              <Button size="sm">Add Teacher</Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {users.filter((u: any) => u.role === 'teacher').map((teacher: any) => {
                  const teacherCourses = courses.filter((c: any) => c.teacherId === teacher.id);
                  const totalStudents = enrollments.filter((e: any) =>
                    teacherCourses.some((c: any) => c.id === e.courseId)
                  ).length;
                  
                  return (
                    <div key={teacher.id} className="flex items-center gap-4">
                      <Avatar>
                        <AvatarImage src={teacher.avatar} />
                        <AvatarFallback>{teacher.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="text-sm">{teacher.name}</p>
                        <p className="text-xs text-gray-500">{teacher.email}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">{teacherCourses.length} courses</p>
                        <p className="text-xs text-gray-500">{totalStudents} students</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Recent Payments */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {payments.slice(-5).reverse().map((payment: any) => {
                  const student = users.find((u: any) => u.id === payment.studentId);
                  const course = courses.find((c: any) => c.id === payment.courseId);
                  
                  return (
                    <div key={payment.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={student?.avatar} />
                          <AvatarFallback>{student?.name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm">{student?.name}</p>
                          <p className="text-xs text-gray-500">{course?.title}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">₹{payment.amount.toLocaleString()}</p>
                        <Badge variant="outline" className="text-xs">
                          {payment.status}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <Button variant="outline" className="h-auto flex-col gap-2 py-6">
                <Users className="h-6 w-6" />
                <span>Manage Users</span>
              </Button>
              <Button variant="outline" className="h-auto flex-col gap-2 py-6">
                <BookOpen className="h-6 w-6" />
                <span>Manage Courses</span>
              </Button>
              <Button variant="outline" className="h-auto flex-col gap-2 py-6">
                <TrendingUp className="h-6 w-6" />
                <span>View Reports</span>
              </Button>
              <Button variant="outline" className="h-auto flex-col gap-2 py-6">
                <IndianRupee className="h-6 w-6" />
                <span>Revenue Report</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};
