import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { analyticsAPI, courseAPI, userAPI, enrollmentAPI, paymentAPI } from '../../services/api';
import { toast } from 'sonner';

export const AdminAnalytics = () => {
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      console.log('📊 Analytics: Fetching real-time data...');
      
      const [coursesData, paymentsData] = await Promise.all([
        courseAPI.getAll().catch(() => []),
        paymentAPI.getAll().catch(() => [])
      ]);

      setCourses(Array.isArray(coursesData) ? coursesData : []);
      setPayments(Array.isArray(paymentsData) ? paymentsData : []);

      // Fetch all enrollments from all courses
      const allEnrollments: any[] = [];
      if (Array.isArray(coursesData) && coursesData.length > 0) {
        for (const course of coursesData) {
          try {
            const courseEnrollments = await enrollmentAPI.getCourseEnrollments(course.id || course._id);
            allEnrollments.push(...(Array.isArray(courseEnrollments) ? courseEnrollments : []));
          } catch (error) {
            // Continue if one fails
          }
        }
      }
      setEnrollments(allEnrollments);

      console.log('✅ Analytics: Data loaded -', {
        courses: coursesData?.length || 0,
        payments: paymentsData?.length || 0,
        enrollments: allEnrollments.length
      });
      
      // Debug: Log detailed course info
      console.log('📚 Courses Details:', coursesData?.map((c: any) => ({ 
        id: c._id || c.id, 
        title: c.title, 
        category: c.category,
        type: c.type
      })));
      
    } catch (err) {
      console.error('❌ Analytics: Error:', err);
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  // Calculate monthly data from real database
  const monthlyData = (() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const now = new Date();
    
    return months.map((month, index) => {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - (5 - index) + 1, 1);
      
      const monthPayments = payments.filter(p => {
        const pDate = new Date(p.createdAt);
        return pDate >= monthDate && pDate < nextMonth && p.status === 'completed';
      });

      const monthEnrollments = enrollments.filter(e => {
        const eDate = new Date(e.createdAt);
        return eDate >= monthDate && eDate < nextMonth;
      });

      const monthCourses = courses.filter(c => {
        const cDate = new Date(c.createdAt);
        return cDate >= monthDate && cDate < nextMonth;
      });

      return {
        month,
        students: monthEnrollments.length,
        revenue: monthPayments.reduce((sum, p) => sum + (p.amount || 0), 0),
        courses: monthCourses.length,
      };
    });
  })();

  // Calculate category distribution from real courses
  const categoryData = (() => {
    const categoryCount: Record<string, number> = {};
    courses.forEach(course => {
      const cat = course.category || 'Others';
      categoryCount[cat] = (categoryCount[cat] || 0) + 1;
    });

    const colors = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];
    return Object.entries(categoryCount).map(([name, value], index) => ({
      name,
      value,
      color: colors[index % colors.length],
    }));
  })();

  // Calculate weekly engagement data
  const engagementData = (() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const now = new Date();
    
    return days.map((day, index) => {
      const dayDate = new Date(now.getTime() - (6 - index) * 24 * 60 * 60 * 1000);
      const nextDay = new Date(dayDate.getTime() + 24 * 60 * 60 * 1000);
      
      const dayEnrollments = enrollments.filter(e => {
        const eDate = new Date(e.updatedAt || e.createdAt);
        return eDate >= dayDate && eDate < nextDay;
      });

      const completions = enrollments.filter(e => {
        const eDate = new Date(e.updatedAt || e.createdAt);
        return eDate >= dayDate && eDate < nextDay && e.progress === 100;
      });

      return {
        day,
        activeUsers: dayEnrollments.length,
        completions: completions.length,
      };
    });
  })();

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600 mt-4">Loading analytics...</p>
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
            <h1 className="mb-2 text-3xl font-bold">Analytics</h1>
            <p className="text-gray-600">
              Detailed platform analytics and insights from real-time data 
              <span className="ml-2 text-sm text-blue-600">
                ({courses.length} courses, {enrollments.length} enrollments, {payments.length} payments)
              </span>
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={fetchData}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              🔄 Refresh Data
            </button>
            <Select defaultValue="30">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Time period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="revenue">Revenue</TabsTrigger>
            <TabsTrigger value="engagement">Engagement</TabsTrigger>
            <TabsTrigger value="courses">Courses</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Growth</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Area type="monotone" dataKey="students" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} name="New Enrollments" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Course Categories Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Total Courses</span>
                      <span className="font-semibold">{courses.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Total Enrollments</span>
                      <span className="font-semibold">{enrollments.length}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="revenue" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Revenue Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="revenue" fill="#8b5cf6" name="Revenue (₹)" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-sm text-gray-600">Total Revenue</p>
                    <p className="text-2xl font-bold text-purple-600">
                      ₹{payments.reduce((sum, p) => sum + (p.status === 'completed' ? p.amount : 0), 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600">Completed Payments</p>
                    <p className="text-2xl font-bold text-green-600">
                      {payments.filter(p => p.status === 'completed').length}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-600">Pending Payments</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {payments.filter(p => p.status === 'pending').length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="engagement" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Weekly Engagement</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={engagementData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="activeUsers" stroke="#3b82f6" strokeWidth={2} name="Active Enrollments" />
                    <Line type="monotone" dataKey="completions" stroke="#10b981" strokeWidth={2} name="Course Completions" />
                  </LineChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-600">Total Active Enrollments</p>
                    <p className="text-2xl font-bold text-blue-600">{enrollments.length}</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600">Completed Courses</p>
                    <p className="text-2xl font-bold text-green-600">
                      {enrollments.filter(e => e.progress === 100).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="courses" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Course Performance (Last 6 Months)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="courses" fill="#10b981" name="New Courses Created" />
                  </BarChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600">Total Courses</p>
                    <p className="text-2xl font-bold text-green-600">{courses.length}</p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-600">Paid Courses</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {courses.filter(c => c.type === 'paid').length}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <p className="text-sm text-gray-600">Free Courses</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {courses.filter(c => c.type === 'free').length}
                    </p>
                  </div>
                  <div className="text-center p-4 bg-orange-50 rounded-lg">
                    <p className="text-sm text-gray-600">Avg. Rating</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {courses.length > 0 
                        ? (courses.reduce((sum, c) => sum + (c.rating || 0), 0) / courses.length).toFixed(1)
                        : '0.0'
                      }⭐
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};
