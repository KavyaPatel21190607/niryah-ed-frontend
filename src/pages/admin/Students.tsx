import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { userAPI, enrollmentAPI } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import { Progress } from '../../components/ui/progress';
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
import { Search, UserX, Ban, Eye, Clock, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

export const AdminStudents = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [enrollmentsMap, setEnrollmentsMap] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dialog states
  const [isSuspendDialogOpen, setIsSuspendDialogOpen] = useState(false);
  const [isProgressDialogOpen, setIsProgressDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  // Form states
  const [suspendData, setSuspendData] = useState({
    days: '',
    reason: ''
  });

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      console.log('📚 Fetching students...');
      const allUsers = await userAPI.getAll();
      const studentUsers = allUsers.filter((u: any) => u.role === 'student');
      setStudents(studentUsers);

      // Fetch enrollments for each student
      const enrollmentsData: Record<string, any[]> = {};
      for (const student of studentUsers) {
        const studentId = student._id || student.id;
        enrollmentsData[studentId] = [];
        
        // Get enrollments from all courses for this student
        // We'll collect them individually since there's no getAll for enrollments
      }
      setEnrollmentsMap(enrollmentsData);
      console.log('✅ Students loaded:', studentUsers.length);
    } catch (error: any) {
      console.error('❌ Failed to fetch students:', error);
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const handleSuspendStudent = async () => {
    try {
      if (!selectedStudent || !suspendData.days) {
        toast.error('Please specify suspension duration');
        return;
      }

      console.log('⏸️ Suspending student:', selectedStudent.email, 'for', suspendData.days, 'days');

      await userAPI.suspendTeacher(
        selectedStudent._id || selectedStudent.id,
        parseInt(suspendData.days),
        suspendData.reason
      );

      toast.success(`Student suspended for ${suspendData.days} days`);
      setIsSuspendDialogOpen(false);
      setSelectedStudent(null);
      setSuspendData({ days: '', reason: '' });
      fetchStudents();
    } catch (error: any) {
      console.error('❌ Error suspending student:', error);
      toast.error(error.response?.data?.message || 'Failed to suspend student');
    }
  };

  const handleUnsuspendStudent = async (student: any) => {
    try {
      console.log('▶️ Unsuspending student:', student.email);

      await userAPI.unsuspendTeacher(student._id || student.id);

      toast.success('Student suspension removed');
      fetchStudents();
    } catch (error: any) {
      console.error('❌ Error unsuspending student:', error);
      toast.error(error.response?.data?.message || 'Failed to unsuspend student');
    }
  };

  const openSuspendDialog = (student: any) => {
    setSelectedStudent(student);
    setSuspendData({ days: '', reason: '' });
    setIsSuspendDialogOpen(true);
  };

  const openProgressDialog = (student: any) => {
    setSelectedStudent(student);
    setIsProgressDialogOpen(true);
  };

  const formatTime = (minutes: number) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <p className="text-gray-600">Manage platform students</p>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input 
            placeholder="Search students..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Students ({filteredStudents.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Enrolled Courses</TableHead>
                  <TableHead>Avg Progress</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-gray-500 py-8">
                      No students found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map(student => {
                    const studentId = student._id || student.id;
                    const studentEnrollments = enrollmentsMap[studentId] || [];
                    const avgProgress = studentEnrollments.length > 0
                      ? studentEnrollments.reduce((acc: number, e: any) => acc + (e.progress || 0), 0) / studentEnrollments.length
                      : 0;
                    
                    const isSuspended = student.suspendedUntil && new Date(student.suspendedUntil) > new Date();
                    
                    return (
                      <TableRow key={studentId}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage src={student.avatar} />
                              <AvatarFallback>{student.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{student.name}</p>
                              <p className="text-sm text-gray-500">{student.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{studentEnrollments.length} courses</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={avgProgress} className="w-16" />
                            <span className="text-sm text-gray-600">{Math.round(avgProgress)}%</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {new Date(student.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {isSuspended ? (
                            <Badge variant="destructive" className="gap-1">
                              <Ban className="h-3 w-3" />
                              Suspended
                            </Badge>
                          ) : student.isActive ? (
                            <Badge variant="secondary" className="bg-green-100 text-green-700">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Inactive</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => openProgressDialog(student)}
                            >
                              <Eye className="mr-1 h-3 w-3" />
                              Progress
                            </Button>
                            {isSuspended ? (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleUnsuspendStudent(student)}
                                className="border-green-500 text-green-600 hover:bg-green-50"
                              >
                                <Ban className="mr-1 h-3 w-3" />
                                Unsuspend
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => openSuspendDialog(student)}
                              >
                                <UserX className="mr-1 h-3 w-3" />
                                Suspend
                              </Button>
                            )}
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

        {/* Suspend Student Dialog */}
        <Dialog open={isSuspendDialogOpen} onOpenChange={setIsSuspendDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Suspend Student</DialogTitle>
              <DialogDescription>
                Temporarily suspend {selectedStudent?.name} from the platform
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="suspend-days">Suspension Duration (days) *</Label>
                <Input 
                  id="suspend-days" 
                  type="number"
                  placeholder="7"
                  value={suspendData.days}
                  onChange={(e) => setSuspendData({ ...suspendData, days: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="suspend-reason">Reason</Label>
                <Textarea 
                  id="suspend-reason" 
                  placeholder="Reason for suspension..."
                  rows={3}
                  value={suspendData.reason}
                  onChange={(e) => setSuspendData({ ...suspendData, reason: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsSuspendDialogOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleSuspendStudent}>Suspend Student</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Progress Dialog */}
        <Dialog open={isProgressDialogOpen} onOpenChange={setIsProgressDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Student Progress - {selectedStudent?.name}</DialogTitle>
              <DialogDescription>
                View detailed course progress and time spent
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {selectedStudent && (() => {
                const studentId = selectedStudent._id || selectedStudent.id;
                const studentEnrollments = enrollmentsMap[studentId] || [];
                
                if (studentEnrollments.length === 0) {
                  return (
                    <div className="text-center text-gray-500 py-8">
                      <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                      <p>No enrolled courses yet</p>
                    </div>
                  );
                }

                return studentEnrollments.map((enrollment: any) => (
                  <Card key={enrollment._id || enrollment.id}>
                    <CardContent className="pt-6">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold">{enrollment.courseId || 'Course'}</h4>
                            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                              <div className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                <span>{formatTime(enrollment.timeSpent || 0)}</span>
                              </div>
                              <div>
                                Enrolled: {new Date(enrollment.enrolledAt || enrollment.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                          <Badge variant={enrollment.progress === 100 ? "default" : "secondary"}>
                            {enrollment.progress || 0}% Complete
                          </Badge>
                        </div>
                        <Progress value={enrollment.progress || 0} className="h-2" />
                        {enrollment.lastAccessed && (
                          <p className="text-xs text-gray-500">
                            Last accessed: {new Date(enrollment.lastAccessed).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ));
              })()}
            </div>
            <DialogFooter>
              <Button onClick={() => setIsProgressDialogOpen(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};
