import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { courseAPI, enrollmentAPI, userAPI } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Search, Star, UserPlus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export const AdminCourses = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [enrollmentsMap, setEnrollmentsMap] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dialog states
  const [isAssignTeacherDialogOpen, setIsAssignTeacherDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  useEffect(() => {
    fetchCourses();
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      console.log('👥 Fetching teachers...');
      const allUsers = await userAPI.getAll();
      const teacherUsers = allUsers.filter((u: any) => u.role === 'teacher');
      console.log('✅ Teachers loaded:', teacherUsers.length);
      setTeachers(teacherUsers);
    } catch (error: any) {
      console.error('❌ Failed to fetch teachers:', error);
    }
  };

  const fetchCourses = async () => {
    try {
      setLoading(true);
      console.log('📚 Admin: Fetching ALL courses (including pending, approved, rejected)...');
      const coursesData = await courseAPI.getAllAdmin();
      console.log('✅ Admin: Courses loaded:', coursesData.length);
      console.log('   First course:', coursesData[0]?.title, '- Teacher ID:', coursesData[0]?.teacherId, '- Teacher Name:', coursesData[0]?.teacherName);
      setCourses(coursesData);

      // Fetch enrollments for each course
      const enrollmentsData: Record<string, any[]> = {};
      for (const course of coursesData) {
        try {
          const courseId = course._id || course.id;
          const enrollments = await enrollmentAPI.getCourseEnrollments(courseId);
          enrollmentsData[courseId] = Array.isArray(enrollments) ? enrollments : [];
        } catch (error) {
          console.error(`Failed to fetch enrollments for course ${course._id || course.id}:`, error);
          enrollmentsData[course._id || course.id] = [];
        }
      }
      setEnrollmentsMap(enrollmentsData);
    } catch (error: any) {
      console.error('❌ Failed to fetch courses:', error);
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const handleAssignTeacher = async () => {
    try {
      if (!selectedCourse || !selectedTeacherId) {
        toast.error('Please select a teacher');
        return;
      }

      console.log('👨‍🏫 Assigning teacher to course:', selectedCourse.title);
      console.log('   New teacher ID:', selectedTeacherId);

      const result = await courseAPI.update(selectedCourse._id || selectedCourse.id, {
        teacherId: selectedTeacherId
      });

      console.log('✅ Teacher assignment result:', result);

      toast.success('Teacher assigned successfully!');
      setIsAssignTeacherDialogOpen(false);
      setSelectedCourse(null);
      setSelectedTeacherId('');
      
      // Refresh both courses and teachers to ensure we have latest data
      await Promise.all([fetchCourses(), fetchTeachers()]);
    } catch (error: any) {
      console.error('❌ Error assigning teacher:', error);
      toast.error(error.response?.data?.message || 'Failed to assign teacher');
    }
  };

  const handleDeleteCourse = async () => {
    try {
      if (!selectedCourse) return;

      console.log('🗑️ Deleting course:', selectedCourse.title);

      await courseAPI.delete(selectedCourse._id || selectedCourse.id);

      toast.success('Course deleted successfully');
      setIsDeleteDialogOpen(false);
      setSelectedCourse(null);
      fetchCourses();
    } catch (error: any) {
      console.error('❌ Error deleting course:', error);
      toast.error(error.response?.data?.message || 'Failed to delete course');
    }
  };

  const openAssignTeacherDialog = (course: any) => {
    setSelectedCourse(course);
    setSelectedTeacherId(course.teacherId || '');
    setIsAssignTeacherDialogOpen(true);
  };

  const openDeleteDialog = (course: any) => {
    setSelectedCourse(course);
    setIsDeleteDialogOpen(true);
  };

  const filteredCourses = courses.filter(course =>
    course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (course.category && course.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (course.teacherName && course.teacherName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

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
          <h1 className="mb-2 text-3xl">Courses</h1>
          <p className="text-gray-600">Manage all platform courses</p>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input 
            placeholder="Search courses..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>All Courses ({filteredCourses.length})</CardTitle>
            <Button variant="outline" size="sm" onClick={fetchCourses}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Course</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Enrollments</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCourses.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-gray-500 py-8">
                      {searchTerm ? 'No courses match your search' : 'No courses found'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCourses.map(course => {
                    const courseId = course._id || course.id;
                    const enrollments = enrollmentsMap[courseId] || [];
                    const lessonsCount = Array.isArray(course.lessons) ? course.lessons.length : 0;
                    const teacher = teachers.find(t => (t._id || t.id) === course.teacherId);
                    
                    // Status badge variant
                    let statusVariant: "default" | "secondary" | "destructive" | "outline" = "outline";
                    let statusText = course.approvalStatus || 'pending';
                    if (statusText === 'approved') statusVariant = 'default';
                    if (statusText === 'rejected') statusVariant = 'destructive';
                    if (statusText === 'pending') statusVariant = 'secondary';
                    
                    return (
                      <TableRow key={courseId}>
                        <TableCell>
                          <div>
                            <p className="max-w-md font-medium">{course.title}</p>
                            <p className="text-sm text-gray-500">{lessonsCount} lessons</p>
                          </div>
                        </TableCell>
                        <TableCell>{teacher?.name || course.teacherName || 'Not assigned'}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{course.category || 'Uncategorized'}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={course.type === 'free' ? 'secondary' : 'default'}>
                            {course.type || 'free'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant}>
                            {statusText}
                          </Badge>
                        </TableCell>
                        <TableCell>{enrollments.length}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            {course.rating || 0}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => openAssignTeacherDialog(course)}
                            >
                              {course.teacherId ? (
                                <>
                                  <RefreshCw className="mr-1 h-3 w-3" />
                                  Change
                                </>
                              ) : (
                                <>
                                  <UserPlus className="mr-1 h-3 w-3" />
                                  Assign
                                </>
                              )}
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => openDeleteDialog(course)}
                            >
                              <Trash2 className="mr-1 h-3 w-3" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Assign/Change Teacher Dialog */}
      <Dialog open={isAssignTeacherDialogOpen} onOpenChange={setIsAssignTeacherDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedCourse?.teacherId ? 'Change Teacher' : 'Assign Teacher'}
            </DialogTitle>
            <DialogDescription>
              Select a teacher for the course "{selectedCourse?.title}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="teacher">Teacher</Label>
              <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
                <SelectTrigger id="teacher">
                  <SelectValue placeholder="Select a teacher" />
                </SelectTrigger>
                <SelectContent>
                  {teachers.map(teacher => (
                    <SelectItem key={teacher._id || teacher.id} value={teacher._id || teacher.id}>
                      {teacher.name} - {teacher.subjects?.join(', ') || 'No subjects'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsAssignTeacherDialogOpen(false);
                setSelectedCourse(null);
                setSelectedTeacherId('');
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleAssignTeacher}>
              {selectedCourse?.teacherId ? 'Change Teacher' : 'Assign Teacher'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Course Confirmation */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the course "{selectedCourse?.title}". 
              This action cannot be undone and will affect all enrolled students.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={handleDeleteCourse}
              className="bg-red-600 hover:bg-red-700"
            >
              Yes, Delete Course
            </AlertDialogAction>
            <AlertDialogCancel
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setSelectedCourse(null);
              }}
            >
              Cancel
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};
