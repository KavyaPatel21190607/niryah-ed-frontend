import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useNavigation } from '../../context/NavigationContext';
import { courseAPI, enrollmentAPI, certificateAPI } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Progress } from '../../components/ui/progress';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../components/ui/accordion';
import { 
  Play, 
  CheckCircle, 
  Clock, 
  FileText, 
  Award,
  Star,
  Users,
  ChevronLeft,
  Lock,
  Download
} from 'lucide-react';
import { ImageWithFallback } from '../../components/figma/ImageWithFallback';
import { toast } from 'sonner';

export const CourseDetail = () => {
  const { pageData, navigateTo, setPageData } = useNavigation();
  const [selectedLesson, setSelectedLesson] = useState<any>(null);
  const [course, setCourse] = useState<any>(null);
  const [enrollment, setEnrollment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const initialCourse = pageData?.course;
  const enrollmentId = pageData?.enrollmentId;

  useEffect(() => {
    if (initialCourse) {
      fetchCourseDetails();
    }
  }, [initialCourse]);

  const fetchCourseDetails = async () => {
    try {
      setLoading(true);
      
      // Fetch full course details
      const courseId = initialCourse._id || initialCourse.id;
      if (!courseId) {
        throw new Error('Course ID not found');
      }

      const courseData = await courseAPI.getById(courseId);
      setCourse(courseData);

      // Fetch enrollment if enrollmentId provided or try to get from enrollments
      if (enrollmentId) {
        const enrollmentData = await enrollmentAPI.getById(enrollmentId);
        setEnrollment(enrollmentData);
      } else {
        // Try to find enrollment in user's enrollments
        const enrollments = await enrollmentAPI.getMyEnrollments();
        const foundEnrollment = enrollments.find((e: any) => {
          const courseRef = e.course || e.courseId;
          const eCourseId = courseRef?._id || courseRef?.id || courseRef;
          return eCourseId === courseId || eCourseId === courseData._id || eCourseId === courseData.id;
        });
        if (foundEnrollment) {
          setEnrollment(foundEnrollment);
        }
      }

      // Auto-select first lesson if no lesson is selected and user has access
      if (!selectedLesson && courseData) {
        const lessons = [];
        
        // Get lessons from modules (new structure)
        if (courseData.modules && courseData.modules.length > 0) {
          courseData.modules.forEach((module: any) => {
            if (module.lessons && module.lessons.length > 0) {
              lessons.push(...module.lessons.map((lesson: any) => ({
                ...lesson,
                moduleName: module.title
              })));
            }
          });
        }
        
        // Get lessons from direct lessons array (old structure)
        if (courseData.lessons && courseData.lessons.length > 0) {
          lessons.push(...courseData.lessons);
        }
        
        if (lessons.length > 0) {
          const firstLesson = lessons.sort((a: any, b: any) => a.order - b.order)[0];
          setSelectedLesson(firstLesson);
        }
      }
    } catch (error: any) {
      console.error('Failed to fetch course details:', error);
      toast.error('Failed to load course details');
    } finally {
      setLoading(false);
    }
  };

  const handleLessonComplete = async (lessonId: string) => {
    if (!enrollment) return;

    try {
      await enrollmentAPI.updateProgress(enrollment._id, {
        lessonId,
        completed: true
      });
      
      // Refresh enrollment data
      const updatedEnrollment = await enrollmentAPI.getById(enrollment._id);
      setEnrollment(updatedEnrollment);
      
      // Check if course is now 100% complete
      if (updatedEnrollment.progress === 100 && enrollment.progress < 100) {
        // Course just completed! Generate certificate
        toast.success('Congratulations! Course completed! Generating certificate...');
        
        try {
          await certificateAPI.generate(enrollment._id);
          toast.success('Certificate generated successfully! You can now download it.');
        } catch (certError: any) {
          console.error('Failed to generate certificate:', certError);
          toast.error('Course completed but failed to generate certificate. You can try again later.');
        }
      } else {
        toast.success('Progress updated!');
      }
    } catch (error: any) {
      console.error('Failed to update progress:', error);
      toast.error('Failed to update progress');
    }
  };

  const handleDownloadCertificate = async () => {
    if (!enrollment) return;

    try {
      toast.loading('Downloading certificate...');
      await certificateAPI.download(enrollment._id);
      toast.success('Certificate downloaded successfully!');
    } catch (error: any) {
      console.error('Failed to download certificate:', error);
      toast.error('Failed to download certificate');
    }
  };

  const handlePurchaseCourse = () => {
    setPageData({ course });
    navigateTo('payment');
  };

  // Function to fix common video URL issues
  const fixVideoUrl = (url: string): string[] => {
    if (!url) return [];
    
    // Create variations of the URL to try
    const variations = [];
    
    // Original URL
    variations.push(url);
    
    // Fix trailing dash issue
    variations.push(url.replace('python-programing-/', 'python-programing/'));
    
    // Fix typo in "intoduction" -> "introduction"
    variations.push(url.replace('/intoduction/', '/introduction/'));
    
    // Combined fixes
    variations.push(url.replace('python-programing-/', 'python-programing/').replace('/intoduction/', '/introduction/'));
    
    // URL encode spaces and special characters
    variations.push(encodeURI(url));
    
    // Remove duplicates
    return [...new Set(variations)];
  };

  // Get all lessons from both old and new structure
  const getAllLessons = () => {
    const lessons = [];
    
    // Old structure: direct lessons array
    if (course?.lessons && course.lessons.length > 0) {
      lessons.push(...course.lessons);
    }
    
    // New structure: lessons within modules
    if (course?.modules && course.modules.length > 0) {
      course.modules.forEach((module: any) => {
        if (module.lessons && module.lessons.length > 0) {
          lessons.push(...module.lessons.map((lesson: any) => ({
            ...lesson,
            moduleName: module.title
          })));
        }
      });
    }
    
    return lessons.sort((a: any, b: any) => a.order - b.order);
  };

  const courseLessons = getAllLessons();
  const completedLessons = enrollment?.completedLessons?.length || 0;
  const totalTimeSpent = enrollment?.watchTime ? Math.floor(enrollment.watchTime / 60) : 0;

  // Check if user has access to this course
  const hasAccess = !!enrollment;
  const isPaid = course?.type === 'paid';
  const isApproved = course?.approvalStatus === 'approved';

  if (!initialCourse) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p>Course not found</p>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading course details...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!course) {
    return (
      <DashboardLayout>
        <div className="flex h-96 items-center justify-center">
          <p>Failed to load course</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Back Button */}
        <Button 
          variant="ghost" 
          className="gap-2"
          onClick={() => navigateTo('courses')}
        >
          <ChevronLeft className="h-4 w-4" />
          Back to My Courses
        </Button>

        {/* Course Header */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <div className="relative aspect-video w-full overflow-hidden rounded-t-lg">
                {selectedLesson ? (
                  selectedLesson.videoUrl ? (
                    <div className="relative w-full h-full bg-black">
                      <video 
                        key={selectedLesson._id}
                        className="h-full w-full"
                        controls
                        preload="metadata"
                        crossOrigin="anonymous"
                        playsInline
                        onEnded={() => handleLessonComplete(selectedLesson._id)}
                        onError={(e) => {
                          console.error('Video error event:', e);
                          const videoElement = e.target as HTMLVideoElement;
                          console.error('Video error code:', videoElement.error?.code);
                          console.error('Video error message:', videoElement.error?.message);
                          
                          // Log all URL variations for debugging
                          const urlVariations = fixVideoUrl(selectedLesson.videoUrl);
                          console.log('🔧 URL variations to try:', urlVariations);
                          
                          toast.error(`Video failed to load. Error: ${videoElement.error?.message || 'Unknown error'}`);
                        }}
                        onLoadStart={() => {
                          console.log('🎬 Video loading started:', selectedLesson.videoUrl);
                        }}
                        onCanPlay={() => {
                          console.log('✅ Video can play successfully');
                        }}
                        onLoadedData={() => {
                          console.log('✅ Video data loaded successfully');
                        }}
                        onLoadedMetadata={() => {
                          console.log('✅ Video metadata loaded successfully');
                        }}
                      >
                        {/* Try multiple URL variations */}
                        {fixVideoUrl(selectedLesson.videoUrl).map((url, index) => (
                          <source 
                            key={index}
                            src={url} 
                            type="video/mp4"
                            onError={(e) => {
                              console.error(`❌ Source ${index + 1} failed:`, url);
                            }}
                          />
                        ))}
                        <div className="absolute inset-0 flex items-center justify-center text-white text-center p-8">
                          <div>
                            <p className="mb-4">Video failed to load from any source.</p>
                            <div className="space-y-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  const urlVariations = fixVideoUrl(selectedLesson.videoUrl);
                                  console.log('🔍 Opening first URL variation:', urlVariations[0]);
                                  window.open(urlVariations[0], '_blank');
                                }}
                                className="text-white border-white hover:bg-white hover:text-black"
                              >
                                Try opening video directly
                              </Button>
                              <div className="text-xs text-gray-300 space-y-1">
                                <p>Attempted URLs:</p>
                                {fixVideoUrl(selectedLesson.videoUrl).map((url, index) => (
                                  <p key={index} className="break-all">
                                    {index + 1}. {url}
                                  </p>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </video>
                    </div>
                  ) : (
                    <div className="flex h-full items-center justify-center bg-black">
                      <div className="text-center text-white">
                        <FileText className="mx-auto mb-4 h-16 w-16" />
                        <p className="mb-2">{selectedLesson.title}</p>
                        <p className="text-sm text-gray-300">No video available for this lesson</p>
                        <p className="text-xs text-gray-400 mt-2">Duration: {selectedLesson.duration} min</p>
                      </div>
                    </div>
                  )
                ) : (
                  <ImageWithFallback
                    src={course.thumbnail}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <CardContent className="p-6">
                {selectedLesson && (
                  <div className="mb-4 border-b pb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-medium">{selectedLesson.title}</h3>
                      <div className="flex gap-2">
                        {selectedLesson.videoUrl && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(selectedLesson.videoUrl, '_blank')}
                          >
                            Open Video URL
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleLessonComplete(selectedLesson._id)}
                          disabled={!enrollment}
                        >
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Mark Complete
                        </Button>
                      </div>
                    </div>
                    {selectedLesson.description && (
                      <p className="text-gray-600 text-sm mb-2">{selectedLesson.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span>Duration: {selectedLesson.duration} min</span>
                      {selectedLesson.moduleName && (
                        <span>Module: {selectedLesson.moduleName}</span>
                      )}
                    </div>
                    {selectedLesson.videoUrl && (
                      <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                        <strong>Video URL:</strong> 
                        <span className="ml-1 break-all">{selectedLesson.videoUrl}</span>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex-1">
                    <div className="mb-2 flex items-center gap-2">
                      <Badge>{course.category}</Badge>
                      <Badge variant="outline">{course.type}</Badge>
                    </div>
                    <h1 className="mb-2 text-2xl">{course.title}</h1>
                    <p className="text-gray-600">{course.description}</p>
                  </div>
                </div>

                <div className="mb-4 flex items-center gap-6 border-t pt-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    {course.enrollmentCount || 0} students
                  </div>
                  <div className="flex items-center gap-2">
                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    {course.averageRating || 0} rating
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {courseLessons.length} lessons
                  </div>
                </div>

                {enrollment && (
                  <div>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-gray-600">Your Progress</span>
                      <span>{enrollment.progress}% Complete</span>
                    </div>
                    <Progress value={enrollment.progress} className="h-2" />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Course Content</span>
                  {!hasAccess && isPaid && isApproved && (
                    <Button 
                      onClick={handlePurchaseCourse}
                      className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                    >
                      Buy Course - ₹{course.price?.toLocaleString()}
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!hasAccess && isPaid && isApproved && (
                  <div className="mb-6 rounded-lg bg-blue-50 border border-blue-200 p-4">
                    <div className="flex items-center gap-3">
                      <Lock className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-semibold text-blue-900">Course Preview</p>
                        <p className="text-sm text-blue-700">
                          Purchase this course to access all {courseLessons.length} lessons and get lifetime access
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {course?.modules && course.modules.length > 0 ? (
                  <Accordion type="single" collapsible className="w-full">
                    {course.modules.map((module: any, moduleIndex: number) => (
                      <AccordionItem key={module._id || moduleIndex} value={`module-${moduleIndex}`}>
                        <AccordionTrigger>
                          <div className="flex items-center gap-3">
                            <span>{module.title}</span>
                            <Badge variant="secondary" className="text-xs">
                              {module.lessons?.length || 0} lessons
                            </Badge>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          {module.description && (
                            <p className="text-sm text-gray-600 mb-3">{module.description}</p>
                          )}
                          <div className="space-y-2">
                            {module.lessons?.map((lesson: any, lessonIndex: number) => {
                              const isCompleted = enrollment?.completedLessons?.includes(lesson._id);
                              const isLocked = !hasAccess;
                              
                              return (
                                <button
                                  key={lesson._id || lessonIndex}
                                  onClick={() => !isLocked && setSelectedLesson(lesson)}
                                  disabled={isLocked}
                                  className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors ${
                                    isLocked 
                                      ? 'cursor-not-allowed opacity-50 hover:bg-gray-50' 
                                      : 'hover:bg-gray-50'
                                  }`}
                                >
                                  {isLocked ? (
                                    <Lock className="h-5 w-5 text-gray-400" />
                                  ) : isCompleted ? (
                                    <CheckCircle className="h-5 w-5 text-green-600" />
                                  ) : (
                                    <Play className="h-5 w-5 text-gray-400" />
                                  )}
                                  <div className="flex-1">
                                    <p className="text-sm font-medium">{lesson.title}</p>
                                    {lesson.description && (
                                      <p className="text-xs text-gray-500">{lesson.description}</p>
                                    )}
                                  </div>
                                  <span className="text-xs text-gray-500">
                                    {lesson.duration ? `${lesson.duration} min` : 'N/A'}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                ) : courseLessons.length > 0 ? (
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="chapter-1">
                      <AccordionTrigger>
                        <div className="flex items-center gap-3">
                          <span>Course Lessons</span>
                          <Badge variant="secondary" className="text-xs">
                            {courseLessons.length} lessons
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-2">
                          {courseLessons.map((lesson: any, index: number) => {
                            const isCompleted = enrollment?.completedLessons?.includes(lesson._id);
                            const isLocked = !hasAccess;
                            
                            return (
                              <button
                                key={lesson._id || index}
                                onClick={() => !isLocked && setSelectedLesson(lesson)}
                                disabled={isLocked}
                                className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors ${
                                  isLocked 
                                    ? 'cursor-not-allowed opacity-50' 
                                    : 'hover:bg-gray-50'
                                }`}
                              >
                                {isLocked ? (
                                  <Lock className="h-5 w-5 text-gray-400" />
                                ) : isCompleted ? (
                                  <CheckCircle className="h-5 w-5 text-green-600" />
                                ) : (
                                  <Play className="h-5 w-5 text-gray-400" />
                                )}
                                <div className="flex-1">
                                  <p className="text-sm">{lesson.title}</p>
                                  {lesson.description && (
                                    <p className="text-xs text-gray-500">{lesson.description}</p>
                                  )}
                                </div>
                                <span className="text-xs text-gray-500">{lesson.duration || 'N/A'}</span>
                              </button>
                            );
                          })}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 mb-2">No lessons available yet</p>
                    <p className="text-sm text-gray-400">The instructor is still preparing course content</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Course Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Lessons Completed</span>
                  <span>{completedLessons} / {courseLessons.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Time Spent</span>
                  <span>
                    {hasAccess ? (
                      totalTimeSpent > 0 ? (
                        totalTimeSpent >= 60 ? 
                          `${Math.floor(totalTimeSpent / 60)}h ${totalTimeSpent % 60}m` : 
                          `${totalTimeSpent}m`
                      ) : '0m'
                    ) : (
                      <span className="text-gray-400">--</span>
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Last Accessed</span>
                  <span className="text-sm">
                    {hasAccess && enrollment?.lastAccessed ? (
                      new Date(enrollment.lastAccessed).toLocaleDateString('en-IN')
                    ) : hasAccess ? (
                      'Never'
                    ) : (
                      <span className="text-gray-400">--</span>
                    )}
                  </span>
                </div>
                {!hasAccess && isPaid && (
                  <div className="pt-3 border-t">
                    <Button 
                      onClick={handlePurchaseCourse}
                      className="w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
                    >
                      Get Access - ₹{course.price?.toLocaleString()}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Instructor</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white">
                    {course.teacher?.name?.charAt(0) || course.teacherName?.charAt(0) || 'T'}
                  </div>
                  <div>
                    <p>{course.teacher?.name || course.teacherName || 'Instructor'}</p>
                    <p className="text-sm text-gray-600">Course Instructor</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {enrollment?.progress === 100 && (
              <Card className="border-green-200 bg-green-50">
                <CardContent className="p-6 text-center">
                  <Award className="mx-auto mb-3 h-12 w-12 text-green-600" />
                  <h4 className="mb-2">Course Completed!</h4>
                  <p className="mb-4 text-sm text-gray-600">
                    Congratulations on completing this course
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Button 
                      variant="outline"
                      onClick={() => navigateTo('certificates')}
                    >
                      View Certificates
                    </Button>
                    <Button 
                      onClick={handleDownloadCertificate}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Certificate
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
