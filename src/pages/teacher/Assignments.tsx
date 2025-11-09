import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { assignmentAPI, courseAPI } from '../../services/api';
import { useNavigation } from '../../context/NavigationContext';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Plus, Clock, CheckCircle, AlertCircle, X, FileText, ClipboardList } from 'lucide-react';
import { toast } from 'sonner';
import { PDFUpload } from '../../components/PDFUpload';

export const TeacherAssignments = () => {
  const { navigateTo } = useNavigation();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [assignmentType, setAssignmentType] = useState<'quiz' | 'upload'>('quiz');
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    courseId: '',
    dueDate: '',
    totalPoints: '100'
  });

  const [quizData, setQuizData] = useState({
    duration: '30',
    passingScore: '60'
  });
  
  const [questions, setQuestions] = useState<any[]>([
    { question: '', options: ['', '', '', ''], correctAnswer: 0, points: 10 }
  ]);

  const [uploadData, setUploadData] = useState({
    questionFileUrl: '',
    maxFileSize: '10',
    allowedFileTypes: ['pdf']
  });

  useEffect(() => {
    fetchAssignments();
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      const coursesData = await courseAPI.getTeacherCourses();
      setCourses(Array.isArray(coursesData) ? coursesData : []);
    } catch (error) {
      console.error('Failed to fetch courses:', error);
    }
  };

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const assignmentsData = await assignmentAPI.getMyAssignments();
      setAssignments(Array.isArray(assignmentsData) ? assignmentsData : []);
    } catch (error: any) {
      console.error('Failed to fetch assignments:', error);
      toast.error('Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ title: '', description: '', courseId: '', dueDate: '', totalPoints: '100' });
    setQuizData({ duration: '30', passingScore: '60' });
    setQuestions([{ question: '', options: ['', '', '', ''], correctAnswer: 0, points: 10 }]);
    setUploadData({ questionFileUrl: '', maxFileSize: '10', allowedFileTypes: ['pdf'] });
    setAssignmentType('quiz');
  };

  const addQuestion = () => {
    setQuestions([...questions, { question: '', options: ['', '', '', ''], correctAnswer: 0, points: 10 }]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((_, i) => i !== index));
    }
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const newQuestions = [...questions];
    newQuestions[index] = { ...newQuestions[index], [field]: value };
    setQuestions(newQuestions);
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    const newQuestions = [...questions];
    newQuestions[questionIndex].options[optionIndex] = value;
    setQuestions(newQuestions);
  };

  const handlePDFUpload = (url: string, filename: string) => {
    setUploadData({ ...uploadData, questionFileUrl: url });
    toast.success('Question PDF uploaded successfully!');
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.courseId || !formData.dueDate) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (assignmentType === 'quiz') {
      if (questions.some(q => !q.question.trim() || q.options.some((opt: string) => !opt.trim()))) {
        toast.error('Please fill in all questions and options');
        return;
      }
    } else {
      if (!uploadData.questionFileUrl) {
        toast.error('Please upload the question PDF');
        return;
      }
    }

    try {
      setSaving(true);
      
      let assignmentData: any = {
        type: assignmentType,
        title: formData.title,
        description: formData.description,
        courseId: formData.courseId,
        dueDate: formData.dueDate,
        isPublished: true
      };

      if (assignmentType === 'quiz') {
        assignmentData = {
          ...assignmentData,
          duration: parseInt(quizData.duration) || 30,
          passingScore: parseInt(quizData.passingScore) || 60,
          questions: questions.map(q => ({
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            points: q.points || 10
          }))
        };
      } else {
        assignmentData = {
          ...assignmentData,
          questionFileUrl: uploadData.questionFileUrl,
          maxFileSize: parseInt(uploadData.maxFileSize) || 10,
          allowedFileTypes: uploadData.allowedFileTypes,
          totalPoints: parseInt(formData.totalPoints) || 100
        };
      }

      await assignmentAPI.create(assignmentData);
      toast.success(`${assignmentType === 'quiz' ? 'Quiz' : 'Hand-written assignment'} created!`);
      setDialogOpen(false);
      resetForm();
      fetchAssignments();
    } catch (error: any) {
      console.error('Failed to create assignment:', error);
      toast.error(error.response?.data?.message || 'Failed to create assignment');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <div className="text-center">
            <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent mx-auto"></div>
            <p className="text-gray-600">Loading...</p>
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
            <h1 className="mb-2 text-3xl font-bold">Assignments</h1>
            <p className="text-gray-600">Create quiz or hand-written assignments</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" />Add New Assignment</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] h-[90vh] flex flex-col p-0 gap-0">
              <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0 bg-white z-10">
                <DialogTitle>Create New Assignment</DialogTitle>
                <DialogDescription>Choose quiz or hand-written assignment</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateAssignment} className="flex flex-col flex-1 overflow-hidden">
                <div className="space-y-6 px-6 py-4 overflow-y-auto overscroll-contain" style={{ maxHeight: 'calc(90vh - 180px)' }}>
                  <div className="space-y-3">
                    <Label className="text-base font-semibold">Assignment Type *</Label>
                    <RadioGroup value={assignmentType} onValueChange={(value: 'quiz' | 'upload') => setAssignmentType(value)} className="grid grid-cols-2 gap-4">
                      <div>
                        <RadioGroupItem value="quiz" id="quiz" className="peer sr-only" />
                        <Label htmlFor="quiz" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                          <ClipboardList className="mb-3 h-6 w-6" />
                          <div className="text-center"><div className="font-semibold">Quiz</div><div className="text-xs text-muted-foreground mt-1">MCQ based</div></div>
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem value="upload" id="upload" className="peer sr-only" />
                        <Label htmlFor="upload" className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary cursor-pointer">
                          <FileText className="mb-3 h-6 w-6" />
                          <div className="text-center"><div className="font-semibold">Hand-written</div><div className="text-xs text-muted-foreground mt-1">Upload PDF</div></div>
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                  {/* Title */}
                  <div className="space-y-2">
                    <Label htmlFor="title">Title *</Label>
                    <Input 
                      id="title" 
                      placeholder={assignmentType === 'quiz' ? 'e.g., JavaScript Fundamentals Quiz' : 'e.g., Math Problem Set 1'} 
                      value={formData.title} 
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })} 
                      required 
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea 
                      id="description" 
                      placeholder="What topics does this cover?" 
                      value={formData.description} 
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })} 
                      rows={3} 
                    />
                  </div>

                  {/* Course */}
                  <div className="space-y-2">
                    <Label htmlFor="course">Course *</Label>
                    <Select 
                      value={formData.courseId} 
                      onValueChange={(value: string) => setFormData({ ...formData, courseId: value })} 
                      required
                    >
                      <SelectTrigger id="course">
                        <SelectValue placeholder="Select course" />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.map(c => (
                          <SelectItem key={c._id || c.id} value={c._id || c.id}>
                            {c.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Due Date and Points */}
                  <div className="grid gap-4 grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="dueDate">Due Date *</Label>
                      <Input 
                        id="dueDate" 
                        type="datetime-local" 
                        value={formData.dueDate} 
                        onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} 
                        required 
                      />
                    </div>
                    {assignmentType === 'upload' && (
                      <div className="space-y-2">
                        <Label htmlFor="totalPoints">Total Points</Label>
                        <Input 
                          id="totalPoints" 
                          type="number" 
                          placeholder="100" 
                          value={formData.totalPoints} 
                          onChange={(e) => setFormData({ ...formData, totalPoints: e.target.value })} 
                        />
                      </div>
                    )}
                  </div>
                  {/* Quiz Settings */}
                  {assignmentType === 'quiz' && (
                    <>
                      <div className="grid gap-4 grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="duration">Duration (minutes)</Label>
                          <Input 
                            id="duration" 
                            type="number" 
                            placeholder="30" 
                            value={quizData.duration} 
                            onChange={(e) => setQuizData({ ...quizData, duration: e.target.value })} 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="passingScore">Passing Score (%)</Label>
                          <Input 
                            id="passingScore" 
                            type="number" 
                            placeholder="60" 
                            value={quizData.passingScore} 
                            onChange={(e) => setQuizData({ ...quizData, passingScore: e.target.value })} 
                          />
                        </div>
                      </div>

                      {/* Questions */}
                      <div className="space-y-3">
                        <Label className="text-base font-semibold">Questions</Label>
                        {questions.map((q, qIdx) => (
                          <Card key={qIdx} className="border-2">
                            <CardContent className="p-4 space-y-3">
                              <div className="flex items-center justify-between">
                                <Label className="font-semibold">Question {qIdx + 1}</Label>
                                <div className="flex items-center gap-2">
                                  <Input 
                                    type="number" 
                                    placeholder="Points" 
                                    className="w-24" 
                                    value={q.points} 
                                    onChange={(e) => updateQuestion(qIdx, 'points', parseInt(e.target.value) || 10)} 
                                  />
                                  {questions.length > 1 && (
                                    <Button 
                                      type="button" 
                                      variant="ghost" 
                                      size="sm" 
                                      onClick={() => removeQuestion(qIdx)}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  )}
                                </div>
                              </div>
                              <Input 
                                placeholder="Enter your question" 
                                value={q.question} 
                                onChange={(e) => updateQuestion(qIdx, 'question', e.target.value)} 
                              />
                              <div className="space-y-2">
                                <Label className="text-sm font-medium">Options (Click radio button to mark correct answer)</Label>
                                {q.options.map((opt: string, optIdx: number) => (
                                  <div 
                                    key={optIdx} 
                                    className={`flex gap-2 items-center p-2 rounded-lg border-2 transition-all ${
                                      q.correctAnswer === optIdx 
                                        ? 'border-green-500 bg-green-50' 
                                        : 'border-gray-200 hover:border-gray-300'
                                    }`}
                                  >
                                    <input 
                                      type="radio" 
                                      name={`correct-${qIdx}`} 
                                      checked={q.correctAnswer === optIdx} 
                                      onChange={() => updateQuestion(qIdx, 'correctAnswer', optIdx)} 
                                      className="cursor-pointer w-5 h-5 text-green-600" 
                                    />
                                    <Input 
                                      placeholder={`Option ${optIdx + 1}`} 
                                      value={opt} 
                                      onChange={(e) => updateOption(qIdx, optIdx, e.target.value)} 
                                      className={`flex-1 ${q.correctAnswer === optIdx ? 'font-semibold' : ''}`}
                                    />
                                    {q.correctAnswer === optIdx && (
                                      <span className="text-xs font-bold text-green-600 whitespace-nowrap">
                                        ✓ CORRECT
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                        <Button 
                          type="button" 
                          variant="outline" 
                          className="w-full gap-2" 
                          onClick={addQuestion}
                        >
                          <Plus className="h-4 w-4" />
                          Add Question
                        </Button>
                      </div>
                    </>
                  )}
                  {/* Upload Assignment Settings */}
                  {assignmentType === 'upload' && (
                    <div className="space-y-4">
                      <div>
                        <Label className="text-base font-semibold">Question PDF *</Label>
                        <p className="text-sm text-gray-600 mt-1 mb-3">
                          Upload the assignment questions that students need to solve
                        </p>
                        <PDFUpload 
                          assignmentId="temp" 
                          type="question" 
                          onUploadComplete={handlePDFUpload} 
                          maxSizeMB={parseInt(uploadData.maxFileSize) || 10} 
                          existingFileUrl={uploadData.questionFileUrl} 
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="maxFileSize">Maximum Student Upload Size (MB)</Label>
                        <Input 
                          id="maxFileSize" 
                          type="number" 
                          placeholder="10" 
                          value={uploadData.maxFileSize} 
                          onChange={(e) => setUploadData({ ...uploadData, maxFileSize: e.target.value })} 
                        />
                        <p className="text-xs text-gray-500">Maximum file size students can upload</p>
                      </div>
                    </div>
                  )}
                </div>
                <DialogFooter className="px-6 py-4 border-t shrink-0 bg-white z-10">
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>{saving ? 'Creating...' : `Create ${assignmentType === 'quiz' ? 'Quiz' : 'Assignment'}`}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
        <Tabs defaultValue="all" className="w-full">
          <TabsList>
            <TabsTrigger value="all">All ({assignments.length})</TabsTrigger>
            <TabsTrigger value="quiz">Quiz ({assignments.filter(a => a.type === 'quiz').length})</TabsTrigger>
            <TabsTrigger value="upload">Written ({assignments.filter(a => a.type === 'upload').length})</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
          </TabsList>
          <TabsContent value="all" className="mt-6 space-y-4">
            {assignments.length === 0 ? (
              <Card><CardContent className="p-12 text-center"><FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" /><h3 className="text-lg font-semibold mb-2">No assignments</h3><p className="text-gray-600 mb-4">Create your first assignment</p><Button onClick={() => setDialogOpen(true)}><Plus className="h-4 w-4 mr-2" />Add Assignment</Button></CardContent></Card>
            ) : (
              assignments.map(a => {
                const due = new Date(a.dueDate);
                const now = new Date();
                const days = Math.ceil((due.getTime() - now.getTime()) / 86400000);
                const over = due < now;
                return (
                  <Card key={a._id}>
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="mb-2 flex items-center gap-2">
                            <h3 className="text-lg font-semibold">{a.title}</h3>
                            <Badge variant={a.type === 'quiz' ? 'default' : 'secondary'}>{a.type === 'quiz' ? 'Quiz' : 'Written'}</Badge>
                            <Badge variant={over ? 'destructive' : 'outline'}>{over ? 'Closed' : 'Active'}</Badge>
                          </div>
                          {a.description && <p className="mb-3 text-sm text-gray-600">{a.description}</p>}
                          <div className="flex items-center gap-6 text-sm text-gray-600">
                            <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4" />0/{a.totalStudents || 0}</div>
                            <div className="flex items-center gap-2"><Clock className="h-4 w-4" />{over ? 'Passed' : days === 0 ? 'Today' : `${days}d left`}</div>
                            {a.type === 'quiz' && <div>{a.questions?.length || 0} Qs</div>}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => {
                              localStorage.setItem('selectedAssignmentId', a._id);
                              navigateTo('assignment-submissions');
                            }}
                          >
                            Submissions
                          </Button>
                          {a.type === 'upload' && (
                            <Button 
                              size="sm" 
                              variant="secondary"
                              onClick={() => {
                                localStorage.setItem('selectedAssignmentId', a._id);
                                navigateTo('assignment-submissions');
                              }}
                            >
                              Grade
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>
          <TabsContent value="quiz" className="mt-6 space-y-4">{assignments.filter(a => a.type === 'quiz').length === 0 ? <p className="text-gray-600 text-center py-8">No quizzes</p> : assignments.filter(a => a.type === 'quiz').map(a => <Card key={a._id}><CardContent className="p-6"><h3 className="font-semibold">{a.title}</h3><p className="text-sm text-gray-600 mt-1">{a.questions?.length || 0} questions</p></CardContent></Card>)}</TabsContent>
          <TabsContent value="upload" className="mt-6 space-y-4">{assignments.filter(a => a.type === 'upload').length === 0 ? <p className="text-gray-600 text-center py-8">No written assignments</p> : assignments.filter(a => a.type === 'upload').map(a => <Card key={a._id}><CardContent className="p-6"><h3 className="font-semibold">{a.title}</h3><p className="text-sm text-gray-600 mt-1">Hand-written</p></CardContent></Card>)}</TabsContent>
          <TabsContent value="active" className="mt-6 space-y-4">{assignments.filter(a => new Date(a.dueDate) > new Date()).length === 0 ? <p className="text-gray-600 text-center py-8">No active</p> : assignments.filter(a => new Date(a.dueDate) > new Date()).map(a => <Card key={a._id}><CardContent className="p-6"><h3 className="font-semibold">{a.title}</h3><Badge className="mt-2">{a.type === 'quiz' ? 'Quiz' : 'Written'}</Badge></CardContent></Card>)}</TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};
