import { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NavigationProvider, useNavigation } from './context/NavigationContext';
import { Toaster } from './components/ui/sonner';
import { healthChecker } from './lib/healthCheck';

// Auth
import { Login } from './pages/Login';
import { VerifyEmail } from './pages/VerifyEmail';
import { ResetPassword } from './pages/ResetPassword';
import { EmailVerification } from './pages/EmailVerification';

// Student Pages
import { StudentDashboard } from './pages/StudentDashboard';
import { MyCourses } from './pages/student/MyCourses';
import { BrowseCourses } from './pages/student/BrowseCourses';
import { Certificates } from './pages/student/Certificates';
import { CourseDetail } from './pages/student/CourseDetail';
import { Payment } from './pages/student/Payment';
import { PaymentSuccess } from './pages/student/PaymentSuccess';
import { StudentMessages } from './pages/student/Messages';
import { StudentAssignments } from './pages/student/Assignments';
import Rating from './pages/student/Rating';

// Teacher Pages
import { TeacherDashboard } from './pages/TeacherDashboard';
import { TeacherMyCourses } from './pages/teacher/MyCourses';
import { CreateCourse } from './pages/teacher/CreateCourse';
import { TeacherStudents } from './pages/teacher/Students';
import { TeacherAssignments } from './pages/teacher/Assignments';
import AssignmentSubmissions from './pages/teacher/AssignmentSubmissions';
import { TeacherMessages } from './pages/teacher/Messages';
import ManageCourse from './pages/teacher/ManageCourse';
import MyCourseStatus from './pages/teacher/MyCourseStatus';

// Admin Pages
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminAnalytics } from './pages/admin/Analytics';
import { AdminTeachers } from './pages/admin/Teachers';
import { AdminStudents } from './pages/admin/Students';
import { AdminCourses } from './pages/admin/Courses';
import { AdminReports } from './pages/admin/Reports';
import CourseApproval from './pages/admin/CourseApproval';

// Shared
import { Settings } from './pages/Settings';

function AppContent() {
  const { user, loading } = useAuth();
  const { currentPage } = useNavigation();

  // Start health checker when app mounts
  useEffect(() => {
    healthChecker.start();
    
    return () => {
      healthChecker.stop();
    };
  }, []);

  console.log('AppContent rendered:', { user: user?.email, role: user?.role, currentPage, loading });

  // Public routes (no authentication required)
  if (currentPage === 'verify-email') {
    return <VerifyEmail />;
  }
  
  if (currentPage === 'email-verification') {
    return <EmailVerification />;
  }
  
  if (currentPage === 'reset-password') {
    return <ResetPassword />;
  }

  // Show loading screen while checking authentication
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    console.log('No user, showing Login');
    return <Login />;
  }

  console.log('User logged in:', user.role, 'Current page:', currentPage);

  // Student Routes
  if (user.role === 'student') {
    switch (currentPage) {
      case 'dashboard':
        return <StudentDashboard />;
      case 'courses':
        return <MyCourses />;
      case 'browse':
        return <BrowseCourses />;
      case 'certificates':
        return <Certificates />;
      case 'course-detail':
        return <CourseDetail />;
      case 'payment':
        return <Payment />;
      case 'payment-success':
        return <PaymentSuccess />;
      case 'messages':
        return <StudentMessages />;
      case 'assignments':
        return <StudentAssignments />;
      case 'rating':
        return <Rating />;
      case 'settings':
        return <Settings />;
      default:
        return <StudentDashboard />;
    }
  }

  // Teacher Routes
  if (user.role === 'teacher') {
    switch (currentPage) {
      case 'dashboard':
        return <TeacherDashboard />;
      case 'courses':
        return <TeacherMyCourses />;
      case 'create-course':
        return <CreateCourse />;
      case 'manage-course':
        return <ManageCourse />;
      case 'course-status':
        return <MyCourseStatus />;
      case 'students':
        return <TeacherStudents />;
      case 'assignments':
        return <TeacherAssignments />;
      case 'assignment-submissions':
        return <AssignmentSubmissions />;
      case 'messages':
        return <TeacherMessages />;
      case 'settings':
        return <Settings />;
      default:
        return <TeacherDashboard />;
    }
  }

  // Admin Routes
  if (user.role === 'admin') {
    switch (currentPage) {
      case 'dashboard':
        return <AdminDashboard />;
      case 'analytics':
        return <AdminAnalytics />;
      case 'teachers':
        return <AdminTeachers />;
      case 'students':
        return <AdminStudents />;
      case 'courses':
        return <AdminCourses />;
      case 'course-approval':
        return <CourseApproval />;
      case 'reports':
        return <AdminReports />;
      case 'settings':
        return <Settings />;
      default:
        return <AdminDashboard />;
    }
  }

  return <Login />;
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationProvider>
        <AppContent />
        <Toaster />
      </NavigationProvider>
    </AuthProvider>
  );
}
