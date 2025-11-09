import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useNavigation } from '../../context/NavigationContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Label } from '../../components/ui/label';
import { 
  BookOpen, 
  Video, 
  Users, 
  Star, 
  Edit, 
  Trash2, 
  Plus,
  FileText,
  ChevronDown,
  ChevronUp,
  Save,
  X
} from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface Lesson {
  _id: string;
  title: string;
  description?: string;
  duration?: number;
  videoUrl?: string;
  order: number;
}

interface Module {
  _id: string;
  title: string;
  description?: string;
  order: number;
  lessons: Lesson[];
}

interface Course {
  _id: string;
  title: string;
  description: string;
  thumbnail?: string;
  category: string;
  level: string;
  price: number;
  duration?: number;
  modules: Module[];
  approvalStatus: 'pending' | 'approved' | 'rejected';
  rejectedReason?: string;
  isPublished: boolean;
  students?: any[];
  views?: number;
  rating?: number;
}

interface Student {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  enrolledAt?: string;
}

interface CourseAnalytics {
  totalViews: number;
  totalEnrollments: number;
  averageRating: number;
}

export default function ManageCourse() {
  const { navigateTo } = useNavigation();
  const [course, setCourse] = useState<Course | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [analytics, setAnalytics] = useState<CourseAnalytics>({
    totalViews: 0,
    totalEnrollments: 0,
    averageRating: 0
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  
  // Form state for settings
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    level: '',
    price: 0,
    duration: 0
  });

  // Get courseId from URL or localStorage
  const [courseId, setCourseId] = useState<string>('');

  useEffect(() => {
    // Try to get courseId from localStorage (set when clicking Manage button)
    const storedCourseId = localStorage.getItem('selectedCourseId');
    if (storedCourseId) {
      setCourseId(storedCourseId);
    }
  }, []);

  useEffect(() => {
    if (courseId) {
      fetchCourse();
    }
  }, [courseId]);

  const fetchCourse = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      
      const response = await axios.get(`${API_URL}/courses/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const courseData = response.data.course || response.data;
      setCourse(courseData);
      
      // Initialize form data
      setFormData({
        title: courseData.title || '',
        description: courseData.description || '',
        category: courseData.category || '',
        level: courseData.level || '',
        price: courseData.price || 0,
        duration: courseData.duration || 0
      });

      // Fetch enrolled students
      fetchStudents();
      // Fetch analytics
      fetchAnalytics();
    } catch (error: any) {
      console.error('Failed to fetch course:', error);
      toast.error(error.response?.data?.message || 'Failed to load course');
      navigateTo('courses');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      
      const response = await axios.get(`${API_URL}/courses/${courseId}/students`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setStudents(response.data.students || []);
    } catch (error: any) {
      console.error('Failed to fetch students:', error);
      // Don't show error toast for this, just set empty array
      setStudents([]);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      
      const response = await axios.get(`${API_URL}/courses/${courseId}/analytics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setAnalytics(response.data.analytics || {
        totalViews: 0,
        totalEnrollments: 0,
        averageRating: 0
      });
    } catch (error: any) {
      console.error('Failed to fetch analytics:', error);
      // Set default analytics if not available
      setAnalytics({
        totalViews: 0,
        totalEnrollments: course?.students?.length || 0,
        averageRating: 0
      });
    }
  };

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [id]: id === 'price' || id === 'duration' ? Number(value) : value
    }));
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      const token = localStorage.getItem('niryah_token') || 
                    localStorage.getItem('token') || 
                    localStorage.getItem('access_token');
      
      const response = await axios.put(`${API_URL}/courses/${courseId}`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const updatedCourse = response.data.course || response.data;
      setCourse(updatedCourse);
      toast.success('Course updated successfully!');
    } catch (error: any) {
      console.error('Failed to save course:', error);
      toast.error(error.response?.data?.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const toggleModule = (moduleId: string) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId);
    } else {
      newExpanded.add(moduleId);
    }
    setExpandedModules(newExpanded);
  };

  const getApprovalStatusBadge = () => {
    if (!course) return null;

    switch (course.approvalStatus) {
      case 'approved':
        return <Badge className="bg-green-600">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'pending':
      default:
        return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">Pending Approval</Badge>;
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  if (!course) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Course not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto p-6 max-w-7xl">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold">{course.title}</h1>
              {getApprovalStatusBadge()}
            </div>
            <p className="text-muted-foreground">Manage your course content and settings</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigateTo('courses')}>
              <X className="h-4 w-4 mr-2" />
              Close
            </Button>
          </div>
        </div>

        {/* Rejection Notice */}
        {course.approvalStatus === 'rejected' && course.rejectedReason && (
          <Card className="mb-6 border-red-300 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-800">Course Rejected</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-red-700">
                <strong>Reason:</strong> {course.rejectedReason}
              </p>
              <p className="text-sm text-red-600 mt-2">
                Please make the necessary changes and resubmit your course for approval.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Pending Notice */}
        {course.approvalStatus === 'pending' && (
          <Card className="mb-6 border-yellow-300 bg-yellow-50">
            <CardContent className="pt-6">
              <p className="text-yellow-800">
                ⏳ Your course is pending admin approval. You'll be notified once it's reviewed.
              </p>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="content" className="space-y-6">
          <TabsList>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="students">Students</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* Content Tab */}
          <TabsContent value="content" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Course Structure</CardTitle>
                  <Button size="sm" variant="outline">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Module
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {course.modules && course.modules.length > 0 ? (
                  <div className="space-y-4">
                    {course.modules.map((module, index) => (
                      <Card key={module._id} className="border-2">
                        <CardHeader>
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleModule(module._id)}
                                >
                                  {expandedModules.has(module._id) ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </Button>
                                <CardTitle className="text-lg">
                                  Module {index + 1}: {module.title}
                                </CardTitle>
                              </div>
                              {module.description && (
                                <CardDescription className="mt-2 ml-10">
                                  {module.description}
                                </CardDescription>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary">
                                {module.lessons?.length || 0} lessons
                              </Badge>
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        
                        {expandedModules.has(module._id) && (
                          <CardContent>
                            <div className="space-y-2">
                              {module.lessons && module.lessons.length > 0 ? (
                                module.lessons.map((lesson, lessonIndex) => (
                                  <div
                                    key={lesson._id}
                                    className="flex items-center justify-between p-3 bg-muted rounded-lg"
                                  >
                                    <div className="flex items-center gap-3">
                                      {lesson.videoUrl ? (
                                        <Video className="h-5 w-5 text-primary" />
                                      ) : (
                                        <FileText className="h-5 w-5 text-muted-foreground" />
                                      )}
                                      <div>
                                        <p className="font-medium">
                                          {lessonIndex + 1}. {lesson.title}
                                        </p>
                                        {lesson.duration && (
                                          <p className="text-xs text-muted-foreground">
                                            {lesson.duration} min
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Button variant="ghost" size="sm">
                                        <Edit className="h-4 w-4" />
                                      </Button>
                                      <Button variant="ghost" size="sm">
                                        <Trash2 className="h-4 w-4 text-red-600" />
                                      </Button>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <p className="text-sm text-muted-foreground text-center py-4">
                                  No lessons added yet
                                </p>
                              )}
                              <Button variant="outline" size="sm" className="w-full mt-2">
                                <Plus className="h-4 w-4 mr-2" />
                                Add Lesson
                              </Button>
                            </div>
                          </CardContent>
                        )}
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">No modules added yet</p>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Module
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Students Tab */}
          <TabsContent value="students">
            <Card>
              <CardHeader>
                <CardTitle>Enrolled Students</CardTitle>
                <CardDescription>
                  {course.approvalStatus === 'approved' 
                    ? `${students.length} student${students.length !== 1 ? 's' : ''} enrolled in this course`
                    : 'Course must be approved before students can enroll'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {students.length > 0 ? (
                  <div className="space-y-4">
                    {students.map((student) => (
                      <div 
                        key={student._id} 
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                            {student.name?.charAt(0).toUpperCase() || 'S'}
                          </div>
                          <div>
                            <p className="font-medium">{student.name}</p>
                            <p className="text-sm text-muted-foreground">{student.email}</p>
                          </div>
                        </div>
                        {student.enrolledAt && (
                          <p className="text-sm text-muted-foreground">
                            Enrolled {new Date(student.enrolledAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No students enrolled yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Views
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.totalViews}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Total Enrollments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.totalEnrollments || students.length}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Average Rating
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold flex items-center gap-1">
                    <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    {analytics.averageRating.toFixed(1)}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>Course Settings</CardTitle>
                <CardDescription>Update your course details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="title">Course Title</Label>
                    <Input 
                      id="title" 
                      value={formData.title}
                      onChange={handleFormChange}
                      placeholder="Enter course title"
                    />
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea 
                      id="description" 
                      value={formData.description}
                      onChange={handleFormChange}
                      placeholder="Enter course description"
                      rows={4} 
                    />
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="category">Category</Label>
                      <Input 
                        id="category" 
                        value={formData.category}
                        onChange={handleFormChange}
                        placeholder="e.g., programming"
                      />
                    </div>
                    <div>
                      <Label htmlFor="level">Level</Label>
                      <Input 
                        id="level" 
                        value={formData.level}
                        onChange={handleFormChange}
                        placeholder="e.g., Beginner, Intermediate"
                      />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="price">Price (₹)</Label>
                      <Input 
                        id="price" 
                        type="number" 
                        value={formData.price}
                        onChange={handleFormChange}
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <Label htmlFor="duration">Duration (hours)</Label>
                      <Input 
                        id="duration" 
                        type="number" 
                        value={formData.duration}
                        onChange={handleFormChange}
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => {
                    setFormData({
                      title: course?.title || '',
                      description: course?.description || '',
                      category: course?.category || '',
                      level: course?.level || '',
                      price: course?.price || 0,
                      duration: course?.duration || 0
                    });
                  }}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveChanges} disabled={saving}>
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
