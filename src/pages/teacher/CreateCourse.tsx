import { useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useNavigation } from '../../context/NavigationContext';
import { useAuth } from '../../context/AuthContext';
import { courseAPI, uploadAPI } from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../components/ui/accordion';
import { ChevronLeft, Upload, Plus, X, GripVertical, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import VideoUpload from '../../components/VideoUpload';

interface Lesson {
  title: string;
  description: string;
  videoUrl: string;
  duration: string;
  order: number;
}

interface Module {
  title: string;
  description: string;
  lessons: Lesson[];
  order: number;
}

export const CreateCourse = () => {
  const { navigateTo } = useNavigation();
  const { user } = useAuth();
  const [courseType, setCourseType] = useState<'free' | 'paid'>('free');
  const [modules, setModules] = useState<Module[]>([
    {
      title: '',
      description: '',
      lessons: [{ title: '', description: '', videoUrl: '', duration: '', order: 1 }],
      order: 1
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>('');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    level: 'beginner',
    duration: '',
    price: ''
  });

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnail(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  // Module Management
  const addModule = () => {
    setModules([
      ...modules,
      {
        title: '',
        description: '',
        lessons: [{ title: '', description: '', videoUrl: '', duration: '', order: 1 }],
        order: modules.length + 1
      }
    ]);
  };

  const removeModule = (moduleIndex: number) => {
    if (modules.length > 1) {
      setModules(modules.filter((_, i) => i !== moduleIndex));
    }
  };

  const updateModule = (moduleIndex: number, field: keyof Module, value: string) => {
    const newModules = [...modules];
    newModules[moduleIndex] = { ...newModules[moduleIndex], [field]: value };
    setModules(newModules);
  };

  // Lesson Management within Module
  const addLesson = (moduleIndex: number) => {
    const newModules = [...modules];
    const currentLessons = newModules[moduleIndex].lessons;
    newModules[moduleIndex].lessons = [
      ...currentLessons,
      { title: '', description: '', videoUrl: '', duration: '', order: currentLessons.length + 1 }
    ];
    setModules(newModules);
  };

  const removeLesson = (moduleIndex: number, lessonIndex: number) => {
    const newModules = [...modules];
    if (newModules[moduleIndex].lessons.length > 1) {
      newModules[moduleIndex].lessons = newModules[moduleIndex].lessons.filter((_, i) => i !== lessonIndex);
      setModules(newModules);
    }
  };

  const updateLesson = (moduleIndex: number, lessonIndex: number, field: keyof Lesson, value: string) => {
    const newModules = [...modules];
    newModules[moduleIndex].lessons[lessonIndex] = {
      ...newModules[moduleIndex].lessons[lessonIndex],
      [field]: value
    };
    setModules(newModules);
  };

  const handleVideoUploaded = (moduleIndex: number, lessonIndex: number, videoUrl: string) => {
    updateLesson(moduleIndex, lessonIndex, 'videoUrl', videoUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.description || !formData.category) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (courseType === 'paid' && !formData.price) {
      toast.error('Please enter a price for paid course');
      return;
    }

    // Validate modules have at least title
    const hasEmptyModules = modules.some(m => !m.title.trim());
    if (hasEmptyModules) {
      toast.error('Please add titles to all modules');
      return;
    }

    try {
      setLoading(true);

      // Upload thumbnail if provided
      let thumbnailUrl = '';
      if (thumbnail) {
        const uploadResponse = await uploadAPI.upload(thumbnail, 'courses');
        thumbnailUrl = uploadResponse.data.url || uploadResponse.data.publicUrl;
      }

      // Prepare modules data
      const formattedModules = modules
        .filter(m => m.title.trim() !== '')
        .map((module, moduleIndex) => ({
          title: module.title,
          description: module.description || '',
          order: moduleIndex + 1,
          lessons: module.lessons
            .filter(l => l.title.trim() !== '')
            .map((lesson, lessonIndex) => ({
              title: lesson.title,
              description: lesson.description || '',
              videoUrl: lesson.videoUrl || '',
              duration: parseInt(lesson.duration) || 0,
              order: lessonIndex + 1
            }))
        }));

      // Prepare course data
      const courseData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        level: formData.level,
        duration: parseInt(formData.duration) || 0,
        type: courseType,
        price: courseType === 'paid' ? parseFloat(formData.price) : 0,
        thumbnail: thumbnailUrl,
        modules: formattedModules,
        // Backend will set approvalStatus='pending' and isPublished=false automatically
      };

      await courseAPI.create(courseData);
      toast.success('Course submitted for approval! Admin will review your course.');
      navigateTo('courses');
    } catch (error: any) {
      console.error('Failed to create course:', error);
      console.error('Error details:', error.response?.data);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to create course';
      toast.error(errorMsg);
      alert(`Error creating course: ${errorMsg}`); // Show alert for debugging
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <Button 
          variant="ghost" 
          className="gap-2"
          onClick={() => navigateTo('courses')}
        >
          <ChevronLeft className="h-4 w-4" />
          Back to My Courses
        </Button>

        <div>
          <h1 className="mb-2 text-3xl">Create New Course</h1>
          <p className="text-gray-600">Fill in the details to create your course</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-base font-semibold">Course Title *</Label>
                <Input 
                  id="title" 
                  placeholder="e.g., Complete Web Development Bootcamp"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="text-base border-2 focus:border-primary"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-base font-semibold">Course Description *</Label>
                <Textarea 
                  id="description" 
                  placeholder="Describe what students will learn in this course..."
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  className="text-base border-2 focus:border-primary"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="category" className="text-base font-semibold">Category *</Label>
                  <Select 
                    value={formData.category}
                    onValueChange={(value: string) => setFormData({ ...formData, category: value })}
                    required
                  >
                    <SelectTrigger id="category" className="border-2 text-base">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="web">Web Development</SelectItem>
                      <SelectItem value="data">Data Science</SelectItem>
                      <SelectItem value="design">Design</SelectItem>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="mobile">Mobile Development</SelectItem>
                      <SelectItem value="programming">Programming</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="level" className="text-base font-semibold">Level *</Label>
                  <Select 
                    value={formData.level}
                    onValueChange={(value: string) => setFormData({ ...formData, level: value })}
                    required
                  >
                    <SelectTrigger id="level" className="border-2 text-base">
                      <SelectValue placeholder="Select level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">Beginner</SelectItem>
                      <SelectItem value="intermediate">Intermediate</SelectItem>
                      <SelectItem value="advanced">Advanced</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration" className="text-base font-semibold">Duration (hours)</Label>
                  <Input 
                    id="duration" 
                    type="number"
                    placeholder="e.g., 40"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="text-base border-2 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-base font-semibold">Course Thumbnail</Label>
                {thumbnailPreview ? (
                  <div className="relative inline-block">
                    <img 
                      src={thumbnailPreview} 
                      alt="Thumbnail preview" 
                      className="h-48 w-80 rounded-lg object-cover border-2 border-primary shadow-md"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute -right-3 -top-3 h-8 w-8 rounded-full shadow-lg"
                      onClick={() => {
                        setThumbnail(null);
                        setThumbnailPreview('');
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-400 rounded-lg p-8 bg-gray-50 hover:border-primary hover:bg-primary/5 transition-all">
                    <label className="cursor-pointer block">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleThumbnailChange}
                      />
                      <div className="text-center">
                        <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                          <Upload className="h-8 w-8 text-primary" />
                        </div>
                        <p className="text-lg font-semibold mb-2 text-gray-700">Upload Course Thumbnail</p>
                        <p className="text-sm text-gray-600 mb-1">Click to browse or drag and drop</p>
                        <div className="mt-4 space-y-1 text-sm text-gray-500">
                          <p className="font-medium">📐 Recommended size: 1280x720 pixels</p>
                          <p className="font-medium">📦 Max file size: 2MB</p>
                          <p className="font-medium">📄 Formats: JPG, PNG</p>
                        </div>
                      </div>
                    </label>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card>
            <CardHeader>
              <CardTitle>Pricing</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <RadioGroup value={courseType} onValueChange={(v: any) => setCourseType(v)}>
                <div className="flex items-center space-x-3 rounded-lg border-2 p-4 hover:border-primary cursor-pointer">
                  <RadioGroupItem value="free" id="free" />
                  <Label htmlFor="free" className="flex-1 cursor-pointer">
                    <p className="font-semibold text-base">Free Course</p>
                    <p className="text-sm text-gray-500">Available to all students at no cost</p>
                  </Label>
                </div>
                <div className="flex items-center space-x-3 rounded-lg border-2 p-4 hover:border-primary cursor-pointer">
                  <RadioGroupItem value="paid" id="paid" />
                  <Label htmlFor="paid" className="flex-1 cursor-pointer">
                    <p className="font-semibold text-base">Paid Course</p>
                    <p className="text-sm text-gray-500">Set a price for your course</p>
                  </Label>
                </div>
              </RadioGroup>

              {courseType === 'paid' && (
                <div className="space-y-2 bg-primary/5 p-4 rounded-lg border-2">
                  <Label htmlFor="price" className="text-base font-semibold">Course Price (₹) *</Label>
                  <Input 
                    id="price" 
                    type="number" 
                    placeholder="2999"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    required
                    className="text-base border-2 focus:border-primary"
                  />
                  <p className="text-sm text-muted-foreground">Recommended: ₹999 - ₹9999</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Course Content with Modules */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Course Content (Coursera-Style Modules)</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Organize your course into modules, each containing multiple lessons
                  </p>
                </div>
                <Button 
                  type="button"
                  variant="outline" 
                  className="gap-2"
                  onClick={addModule}
                >
                  <Plus className="h-4 w-4" />
                  Add Module
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-semibold text-blue-900 mb-1">Your course will be submitted for admin approval</p>
                  <p className="text-blue-700">After submission, an admin will review your course before it goes live.</p>
                </div>
              </div>

              <Accordion type="multiple" className="w-full space-y-4">
                {modules.map((module, moduleIndex) => (
                  <AccordionItem 
                    key={moduleIndex} 
                    value={`module-${moduleIndex}`}
                    className="border-2 rounded-lg px-4 bg-gradient-to-r from-primary/5 to-transparent"
                  >
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3 flex-1 text-left">
                        <GripVertical className="h-5 w-5 text-muted-foreground" />
                        <div className="flex-1">
                          <div className="font-semibold text-lg">
                            {module.title || `Module ${moduleIndex + 1}`}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {module.lessons.length} lesson{module.lessons.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                        {modules.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation();
                              removeModule(moduleIndex);
                            }}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-4 space-y-4">
                      {/* Module Details */}
                      <div className="space-y-4 bg-white rounded-lg p-4 border">
                        <div className="space-y-2">
                          <Label className="text-base font-semibold">Module Title *</Label>
                          <Input
                            placeholder="e.g., Introduction to JavaScript"
                            value={module.title}
                            onChange={(e) => updateModule(moduleIndex, 'title', e.target.value)}
                            required
                            className="text-base border-2 focus:border-primary"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-base font-semibold">Module Description</Label>
                          <Textarea
                            placeholder="Brief overview of what this module covers..."
                            value={module.description}
                            onChange={(e) => updateModule(moduleIndex, 'description', e.target.value)}
                            rows={2}
                            className="text-base border-2 focus:border-primary"
                          />
                        </div>
                      </div>

                      {/* Lessons */}
                      <div className="space-y-3">
                        <Label className="text-base font-semibold">Lessons in this Module</Label>
                        {module.lessons.map((lesson, lessonIndex) => (
                          <div key={lessonIndex} className="space-y-3 rounded-lg border-2 p-4 bg-muted/30">
                            <div className="flex items-center justify-between mb-2">
                              <Label className="text-base font-semibold">
                                Lesson {lessonIndex + 1}
                              </Label>
                              {module.lessons.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeLesson(moduleIndex, lessonIndex)}
                                  className="text-red-600 hover:text-red-700"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                            
                            <div className="space-y-2">
                              <Label className="text-sm font-medium">Lesson Title *</Label>
                              <Input
                                placeholder="e.g., Variables and Data Types"
                                value={lesson.title}
                                onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'title', e.target.value)}
                                className="border-2 focus:border-primary"
                              />
                            </div>
                            
                            <div className="space-y-2">
                              <Label className="text-sm font-medium">Lesson Description</Label>
                              <Textarea
                                placeholder="What will students learn in this lesson?"
                                value={lesson.description}
                                onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'description', e.target.value)}
                                rows={2}
                                className="border-2 focus:border-primary"
                              />
                            </div>

                            <div className="grid gap-3 md:grid-cols-2">
                              <div className="space-y-2">
                                <Label className="text-sm font-medium">Duration (minutes)</Label>
                                <Input
                                  type="number"
                                  placeholder="e.g., 30"
                                  value={lesson.duration}
                                  onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'duration', e.target.value)}
                                  className="border-2 focus:border-primary"
                                />
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label className="text-sm font-medium">Video Upload</Label>
                              <VideoUpload
                                onVideoUploaded={(url) => handleVideoUploaded(moduleIndex, lessonIndex, url)}
                                currentVideoUrl={lesson.videoUrl}
                                maxSizeMB={2048}
                                courseName={formData.title || 'untitled-course'}
                                moduleName={module.title || `module-${moduleIndex + 1}`}
                                lessonName={lesson.title || `lesson-${lessonIndex + 1}`}
                              />
                            </div>
                          </div>
                        ))}
                        
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full gap-2 border-2"
                          onClick={() => addLesson(moduleIndex)}
                        >
                          <Plus className="h-4 w-4" />
                          Add Lesson to Module
                        </Button>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex gap-3">
            <Button 
              type="button"
              variant="outline" 
              onClick={() => navigateTo('courses')}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create Course'}
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
