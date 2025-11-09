import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { courseAPI, enrollmentAPI, userAPI } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Progress } from '../../components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import { Search, Mail, Eye, X } from 'lucide-react';
import { toast } from 'sonner';

export const TeacherStudents = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [enrollmentsData, setEnrollmentsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching teacher students...');
      
      // Get teacher's courses
      const coursesData = await courseAPI.getTeacherCourses();
      const courses = Array.isArray(coursesData) ? coursesData : [];
      console.log('📚 Teacher courses:', courses.length);
      
      if (courses.length === 0) {
        setStudents([]);
        setEnrollmentsData([]);
        setLoading(false);
        return;
      }
      
      // Get all enrollments for these courses
      const allEnrollments: any[] = [];
      await Promise.all(
        courses.map(async (course: any) => {
          try {
            const courseId = course._id || course.id;
            const enrollments = await enrollmentAPI.getCourseEnrollments(courseId);
            const enrollmentsArray = Array.isArray(enrollments) ? enrollments : [];
            allEnrollments.push(...enrollmentsArray);
          } catch (error) {
            console.error(`Failed to fetch enrollments for course:`, error);
          }
        })
      );
      
      console.log('📝 Total enrollments:', allEnrollments.length);
      setEnrollmentsData(allEnrollments);
      
      // Get unique students - handle both populated and unpopulated studentId
      const uniqueStudentMap = new Map();
      
      allEnrollments.forEach((enrollment: any) => {
        const student = enrollment.studentId;
        if (student) {
          // If studentId is already populated (object with _id)
          if (typeof student === 'object' && student._id) {
            uniqueStudentMap.set(student._id, student);
          } else if (typeof student === 'string') {
            // If studentId is just an ID string, we'll fetch it later
            uniqueStudentMap.set(student, null);
          }
        }
      });
      
      // Fetch student details for those that aren't populated
      const studentsToFetch = Array.from(uniqueStudentMap.entries())
        .filter(([id, student]) => student === null)
        .map(([id]) => id);
      
      if (studentsToFetch.length > 0) {
        const fetchedStudents = await Promise.all(
          studentsToFetch.map(async (studentId: string) => {
            try {
              const student = await userAPI.getById(studentId);
              return student;
            } catch (error) {
              console.error(`Failed to fetch student ${studentId}:`, error);
              return null;
            }
          })
        );
        
        fetchedStudents.forEach((student: any) => {
          if (student && (student._id || student.id)) {
            uniqueStudentMap.set(student._id || student.id, student);
          }
        });
      }
      
      // Get all student objects
      const allStudents = Array.from(uniqueStudentMap.values()).filter(s => s !== null);
      console.log('✅ Found students:', allStudents.length);
      setStudents(allStudents);
      
    } catch (error: any) {
      console.error('❌ Failed to fetch students:', error);
      console.error('Error response:', error.response?.data);
      toast.error(error.response?.data?.message || 'Failed to load students');
      setStudents([]);
      setEnrollmentsData([]);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (student: any, studentId: string) => {
    const studentEnrollments = enrollmentsData.filter((e: any) => {
      const enrollmentStudentId = typeof e.studentId === 'object' 
        ? (e.studentId._id || e.studentId.id)
        : e.studentId;
      return enrollmentStudentId === studentId;
    });

    setSelectedStudent({
      ...student,
      enrollments: studentEnrollments
    });
    setShowDetailsDialog(true);
  };

  const handleSendEmail = (student: any) => {
    const email = student.email;
    if (!email) {
      toast.error('Student email not available');
      return;
    }

    // Open default email client
    const subject = encodeURIComponent('Message from your teacher');
    const body = encodeURIComponent(`Dear ${student.name},\n\n`);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    toast.success('Opening email client...');
  };

  const filteredStudents = students.filter(student => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      student.name?.toLowerCase().includes(query) ||
      student.email?.toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading students...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="mb-2 text-3xl">Students</h1>
          <p className="text-gray-600">Manage and track your students' progress</p>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input 
            placeholder="Search students..." 
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Students ({filteredStudents.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredStudents.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-gray-500 mb-4">
                  {searchQuery ? 'No students found matching your search' : 'No students enrolled yet'}
                </p>
                <p className="text-sm text-gray-400">
                  {searchQuery ? 'Try a different search term' : 'Students will appear here once they enroll in your courses'}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Enrolled Courses</TableHead>
                    <TableHead>Avg Progress</TableHead>
                    <TableHead>Last Active</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map(student => {
                    const studentId = student._id || student.id;
                    const studentEnrollments = enrollmentsData.filter((e: any) => {
                      const enrollmentStudentId = typeof e.studentId === 'object' 
                        ? (e.studentId._id || e.studentId.id)
                        : e.studentId;
                      return enrollmentStudentId === studentId;
                    });
                    
                    // Calculate actual average progress (only count if > 0)
                    const progressValues = studentEnrollments
                      .map((e: any) => parseFloat(e.progress) || 0)
                      .filter(p => !isNaN(p));
                    
                    const avgProgress = progressValues.length > 0
                      ? progressValues.reduce((acc: number, p: number) => acc + p, 0) / progressValues.length
                      : 0;
                    
                    return (
                      <TableRow key={studentId}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage src={student.avatar} />
                              <AvatarFallback className="bg-blue-600 text-white">
                                {student.name?.charAt(0)?.toUpperCase() || 'S'}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{student.name || 'Unknown'}</p>
                              <p className="text-sm text-gray-500">{student.email || ''}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{studentEnrollments.length} courses</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="w-32">
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="font-medium">{Math.round(avgProgress)}%</span>
                            </div>
                            <Progress value={avgProgress} className="h-2" />
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {student.createdAt ? new Date(student.createdAt).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              title="View Details"
                              onClick={() => handleViewDetails(student, studentId)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              title="Send Email"
                              onClick={() => handleSendEmail(student)}
                            >
                              <Mail className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Student Details Dialog */}
        <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Student Details</DialogTitle>
              <DialogDescription>
                View detailed information about the student
              </DialogDescription>
            </DialogHeader>
            
            {selectedStudent && (
              <div className="space-y-6">
                {/* Student Info */}
                <div className="flex items-start gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={selectedStudent.avatar} />
                    <AvatarFallback className="bg-blue-600 text-white text-xl">
                      {selectedStudent.name?.charAt(0)?.toUpperCase() || 'S'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold">{selectedStudent.name}</h3>
                    <p className="text-gray-600">{selectedStudent.email}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant="outline">Student</Badge>
                      {selectedStudent.isActive && <Badge className="bg-green-600">Active</Badge>}
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-600">Enrolled Courses</p>
                      <p className="text-2xl font-bold">{selectedStudent.enrollments?.length || 0}</p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-600">Avg Progress</p>
                      <p className="text-2xl font-bold">
                        {selectedStudent.enrollments?.length > 0
                          ? Math.round(
                              selectedStudent.enrollments.reduce((acc: number, e: any) => acc + (e.progress || 0), 0) / 
                              selectedStudent.enrollments.length
                            )
                          : 0}%
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-600">Joined</p>
                      <p className="text-sm font-semibold mt-2">
                        {selectedStudent.createdAt 
                          ? new Date(selectedStudent.createdAt).toLocaleDateString()
                          : 'N/A'}
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Enrolled Courses */}
                <div>
                  <h4 className="font-semibold mb-3">Enrolled Courses</h4>
                  {selectedStudent.enrollments?.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-4">No enrollments yet</p>
                  ) : (
                    <div className="space-y-3">
                      {selectedStudent.enrollments?.map((enrollment: any) => {
                        const course = enrollment.courseId || enrollment.course;
                        const courseTitle = typeof course === 'object' ? course.title : 'Course';
                        
                        return (
                          <Card key={enrollment._id}>
                            <CardContent className="pt-4">
                              <div className="flex items-center justify-between mb-2">
                                <p className="font-medium">{courseTitle}</p>
                                <Badge variant={enrollment.completed ? 'default' : 'secondary'}>
                                  {enrollment.completed ? 'Completed' : 'In Progress'}
                                </Badge>
                              </div>
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-gray-600">Progress</span>
                                  <span className="font-medium">{enrollment.progress || 0}%</span>
                                </div>
                                <Progress value={enrollment.progress || 0} className="h-2" />
                              </div>
                              <p className="text-xs text-gray-500 mt-2">
                                Enrolled: {enrollment.createdAt 
                                  ? new Date(enrollment.createdAt).toLocaleDateString()
                                  : 'N/A'}
                              </p>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-3 justify-end pt-4 border-t">
                  <Button variant="outline" onClick={() => setShowDetailsDialog(false)}>
                    Close
                  </Button>
                  <Button onClick={() => handleSendEmail(selectedStudent)}>
                    <Mail className="h-4 w-4 mr-2" />
                    Send Email
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};
