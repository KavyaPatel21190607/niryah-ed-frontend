import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { userAPI, courseAPI, enrollmentAPI } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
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
  DialogTrigger,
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
import { Label } from '../../components/ui/label';
import { Search, Plus, MoreVertical, Star, Edit, Ban, Trash2, UserX } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '../../components/ui/dropdown-menu';
import { toast } from 'sonner';

export const AdminTeachers = () => {
  const [teachers, setTeachers] = useState<any[]>([]);
  const [coursesMap, setCoursesMap] = useState<Record<string, any[]>>({});
  const [enrollmentsMap, setEnrollmentsMap] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isSuspendDialogOpen, setIsSuspendDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    subjects: '',
    qualifications: '',
    experience: '',
    bio: '',
    phoneNumber: ''
  });

  const [suspendData, setSuspendData] = useState({
    days: '',
    reason: ''
  });

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      console.log('📚 Fetching teachers...');
      const allUsers = await userAPI.getAll();
      const teacherUsers = allUsers.filter((u: any) => u.role === 'teacher');
      setTeachers(teacherUsers);

      const allCourses = await courseAPI.getAll();

      // Group courses by teacher
      const coursesData: Record<string, any[]> = {};
      const enrollmentsData: Record<string, any[]> = {};

      for (const teacher of teacherUsers) {
        const teacherId = teacher._id || teacher.id;
        const teacherCourses = allCourses.filter((c: any) => (c.teacherId === teacherId || c.teacherId === teacher.id));
        coursesData[teacherId] = teacherCourses;

        // Get enrollments for teacher's courses
        const teacherEnrollments: any[] = [];
        for (const course of teacherCourses) {
          try {
            const courseEnrollments = await enrollmentAPI.getCourseEnrollments(course.id || course._id);
            teacherEnrollments.push(...(Array.isArray(courseEnrollments) ? courseEnrollments : []));
          } catch (error) {
            console.error(`Failed to fetch enrollments for course ${course.id}:`, error);
          }
        }
        enrollmentsData[teacherId] = teacherEnrollments;
      }

      setCoursesMap(coursesData);
      setEnrollmentsMap(enrollmentsData);
      
      console.log('✅ Teachers loaded:', teacherUsers.length);
    } catch (error: any) {
      console.error('❌ Failed to fetch teachers:', error);
      toast.error('Failed to load teachers');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTeacher = async () => {
    try {
      if (!formData.name || !formData.email || !formData.password) {
        toast.error('Please fill in all required fields');
        return;
      }

      console.log('➕ Creating teacher:', formData.email);
      
      await userAPI.createTeacher({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        subjects: formData.subjects.split(',').map(s => s.trim()).filter(s => s),
        qualifications: formData.qualifications,
        experience: parseInt(formData.experience) || 0,
        bio: formData.bio,
        phoneNumber: formData.phoneNumber
      });

      toast.success('Teacher added successfully!');
      setIsAddDialogOpen(false);
      setFormData({
        name: '',
        email: '',
        password: '',
        subjects: '',
        qualifications: '',
        experience: '',
        bio: '',
        phoneNumber: ''
      });
      fetchTeachers();
    } catch (error: any) {
      console.error('❌ Error adding teacher:', error);
      toast.error(error.response?.data?.message || 'Failed to add teacher');
    }
  };

  const handleEditTeacher = async () => {
    try {
      if (!selectedTeacher) return;

      console.log('✏️ Updating teacher:', selectedTeacher.email);

      await userAPI.update(selectedTeacher._id || selectedTeacher.id, {
        name: formData.name,
        subjects: formData.subjects.split(',').map(s => s.trim()).filter(s => s),
        qualifications: formData.qualifications,
        experience: parseInt(formData.experience) || 0,
        bio: formData.bio,
        phoneNumber: formData.phoneNumber
      });

      toast.success('Teacher updated successfully!');
      setIsEditDialogOpen(false);
      setSelectedTeacher(null);
      fetchTeachers();
    } catch (error: any) {
      console.error('❌ Error updating teacher:', error);
      toast.error(error.response?.data?.message || 'Failed to update teacher');
    }
  };

  const handleSuspendTeacher = async () => {
    try {
      if (!selectedTeacher || !suspendData.days) {
        toast.error('Please specify suspension duration');
        return;
      }

      console.log('⏸️ Suspending teacher:', selectedTeacher.email, 'for', suspendData.days, 'days');

      await userAPI.suspendTeacher(
        selectedTeacher._id || selectedTeacher.id,
        parseInt(suspendData.days),
        suspendData.reason
      );

      toast.success(`Teacher suspended for ${suspendData.days} days`);
      setIsSuspendDialogOpen(false);
      setSelectedTeacher(null);
      setSuspendData({ days: '', reason: '' });
      fetchTeachers();
    } catch (error: any) {
      console.error('❌ Error suspending teacher:', error);
      toast.error(error.response?.data?.message || 'Failed to suspend teacher');
    }
  };

  const handleDeleteTeacher = async () => {
    try {
      if (!selectedTeacher) return;

      console.log('🗑️ Deleting teacher:', selectedTeacher.email);

      await userAPI.delete(selectedTeacher._id || selectedTeacher.id);

      toast.success('Teacher removed from platform');
      setIsDeleteDialogOpen(false);
      setSelectedTeacher(null);
      fetchTeachers();
    } catch (error: any) {
      console.error('❌ Error deleting teacher:', error);
      toast.error(error.response?.data?.message || 'Failed to delete teacher');
    }
  };

  const handleUnsuspendTeacher = async (teacher: any) => {
    try {
      console.log('▶️ Unsuspending teacher:', teacher.email);

      await userAPI.unsuspendTeacher(teacher._id || teacher.id);

      toast.success('Teacher suspension removed');
      fetchTeachers();
    } catch (error: any) {
      console.error('❌ Error unsuspending teacher:', error);
      toast.error(error.response?.data?.message || 'Failed to unsuspend teacher');
    }
  };

  const openEditDialog = (teacher: any) => {
    setSelectedTeacher(teacher);
    setFormData({
      name: teacher.name,
      email: teacher.email,
      password: '',
      subjects: Array.isArray(teacher.subjects) ? teacher.subjects.join(', ') : '',
      qualifications: teacher.qualifications || '',
      experience: teacher.experience?.toString() || '0',
      bio: teacher.bio || '',
      phoneNumber: teacher.phoneNumber || ''
    });
    setIsEditDialogOpen(true);
  };

  const openSuspendDialog = (teacher: any) => {
    setSelectedTeacher(teacher);
    setSuspendData({ days: '', reason: '' });
    setIsSuspendDialogOpen(true);
  };

  const openDeleteDialog = (teacher: any) => {
    setSelectedTeacher(teacher);
    setIsDeleteDialogOpen(true);
  };

  const filteredTeachers = teachers.filter(teacher =>
    teacher.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    teacher.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading teachers...</p>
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
            <h1 className="mb-2 text-3xl font-bold">Teachers</h1>
            <p className="text-gray-600">Manage platform teachers ({teachers.length} total)</p>
          </div>
          
          <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Teacher
          </Button>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input 
            placeholder="Search teachers..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Teachers ({filteredTeachers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Subjects</TableHead>
                  <TableHead>Courses</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Experience</TableHead>
                  <TableHead>Avg Rating</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTeachers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-gray-500 py-8">
                      No teachers found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTeachers.map(teacher => {
                    const teacherId = teacher._id || teacher.id;
                    const teacherCourses = coursesMap[teacherId] || [];
                    const teacherEnrollments = enrollmentsMap[teacherId] || [];
                    const avgRating = teacherCourses.length > 0
                      ? teacherCourses.reduce((acc: number, c: any) => acc + (c.rating || 0), 0) / teacherCourses.length
                      : 0;
                    
                    const isSuspended = teacher.suspendedUntil && new Date(teacher.suspendedUntil) > new Date();
                    
                    return (
                      <TableRow key={teacherId}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage src={teacher.avatar} />
                              <AvatarFallback>{teacher.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{teacher.name}</p>
                              <p className="text-sm text-gray-500">{teacher.email}</p>
                              {teacher.phoneNumber && (
                                <p className="text-xs text-gray-400">{teacher.phoneNumber}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {teacher.subjects && teacher.subjects.length > 0 ? (
                              teacher.subjects.slice(0, 2).map((subject: string, idx: number) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {subject}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-gray-400 text-sm">Not specified</span>
                            )}
                            {teacher.subjects && teacher.subjects.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{teacher.subjects.length - 2}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{teacherCourses.length}</TableCell>
                        <TableCell>{[...new Set(teacherEnrollments.map((e: any) => e.studentId))].length}</TableCell>
                        <TableCell>{teacher.experience || 0} years</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            {avgRating.toFixed(1)}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gray-600">
                          {new Date(teacher.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {isSuspended ? (
                            <Badge variant="destructive" className="gap-1">
                              <Ban className="h-3 w-3" />
                              Suspended
                            </Badge>
                          ) : teacher.isActive ? (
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
                              onClick={() => openEditDialog(teacher)}
                            >
                              <Edit className="mr-1 h-3 w-3" />
                              Edit
                            </Button>
                            {isSuspended ? (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleUnsuspendTeacher(teacher)}
                                className="border-green-500 text-green-600 hover:bg-green-50"
                              >
                                <Ban className="mr-1 h-3 w-3" />
                                Unsuspend
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => openSuspendDialog(teacher)}
                              >
                                <UserX className="mr-1 h-3 w-3" />
                                Suspend
                              </Button>
                            )}
                            <Button 
                              variant="destructive" 
                              size="sm"
                              onClick={() => openDeleteDialog(teacher)}
                            >
                              <Trash2 className="mr-1 h-3 w-3" />
                              Fire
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

        {/* Add Teacher Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Teacher</DialogTitle>
              <DialogDescription>
                Create a new teacher account with detailed information
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input 
                    id="name" 
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="teacher@niryah.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Temporary Password *</Label>
                  <Input 
                    id="password" 
                    type="password"
                    placeholder="Min. 6 characters"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone Number</Label>
                  <Input 
                    id="phoneNumber" 
                    placeholder="+91 1234567890"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subjects">Subjects (comma-separated)</Label>
                <Input 
                  id="subjects" 
                  placeholder="Mathematics, Physics, Chemistry"
                  value={formData.subjects}
                  onChange={(e) => setFormData({ ...formData, subjects: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="qualifications">Qualifications</Label>
                  <Input 
                    id="qualifications" 
                    placeholder="M.Sc. in Mathematics, B.Ed"
                    value={formData.qualifications}
                    onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="experience">Experience (years)</Label>
                  <Input 
                    id="experience" 
                    type="number"
                    placeholder="5"
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio / Description</Label>
                <Textarea 
                  id="bio" 
                  placeholder="Brief description about the teacher..."
                  rows={3}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleAddTeacher}>Create Teacher</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Teacher Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Teacher</DialogTitle>
              <DialogDescription>
                Update teacher information
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input 
                  id="edit-name" 
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phoneNumber">Phone Number</Label>
                <Input 
                  id="edit-phoneNumber" 
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-subjects">Subjects (comma-separated)</Label>
                <Input 
                  id="edit-subjects" 
                  value={formData.subjects}
                  onChange={(e) => setFormData({ ...formData, subjects: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-qualifications">Qualifications</Label>
                  <Input 
                    id="edit-qualifications" 
                    value={formData.qualifications}
                    onChange={(e) => setFormData({ ...formData, qualifications: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-experience">Experience (years)</Label>
                  <Input 
                    id="edit-experience" 
                    type="number"
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-bio">Bio / Description</Label>
                <Textarea 
                  id="edit-bio" 
                  rows={3}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleEditTeacher}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Suspend Teacher Dialog */}
        <Dialog open={isSuspendDialogOpen} onOpenChange={setIsSuspendDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Suspend Teacher</DialogTitle>
              <DialogDescription>
                Temporarily suspend {selectedTeacher?.name} from the platform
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
              <Button variant="destructive" onClick={handleSuspendTeacher}>Suspend Teacher</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Teacher Confirmation */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent className="max-w-md p-6">
            <AlertDialogHeader>
              <AlertDialogTitle>Fire Teacher?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to permanently remove <strong>{selectedTeacher?.name}</strong> from the platform? 
                This action cannot be undone. All their courses will remain but will need to be reassigned.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex flex-col gap-3 mt-6 w-full">
              <Button 
                variant="destructive"
                onClick={() => {
                  handleDeleteTeacher();
                }}
              >
                Yes, Fire Teacher
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setIsDeleteDialogOpen(false)}
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
};
