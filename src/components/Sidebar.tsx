import { 
  LayoutDashboard, 
  BookOpen, 
  GraduationCap, 
  Award, 
  Settings,
  Users,
  BarChart3,
  FileText,
  Video,
  ClipboardCheck,
  CheckCircle,
  Clock,
  MessageSquare,
  ClipboardList,
  Star
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { cn } from './ui/utils';

interface NavItem {
  title: string;
  icon: any;
  href: string;
  active?: boolean;
}

export const Sidebar = () => {
  const { user } = useAuth();
  const { currentPage, navigateTo } = useNavigation();

  const getNavItems = (): NavItem[] => {
    if (user?.role === 'student') {
      return [
        { title: 'Dashboard', icon: LayoutDashboard, href: 'dashboard' },
        { title: 'My Courses', icon: BookOpen, href: 'courses' },
        { title: 'Browse Courses', icon: GraduationCap, href: 'browse' },
        { title: 'Assignments', icon: ClipboardList, href: 'assignments' },
        { title: 'Messages', icon: MessageSquare, href: 'messages' },
        { title: 'Rating', icon: Star, href: 'rating' },
        { title: 'Certificates', icon: Award, href: 'certificates' },
        { title: 'Settings', icon: Settings, href: 'settings' },
      ];
    }
    
    if (user?.role === 'teacher') {
      return [
        { title: 'Dashboard', icon: LayoutDashboard, href: 'dashboard' },
        { title: 'My Courses', icon: BookOpen, href: 'courses' },
        { title: 'Course Status', icon: Clock, href: 'course-status' },
        { title: 'Students', icon: Users, href: 'students' },
        { title: 'Assignments', icon: ClipboardCheck, href: 'assignments' },
        { title: 'Messages', icon: MessageSquare, href: 'messages' },
        { title: 'Settings', icon: Settings, href: 'settings' },
      ];
    }
    
    // Admin
    return [
      { title: 'Dashboard', icon: LayoutDashboard, href: 'dashboard' },
      { title: 'Analytics', icon: BarChart3, href: 'analytics' },
      { title: 'Course Approval', icon: CheckCircle, href: 'course-approval' },
      { title: 'Teachers', icon: Users, href: 'teachers' },
      { title: 'Students', icon: GraduationCap, href: 'students' },
      { title: 'Courses', icon: BookOpen, href: 'courses' },
      { title: 'Reports', icon: FileText, href: 'reports' },
      { title: 'Settings', icon: Settings, href: 'settings' },
    ];
  };

  const navItems = getNavItems();

  return (
    <aside className="w-64 border-r bg-white min-h-[calc(100vh-4rem)]">
      <nav className="space-y-1 p-4">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.href;
          
          return (
            <button
              key={item.href}
              onClick={() => navigateTo(item.href)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-700 hover:bg-gray-100'
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.title}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
