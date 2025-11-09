import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { CourseCard } from '../../components/CourseCard';
import { useAuth } from '../../context/AuthContext';
import { useNavigation } from '../../context/NavigationContext';
import { courseAPI, enrollmentAPI } from '../../services/api';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Search, SlidersHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';

export const BrowseCourses = () => {
  const { user } = useAuth();
  const { navigateTo, setPageData } = useNavigation();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState<any[]>([]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const categories = ['all', ...new Set(courses.map(c => c.category))];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      console.log('📚 BrowseCourses: Fetching courses...');
      
      const [coursesData, enrollmentsData] = await Promise.all([
        courseAPI.getAll(),
        enrollmentAPI.getMyEnrollments()
      ]);
      
      console.log('✅ BrowseCourses: Courses received:', coursesData.length);
      console.log('   Courses:', coursesData);
      console.log('✅ BrowseCourses: Enrollments received:', enrollmentsData.length);
      
      setCourses(coursesData);
      // Extract course IDs from enrollments - handle both courseId and course fields
      const enrolledIds = enrollmentsData.map((e: any) => {
        const courseRef = e.course || e.courseId;
        return courseRef?._id || courseRef?.id || courseRef;
      }).filter(Boolean);
      setEnrolledCourseIds(enrolledIds);
    } catch (error: any) {
      console.error('❌ Failed to fetch courses:', error);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = courses.filter(course => {
    // Only show approved courses to students
    const isApproved = course.approvalStatus === 'approved';
    const matchesCategory = selectedCategory === 'all' || course.category === selectedCategory;
    const matchesType = selectedType === 'all' || 
      (selectedType === 'paid' && course.type === 'paid') || 
      (selectedType === 'free' && course.type === 'free');
    const matchesSearch = course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          course.description.toLowerCase().includes(searchQuery.toLowerCase());
    return isApproved && matchesCategory && matchesType && matchesSearch;
  });

  const handleEnroll = (course: any) => {
    setPageData({ course });
    if (course.type === 'paid') {
      // For paid courses, go to course detail page which will show buy button
      navigateTo('course-detail');
    } else {
      // For free courses, try to enroll directly
      enrollInFreeCourse(course);
    }
  };

  const enrollInFreeCourse = async (course: any) => {
    try {
      console.log('📝 Enrolling in free course:', course.title);
      await enrollmentAPI.enroll(course._id);
      toast.success('Successfully enrolled!');
      
      // Refresh data to update enrollment status
      fetchData();
      
      // Navigate to course detail
      setPageData({ course });
      navigateTo('course-detail');
    } catch (error: any) {
      console.error('❌ Failed to enroll:', error);
      toast.error(error.response?.data?.message || 'Failed to enroll');
    }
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
        <div>
          <h1 className="mb-2 text-3xl">Browse Courses</h1>
          <p className="text-gray-600">Explore our catalog of courses</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 rounded-lg border bg-white p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input 
              placeholder="Search courses..." 
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full md:w-[200px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.filter(c => c !== 'all').map(category => (
                <SelectItem key={category} value={category}>{category}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger className="w-full md:w-[150px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="free">Free</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="icon">
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>

        {/* Active Filters */}
        {(selectedCategory !== 'all' || selectedType !== 'all' || searchQuery) && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Active filters:</span>
            {selectedCategory !== 'all' && (
              <Badge variant="secondary" className="gap-1">
                {selectedCategory}
                <button onClick={() => setSelectedCategory('all')} className="ml-1">×</button>
              </Badge>
            )}
            {selectedType !== 'all' && (
              <Badge variant="secondary" className="gap-1">
                {selectedType}
                <button onClick={() => setSelectedType('all')} className="ml-1">×</button>
              </Badge>
            )}
            {searchQuery && (
              <Badge variant="secondary" className="gap-1">
                "{searchQuery}"
                <button onClick={() => setSearchQuery('')} className="ml-1">×</button>
              </Badge>
            )}
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedType('all');
                setSearchQuery('');
              }}
            >
              Clear all
            </Button>
          </div>
        )}

        {/* Results */}
        <div>
          <p className="mb-4 text-sm text-gray-600">
            Showing {filteredCourses.length} course{filteredCourses.length !== 1 ? 's' : ''}
          </p>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map(course => (
              <CourseCard
                key={course._id}
                course={course}
                enrolled={enrolledCourseIds.includes(course._id)}
                onEnroll={() => handleEnroll(course)}
                onContinue={() => {
                  setPageData({ course });
                  navigateTo('course-detail');
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
