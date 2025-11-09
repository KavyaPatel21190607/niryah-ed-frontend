import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { FileText, Download, TrendingUp, Users, BookOpen, IndianRupee, Plus, RefreshCw, Calendar } from 'lucide-react';
import { analyticsAPI, courseAPI, userAPI, enrollmentAPI, paymentAPI } from '../../services/api';
import { toast } from 'sonner';

interface ReportData {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalEnrollments: number;
  totalRevenue: number;
  activeStudents: number;
  suspendedStudents: number;
  completionRate: number;
  avgRating: number;
}

export const AdminReports = () => {
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isCustomReportDialogOpen, setIsCustomReportDialogOpen] = useState(false);
  const [customReportType, setCustomReportType] = useState('');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      // Fetch basic data first
      const [analyticsRes, usersRes, coursesRes] = await Promise.all([
        analyticsAPI.getPlatform().catch(err => {
          console.error('Analytics API error:', err);
          return null;
        }),
        userAPI.getAll().catch(err => {
          console.error('Users API error:', err);
          return null;
        }),
        courseAPI.getAll().catch(err => {
          console.error('Courses API error:', err);
          return null;
        })
      ]);

      // Safely extract data
      const analyticsData = analyticsRes?.data?.analytics || {};
      const usersData = usersRes?.data?.users || [];
      const coursesData = coursesRes?.data?.courses || [];

      console.log('Analytics data:', analyticsData);
      console.log('Users count:', usersData.length);
      console.log('Courses count:', coursesData.length);

      const studentsData = usersData.filter((u: any) => u.role === 'student');
      const teachersData = usersData.filter((u: any) => u.role === 'teacher');

      // Calculate enrollments from courses (optional, skip if causing issues)
      let totalEnrollments = analyticsData.totalEnrollments || 0;
      let completedEnrollments = 0;
      
      // Calculate active/suspended students
      const activeStudents = studentsData.filter((s: any) => s.isActive && !s.suspension).length;
      const suspendedStudents = studentsData.filter((s: any) => s.suspension).length;
      
      const completionRate = totalEnrollments > 0 
        ? (completedEnrollments / totalEnrollments) * 100 
        : 0;
      
      const avgRating = coursesData.length > 0
        ? coursesData.reduce((sum: number, c: any) => sum + (c.rating || 0), 0) / coursesData.length
        : 0;

      const reportDataObj = {
        totalStudents: studentsData.length,
        totalTeachers: teachersData.length,
        totalCourses: coursesData.length,
        totalEnrollments: totalEnrollments,
        totalRevenue: analyticsData.totalRevenue || 0,
        activeStudents,
        suspendedStudents,
        completionRate,
        avgRating
      };

      console.log('Final report data:', reportDataObj);
      setReportData(reportDataObj);
      toast.success('Report data loaded successfully');
    } catch (error: any) {
      console.error('Error fetching report data:', error);
      console.error('Error details:', error.response?.data || error.message);
      toast.error('Failed to load report data: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = (reportType: string) => {
    toast.info('Generating PDF report...');
    
    // Create report content based on type
    let reportContent = '';
    const currentDate = new Date().toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    switch (reportType) {
      case 'revenue':
        reportContent = generateRevenueReport(currentDate);
        break;
      case 'enrollment':
        reportContent = generateEnrollmentReport(currentDate);
        break;
      case 'course':
        reportContent = generateCourseReport(currentDate);
        break;
      case 'teacher':
        reportContent = generateTeacherReport(currentDate);
        break;
    }

    // Create a printable window
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(reportContent);
      printWindow.document.close();
      
      // Wait for content to load, then print
      setTimeout(() => {
        printWindow.print();
        toast.success('Report generated! Check your downloads.');
      }, 500);
    }
  };

  const generateRevenueReport = (date: string) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Revenue Report - Niryah Education</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; }
          h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 10px; }
          .header { margin-bottom: 30px; }
          .stat { margin: 15px 0; padding: 15px; background: #f3f4f6; border-left: 4px solid #8b5cf6; }
          .label { font-weight: bold; color: #4b5563; }
          .value { font-size: 24px; color: #1e40af; font-weight: bold; }
          .date { color: #6b7280; font-size: 14px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
          th { background: #f9fafb; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📊 Revenue Report</h1>
          <p class="date">Generated on: ${date}</p>
        </div>
        
        <div class="stat">
          <div class="label">Total Revenue</div>
          <div class="value">₹${reportData?.totalRevenue.toLocaleString('en-IN') || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Total Paid Enrollments</div>
          <div class="value">${reportData?.totalEnrollments || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Active Courses</div>
          <div class="value">${reportData?.totalCourses || 0}</div>
        </div>
        
        <h2>Revenue Breakdown</h2>
        <table>
          <tr>
            <th>Metric</th>
            <th>Value</th>
          </tr>
          <tr>
            <td>Total Students</td>
            <td>${reportData?.totalStudents || 0}</td>
          </tr>
          <tr>
            <td>Total Enrollments</td>
            <td>${reportData?.totalEnrollments || 0}</td>
          </tr>
          <tr>
            <td>Average Revenue per Student</td>
            <td>₹${reportData?.totalStudents ? Math.round(reportData.totalRevenue / reportData.totalStudents).toLocaleString('en-IN') : 0}</td>
          </tr>
        </table>
        
        <p style="margin-top: 40px; color: #6b7280; font-size: 12px;">
          © ${new Date().getFullYear()} Niryah Education Platform. All rights reserved.
        </p>
      </body>
      </html>
    `;
  };

  const generateEnrollmentReport = (date: string) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Student Enrollment Report - Niryah Education</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; }
          h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 10px; }
          .header { margin-bottom: 30px; }
          .stat { margin: 15px 0; padding: 15px; background: #f3f4f6; border-left: 4px solid #3b82f6; }
          .label { font-weight: bold; color: #4b5563; }
          .value { font-size: 24px; color: #1e40af; font-weight: bold; }
          .date { color: #6b7280; font-size: 14px; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>👥 Student Enrollment Report</h1>
          <p class="date">Generated on: ${date}</p>
        </div>
        
        <div class="stat">
          <div class="label">Total Students</div>
          <div class="value">${reportData?.totalStudents || 0}</div>
        </div>
        
        <div class="grid">
          <div class="stat">
            <div class="label">Active Students</div>
            <div class="value">${reportData?.activeStudents || 0}</div>
          </div>
          
          <div class="stat">
            <div class="label">Suspended Students</div>
            <div class="value">${reportData?.suspendedStudents || 0}</div>
          </div>
        </div>
        
        <div class="stat">
          <div class="label">Total Enrollments</div>
          <div class="value">${reportData?.totalEnrollments || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Course Completion Rate</div>
          <div class="value">${reportData?.completionRate.toFixed(1) || 0}%</div>
        </div>
        
        <p style="margin-top: 40px; color: #6b7280; font-size: 12px;">
          © ${new Date().getFullYear()} Niryah Education Platform. All rights reserved.
        </p>
      </body>
      </html>
    `;
  };

  const generateCourseReport = (date: string) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Course Performance Report - Niryah Education</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; }
          h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 10px; }
          .header { margin-bottom: 30px; }
          .stat { margin: 15px 0; padding: 15px; background: #f3f4f6; border-left: 4px solid #10b981; }
          .label { font-weight: bold; color: #4b5563; }
          .value { font-size: 24px; color: #1e40af; font-weight: bold; }
          .date { color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📚 Course Performance Report</h1>
          <p class="date">Generated on: ${date}</p>
        </div>
        
        <div class="stat">
          <div class="label">Total Courses</div>
          <div class="value">${reportData?.totalCourses || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Total Enrollments</div>
          <div class="value">${reportData?.totalEnrollments || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Average Course Rating</div>
          <div class="value">${reportData?.avgRating.toFixed(1) || 0} ⭐</div>
        </div>
        
        <div class="stat">
          <div class="label">Course Completion Rate</div>
          <div class="value">${reportData?.completionRate.toFixed(1) || 0}%</div>
        </div>
        
        <div class="stat">
          <div class="label">Average Students per Course</div>
          <div class="value">${reportData?.totalCourses ? Math.round(reportData.totalEnrollments / reportData.totalCourses) : 0}</div>
        </div>
        
        <p style="margin-top: 40px; color: #6b7280; font-size: 12px;">
          © ${new Date().getFullYear()} Niryah Education Platform. All rights reserved.
        </p>
      </body>
      </html>
    `;
  };

  const generateTeacherReport = (date: string) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Teacher Performance Report - Niryah Education</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 40px; }
          h1 { color: #1e40af; border-bottom: 3px solid #1e40af; padding-bottom: 10px; }
          .header { margin-bottom: 30px; }
          .stat { margin: 15px 0; padding: 15px; background: #f3f4f6; border-left: 4px solid #f59e0b; }
          .label { font-weight: bold; color: #4b5563; }
          .value { font-size: 24px; color: #1e40af; font-weight: bold; }
          .date { color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📈 Teacher Performance Report</h1>
          <p class="date">Generated on: ${date}</p>
        </div>
        
        <div class="stat">
          <div class="label">Total Teachers</div>
          <div class="value">${reportData?.totalTeachers || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Total Courses Created</div>
          <div class="value">${reportData?.totalCourses || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Average Course Rating</div>
          <div class="value">${reportData?.avgRating.toFixed(1) || 0} ⭐</div>
        </div>
        
        <div class="stat">
          <div class="label">Total Student Enrollments</div>
          <div class="value">${reportData?.totalEnrollments || 0}</div>
        </div>
        
        <div class="stat">
          <div class="label">Average Courses per Teacher</div>
          <div class="value">${reportData?.totalTeachers ? Math.round(reportData.totalCourses / reportData.totalTeachers) : 0}</div>
        </div>
        
        <p style="margin-top: 40px; color: #6b7280; font-size: 12px;">
          © ${new Date().getFullYear()} Niryah Education Platform. All rights reserved.
        </p>
      </body>
      </html>
    `;
  };

  const handleCreateCustomReport = () => {
    if (!customReportType) {
      toast.error('Please select a report type');
      return;
    }
    
    generatePDF(customReportType);
    setIsCustomReportDialogOpen(false);
    setCustomReportType('');
    setDateRange({ from: '', to: '' });
  };

  const reports = [
    {
      id: 'revenue',
      title: 'Revenue Report',
      description: 'Detailed breakdown of all revenue streams',
      icon: IndianRupee,
      date: 'Updated today',
      color: 'purple',
      stats: reportData ? `₹${reportData.totalRevenue.toLocaleString('en-IN')}` : '₹0'
    },
    {
      id: 'enrollment',
      title: 'Student Enrollment Report',
      description: 'Student registration and enrollment statistics',
      icon: Users,
      date: 'Updated today',
      color: 'blue',
      stats: reportData ? `${reportData.totalStudents} Students` : '0 Students'
    },
    {
      id: 'course',
      title: 'Course Performance Report',
      description: 'Analysis of course completion rates and feedback',
      icon: BookOpen,
      date: 'Updated today',
      color: 'green',
      stats: reportData ? `${reportData.completionRate.toFixed(1)}% Completion` : '0% Completion'
    },
    {
      id: 'teacher',
      title: 'Teacher Performance Report',
      description: 'Teacher ratings, course quality, and student satisfaction',
      icon: TrendingUp,
      date: 'Updated today',
      color: 'orange',
      stats: reportData ? `${reportData.avgRating.toFixed(1)} ⭐ Avg Rating` : '0.0 ⭐'
    },
  ];

  const colorClasses: any = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-3xl">Reports</h1>
            <p className="text-gray-600">Generate and download platform reports</p>
          </div>
          <Button onClick={fetchReportData} disabled={loading} variant="outline">
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Loading...' : 'Refresh'}
          </Button>
        </div>

        {loading && !reportData && (
          <Card>
            <CardContent className="py-8">
              <div className="flex flex-col items-center justify-center text-center">
                <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mb-3" />
                <p className="text-gray-600">Loading report data...</p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {reports.map(report => {
            const Icon = report.icon;
            
            return (
              <Card key={report.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${colorClasses[report.color]}`}>
                        <Icon className="h-6 w-6" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{report.title}</CardTitle>
                        <p className="text-xs text-gray-500">{report.date}</p>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="mb-2 text-sm text-gray-600">
                    {report.description}
                  </p>
                  <Badge variant="outline" className="mb-4">
                    {loading ? 'Loading...' : report.stats}
                  </Badge>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1 gap-2"
                      onClick={() => toast.info('Report preview coming soon!')}
                    >
                      <FileText className="h-4 w-4" />
                      View Report
                    </Button>
                    <Button 
                      className="flex-1 gap-2"
                      onClick={() => generatePDF(report.id)}
                      disabled={!reportData}
                    >
                      <Download className="h-4 w-4" />
                      Download PDF
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Custom Report Generator</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Generate custom reports with specific date ranges and filters
              </p>
              <Button 
                className="gap-2"
                onClick={() => setIsCustomReportDialogOpen(true)}
              >
                <Plus className="h-4 w-4" />
                Create Custom Report
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Custom Report Dialog */}
      <Dialog open={isCustomReportDialogOpen} onOpenChange={setIsCustomReportDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Create Custom Report</DialogTitle>
            <DialogDescription>
              Select report type and date range to generate a custom report
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reportType">Report Type</Label>
              <Select value={customReportType} onValueChange={setCustomReportType}>
                <SelectTrigger id="reportType">
                  <SelectValue placeholder="Select report type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="revenue">Revenue Report</SelectItem>
                  <SelectItem value="enrollment">Student Enrollment Report</SelectItem>
                  <SelectItem value="course">Course Performance Report</SelectItem>
                  <SelectItem value="teacher">Teacher Performance Report</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="fromDate">From Date</Label>
                <Input
                  id="fromDate"
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="toDate">To Date</Label>
                <Input
                  id="toDate"
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsCustomReportDialogOpen(false);
                setCustomReportType('');
                setDateRange({ from: '', to: '' });
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateCustomReport}>
              <Download className="mr-2 h-4 w-4" />
              Generate Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};
