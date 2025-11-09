import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { assignmentAPI } from '../../services/api';
import { format } from 'date-fns';
import { toast } from 'sonner';
import axios from 'axios';
import {
  Clock,
  Calendar,
  FileText,
  CheckCircle,
  XCircle,
  Upload,
  Download,
  AlertCircle,
  Award,
  Timer,
  TrendingUp
} from 'lucide-react';

interface Question {
  _id: string;
  question: string;
  options: string[];
  correctAnswer?: number;
  points: number;
}

interface Assignment {
  _id: string;
  title: string;
  description: string;
  type: 'quiz' | 'upload';
  courseId: {
    _id: string;
    title: string;
  };
  teacherId: {
    _id: string;
    name: string;
  };
  questions: Question[];
  duration: number;
  passingScore: number;
  questionFileUrl?: string;
  maxFileSize: number;
  allowedFileTypes: string[];
  totalPoints: number;
  dueDate: string;
  isPublished: boolean;
  allowLateSubmission: boolean;
  instructions?: string;
  createdAt: string;
}

interface Answer {
  questionId: string;
  selectedAnswer: number;
  isCorrect?: boolean;
  points?: number;
}

interface Submission {
  _id: string;
  assignmentId: string;
  studentId: string;
  answers: Answer[];
  quizScore?: number;
  quizPercentage?: number;
  timeTaken?: number;
  submissionFileUrl?: string;
  submissionFileName?: string;
  score: number;
  percentage?: number;
  grade: string;
  status: 'submitted' | 'graded' | 'pending';
  feedback?: string;
  isLate: boolean;
  submittedAt: string;
  gradedAt?: string;
}

const StudentAssignments: React.FC = () => {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<{ [key: string]: Submission }>({});
  const [loading, setLoading] = useState(true);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [view, setView] = useState<'list' | 'quiz' | 'upload' | 'result'>('list');
  
  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<{ [key: string]: number }>({});
  const [quizStartTime, setQuizStartTime] = useState<number>(0);
  const [quizTimeLeft, setQuizTimeLeft] = useState<number>(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  
  // Upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAssignments();
  }, []);

  // Quiz timer
  useEffect(() => {
    if (view === 'quiz' && quizTimeLeft > 0) {
      const timer = setInterval(() => {
        setQuizTimeLeft((prev) => {
          if (prev <= 1) {
            handleQuizSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [view, quizTimeLeft]);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const response = await assignmentAPI.getStudentAssignments();
      
      // Handle the response - backend returns { success, count, assignments }
      const assignmentsList = response.assignments || [];
      setAssignments(assignmentsList);
      
      // Fetch submissions for each assignment
      const submissionsMap: { [key: string]: Submission } = {};
      for (const assignment of assignmentsList) {
        try {
          const subResponse = await assignmentAPI.getSubmission(assignment._id);
          if (subResponse.submission) {
            submissionsMap[assignment._id] = subResponse.submission;
          }
        } catch (error) {
          // No submission yet for this assignment
          console.log(`No submission for assignment ${assignment._id}`);
        }
      }
      setSubmissions(submissionsMap);
    } catch (error: any) {
      console.error('Error fetching assignments:', error);
      toast.error(error.response?.data?.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setQuizAnswers({});
    setQuizStartTime(Date.now());
    setQuizTimeLeft(assignment.duration * 60); // Convert to seconds
    setCurrentQuestionIndex(0);
    setView('quiz');
  };

  const handleQuizAnswer = (questionId: string, answerIndex: number) => {
    setQuizAnswers((prev) => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const handleQuizSubmit = async () => {
    if (!selectedAssignment) return;

    // Check if all questions are answered
    const unansweredCount = selectedAssignment.questions.filter(
      q => quizAnswers[q._id] === undefined
    ).length;

    if (unansweredCount > 0) {
      const confirmSubmit = window.confirm(
        `You have ${unansweredCount} unanswered question(s). Submit anyway?`
      );
      if (!confirmSubmit) return;
    }

    try {
      setSubmitting(true);
      toast.info('Submitting quiz...');
      
      const timeTaken = Math.floor((Date.now() - quizStartTime) / 60000); // Convert to minutes
      
      const answers = selectedAssignment.questions.map((q) => ({
        questionId: q._id,
        selectedAnswer: quizAnswers[q._id] ?? -1
      }));

      const response = await assignmentAPI.submitAssignment(selectedAssignment._id, {
        answers,
        timeTaken
      });

      // Instant update - get submission from correct response path
      const submission = response.submission || response.data?.submission || response;
      
      setSubmissions((prev) => ({
        ...prev,
        [selectedAssignment._id]: submission
      }));

      toast.success(`Quiz submitted! Score: ${submission.score}/${selectedAssignment.totalPoints} (${submission.percentage.toFixed(1)}%)`);
      
      // Immediately show results without any delay
      setView('result');
      
    } catch (error: any) {
      console.error('Error submitting quiz:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to submit quiz';
      
      // Check if already submitted error
      if (errorMessage.includes('already submitted') || errorMessage.includes('Already submitted')) {
        toast.warning('This quiz has already been submitted. Loading your results...');
        
        // Fetch the existing submission to show results
        try {
          const existingSubmission = submissions[selectedAssignment._id];
          if (existingSubmission) {
            // Already have it, just show results
            setView('result');
          } else {
            // Fetch from assignments list which includes submissions
            await fetchAssignments();
            setView('result');
          }
        } catch (fetchError) {
          console.error('Error fetching submission:', fetchError);
          toast.error('Unable to load quiz results');
          setView('list');
        }
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      if (!selectedAssignment) return;
      
      // Check file size
      if (file.size > selectedAssignment.maxFileSize) {
        alert(`File size exceeds maximum allowed size of ${selectedAssignment.maxFileSize / (1024 * 1024)}MB`);
        return;
      }
      
      // Check file type
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      if (fileExt && !selectedAssignment.allowedFileTypes.includes(fileExt)) {
        alert(`File type not allowed. Allowed types: ${selectedAssignment.allowedFileTypes.join(', ')}`);
        return;
      }
      
      setUploadFile(file);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedAssignment || !uploadFile) return;

    try {
      setSubmitting(true);
      
      // Step 1: Upload the file to get URL
      const uploadFormData = new FormData();
      uploadFormData.append('pdf', uploadFile);
      uploadFormData.append('assignmentId', selectedAssignment._id);
      uploadFormData.append('type', 'solution');

      const uploadResponse = await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/upload/assignment-pdf`,
        uploadFormData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('niryah_token')}`,
            'Content-Type': 'multipart/form-data'
          },
          onUploadProgress: (progressEvent: any) => {
            const progress = progressEvent.total
              ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
              : 0;
            setUploadProgress(progress);
          }
        }
      );

      // Step 2: Submit the assignment with the file URL
      const submitData = {
        submissionFileUrl: uploadResponse.data.url,
        submissionFileName: uploadFile.name
      };

      const response = await assignmentAPI.submitAssignment(selectedAssignment._id, submitData);

      setSubmissions((prev) => ({
        ...prev,
        [selectedAssignment._id]: response.submission
      }));

      toast.success('Assignment submitted successfully!');
      setView('list');
      setUploadFile(null);
      setUploadProgress(0);
    } catch (error: any) {
      console.error('Error uploading assignment:', error);
      toast.error(error.response?.data?.message || 'Failed to upload assignment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (assignment: Assignment, submission?: Submission) => {
    if (submission) {
      if (submission.status === 'graded') {
        return (
          <span className="px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
            Graded
          </span>
        );
      }
      return (
        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
          Submitted
        </span>
      );
    }
    
    const isOverdue = new Date() > new Date(assignment.dueDate);
    if (isOverdue && !assignment.allowLateSubmission) {
      return (
        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
          Overdue
        </span>
      );
    }
    
    return (
      <span className="px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
        Pending
      </span>
    );
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const renderAssignmentList = () => (
    <div className="space-y-4">
      {assignments.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No assignments</h3>
          <p className="mt-1 text-sm text-gray-500">
            Your teachers haven't posted any assignments yet.
          </p>
        </div>
      ) : (
        assignments.map((assignment) => {
          const submission = submissions[assignment._id];
          const isOverdue = new Date() > new Date(assignment.dueDate);
          const canAttempt = !submission && (!isOverdue || assignment.allowLateSubmission);

          return (
            <div
              key={assignment._id}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-xl font-bold text-gray-900">{assignment.title}</h3>
                    {getStatusBadge(assignment, submission)}
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      assignment.type === 'quiz'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {assignment.type.toUpperCase()}
                    </span>
                  </div>
                  
                  <p className="mt-2 text-sm text-gray-600">{assignment.description}</p>
                  
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div className="flex items-center text-sm text-gray-600">
                      <FileText className="h-4 w-4 mr-2" />
                      <span>{assignment.courseId.title}</span>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Calendar className="h-4 w-4 mr-2" />
                      <span>Due: {format(new Date(assignment.dueDate), 'MMM dd, yyyy HH:mm')}</span>
                    </div>
                    {assignment.type === 'quiz' && (
                      <>
                        <div className="flex items-center text-sm text-gray-600">
                          <Clock className="h-4 w-4 mr-2" />
                          <span>{assignment.duration} minutes</span>
                        </div>
                        <div className="flex items-center text-sm text-gray-600">
                          <Award className="h-4 w-4 mr-2" />
                          <span>{assignment.totalPoints} points</span>
                        </div>
                      </>
                    )}
                  </div>

                  {submission && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-700">Your Score</p>
                          <p className="text-2xl font-bold text-blue-600">
                            {submission.percentage?.toFixed(1)}%
                            {submission.grade && <span className="ml-2 text-lg">({submission.grade})</span>}
                          </p>
                        </div>
                        {submission.status === 'graded' && (
                          <div className="text-right">
                            <p className="text-sm text-gray-600">Graded on</p>
                            <p className="text-sm font-medium">
                              {submission.gradedAt && format(new Date(submission.gradedAt), 'MMM dd, yyyy')}
                            </p>
                          </div>
                        )}
                      </div>
                      {submission.feedback && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <p className="text-sm font-medium text-gray-700">Teacher Feedback:</p>
                          <p className="mt-1 text-sm text-gray-600">{submission.feedback}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex gap-3">
                {canAttempt && assignment.type === 'quiz' && (
                  <button
                    onClick={() => startQuiz(assignment)}
                    
                  >
                    <Timer className="h-4 w-4" />
                    Start Quiz
                  </button>
                )}
                
                {canAttempt && assignment.type === 'upload' && (
                  <button
                    onClick={() => {
                      setSelectedAssignment(assignment);
                      setView('upload');
                    }}
                    
                  >
                    <Upload className="h-4 w-4" />
                    Submit Assignment
                  </button>
                )}

                {assignment.type === 'upload' && assignment.questionFileUrl && (
                  <a
                    href={assignment.questionFileUrl}
                    download={`${assignment.title}-Question.pdf`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Download Question
                  </a>
                )}

                {submission && assignment.type === 'quiz' && (
                  <button
                    onClick={() => {
                      setSelectedAssignment(assignment);
                      setView('result');
                    }}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
                  >
                    <TrendingUp className="h-4 w-4" />
                    View Results
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  const renderQuizView = () => {
    if (!selectedAssignment) return null;

    const currentQuestion = selectedAssignment.questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / selectedAssignment.questions.length) * 100;

    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">{selectedAssignment.title}</h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center text-red-600 font-semibold">
                <Clock className="h-5 w-5 mr-2" />
                {formatTime(quizTimeLeft)}
              </div>
            </div>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-sm text-gray-600">
            Question {currentQuestionIndex + 1} of {selectedAssignment.questions.length}
          </p>
        </div>

        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {currentQuestion.question}
          </h3>
          
          <div className="space-y-3">
            {currentQuestion.options.map((option, index) => {
              const isSelected = quizAnswers[currentQuestion._id] === index;
              return (
                <div
                  key={index}
                  onClick={() => handleQuizAnswer(currentQuestion._id, index)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '16px',
                    borderRadius: '8px',
                    border: isSelected ? '3px solid #2563EB' : '2px solid #E5E7EB',
                    backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: isSelected ? '0 4px 12px rgba(37, 99, 235, 0.2)' : 'none'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = '#D1D5DB';
                      e.currentTarget.style.backgroundColor = '#F9FAFB';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.borderColor = '#E5E7EB';
                      e.currentTarget.style.backgroundColor = '#FFFFFF';
                    }
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center' }}>
                    <div style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      border: isSelected ? '2px solid #2563EB' : '2px solid #9CA3AF',
                      marginRight: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected ? '#2563EB' : '#FFFFFF',
                      transition: 'all 0.2s'
                    }}>
                      {isSelected && (
                        <div style={{
                          width: '10px',
                          height: '10px',
                          backgroundColor: '#FFFFFF',
                          borderRadius: '50%'
                        }} />
                      )}
                    </div>
                    <span style={{ 
                      color: isSelected ? '#1E40AF' : '#374151',
                      fontWeight: isSelected ? '600' : '400',
                      fontSize: '16px'
                    }}>
                      {option}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '32px' }}>
          <button
            onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentQuestionIndex === 0}
            style={{
              padding: '12px 24px',
              backgroundColor: currentQuestionIndex === 0 ? '#E5E7EB' : '#6B7280',
              color: '#FFFFFF',
              borderRadius: '8px',
              border: 'none',
              cursor: currentQuestionIndex === 0 ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: '600',
              transition: 'all 0.2s',
              opacity: currentQuestionIndex === 0 ? '0.5' : '1'
            }}
          >
            Previous
          </button>
          
          {currentQuestionIndex === selectedAssignment.questions.length - 1 ? (
            <button
              onClick={handleQuizSubmit}
              disabled={submitting}
              style={{
                padding: '14px 32px',
                backgroundColor: submitting ? '#9CA3AF' : '#10B981',
                color: '#FFFFFF',
                borderRadius: '8px',
                border: 'none',
                cursor: submitting ? 'not-allowed' : 'pointer',
                fontSize: '18px',
                fontWeight: '700',
                transition: 'all 0.2s',
                boxShadow: submitting ? 'none' : '0 4px 16px rgba(16, 185, 129, 0.4)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                if (!submitting) {
                  e.currentTarget.style.backgroundColor = '#059669';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.5)';
                }
              }}
              onMouseLeave={(e) => {
                if (!submitting) {
                  e.currentTarget.style.backgroundColor = '#10B981';
                  e.currentTarget.style.boxShadow = '0 4px 16px rgba(16, 185, 129, 0.4)';
                }
              }}
            >
              {submitting ? (
                <>
                  <div style={{
                    width: '20px',
                    height: '20px',
                    border: '3px solid #FFFFFF',
                    borderTop: '3px solid transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }} />
                  Submitting...
                </>
              ) : (
                <>
                  <CheckCircle style={{ width: '20px', height: '20px' }} />
                  Submit Quiz
                </>
              )}
            </button>
          ) : (
            <button
              onClick={() => setCurrentQuestionIndex((prev) => 
                Math.min(selectedAssignment.questions.length - 1, prev + 1)
              )}
              style={{
                padding: '12px 24px',
                backgroundColor: '#3B82F6',
                color: '#FFFFFF',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: '600',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#2563EB';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#3B82F6';
              }}
            >
              Next
            </button>
          )}
        </div>

        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
            <div className="text-sm text-yellow-800">
              <p className="font-medium">Important:</p>
              <ul className="list-disc list-inside mt-1">
                <li>Your quiz will auto-submit when time runs out</li>
                <li>You can navigate between questions using Previous/Next buttons</li>
                <li>Make sure to answer all questions before submitting</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderUploadView = () => {
    if (!selectedAssignment) return null;

    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-6">
          <button
            onClick={() => {
              setView('list');
              setUploadFile(null);
              setUploadProgress(0);
            }}
            className="text-blue-600 hover:text-blue-700 mb-4"
          >
            ← Back to Assignments
          </button>
          
          <h2 className="text-2xl font-bold text-gray-900">{selectedAssignment.title}</h2>
          <p className="mt-2 text-gray-600">{selectedAssignment.description}</p>
        </div>

        {selectedAssignment.instructions && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">Instructions:</h3>
            <p className="text-sm text-blue-800">{selectedAssignment.instructions}</p>
          </div>
        )}

        <div className="mb-6">
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-600">Due Date</p>
              <p className="font-semibold text-gray-900">
                {format(new Date(selectedAssignment.dueDate), 'MMM dd, yyyy HH:mm')}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Points</p>
              <p className="font-semibold text-gray-900">{selectedAssignment.totalPoints}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Max File Size</p>
              <p className="font-semibold text-gray-900">
                {(selectedAssignment.maxFileSize / (1024 * 1024)).toFixed(1)} MB
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Allowed Types</p>
              <p className="font-semibold text-gray-900">
                {selectedAssignment.allowedFileTypes.join(', ').toUpperCase()}
              </p>
            </div>
          </div>
        </div>

        {selectedAssignment.questionFileUrl && (
          <div className="mb-6">
            <a
              href={selectedAssignment.questionFileUrl}
              download={`${selectedAssignment.title}-Question.pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="h-5 w-5" />
              Download Question File
            </a>
          </div>
        )}

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Upload Your Answer
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <input
              type="file"
              onChange={handleFileChange}
              accept={selectedAssignment.allowedFileTypes.map(type => `.${type}`).join(',')}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center"
            >
              <Upload className="h-12 w-12 text-gray-400 mb-3" />
              {uploadFile ? (
                <div>
                  <p className="text-sm font-medium text-gray-900">{uploadFile.name}</p>
                  <p className="text-xs text-gray-500">
                    {(uploadFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {selectedAssignment.allowedFileTypes.join(', ').toUpperCase()} up to{' '}
                    {(selectedAssignment.maxFileSize / (1024 * 1024)).toFixed(1)}MB
                  </p>
                </div>
              )}
            </label>
          </div>
        </div>

        {uploadProgress > 0 && uploadProgress < 100 && (
          <div className="mb-6">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <p className="mt-2 text-sm text-gray-600 text-center">{uploadProgress}% uploaded</p>
          </div>
        )}

        <button
          onClick={handleUploadSubmit}
          disabled={!uploadFile || submitting}
          style={{
            width: '100%',
            padding: '12px 24px',
            backgroundColor: (!uploadFile || submitting) ? '#9CA3AF' : '#10B981',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: (!uploadFile || submitting) ? 'not-allowed' : 'pointer',
            opacity: (!uploadFile || submitting) ? 0.6 : 1,
            transition: 'all 0.3s'
          }}
          onMouseOver={(e) => {
            if (uploadFile && !submitting) {
              e.currentTarget.style.backgroundColor = '#059669';
            }
          }}
          onMouseOut={(e) => {
            if (uploadFile && !submitting) {
              e.currentTarget.style.backgroundColor = '#10B981';
            }
          }}
        >
          {submitting ? 'Uploading...' : 'Submit Assignment'}
        </button>
      </div>
    );
  };

  const renderResultView = () => {
    if (!selectedAssignment) return null;

    const submission = submissions[selectedAssignment._id];
    if (!submission) return null;

    const isPassed = (submission.percentage || 0) >= selectedAssignment.passingScore;

    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <button
          onClick={() => setView('list')}
          className="text-blue-600 hover:text-blue-700 mb-4"
        >
          ← Back to Assignments
        </button>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedAssignment.title}</h2>
          <p className="text-gray-600">Quiz Results</p>
        </div>

        <div className="mb-8 p-8 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
          <div className="flex items-center justify-center mb-4">
            {isPassed ? (
              <CheckCircle className="h-16 w-16 text-green-600" />
            ) : (
              <XCircle className="h-16 w-16 text-red-600" />
            )}
          </div>
          
          <div className="text-center">
            <p className="text-4xl font-bold text-gray-900 mb-2">
              {submission.percentage?.toFixed(1)}%
            </p>
            <p className="text-xl text-gray-700 mb-1">
              {submission.score} / {selectedAssignment.totalPoints} points
            </p>
            {submission.grade && (
              <p className="text-2xl font-semibold text-blue-600">Grade: {submission.grade}</p>
            )}
          </div>

          <div className="mt-6 grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-sm text-gray-600">Time Taken</p>
              <p className="text-lg font-semibold text-gray-900">
                {submission.timeTaken} min
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">Passing Score</p>
              <p className="text-lg font-semibold text-gray-900">
                {selectedAssignment.passingScore}%
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">Status</p>
              <p className={`text-lg font-semibold ${isPassed ? 'text-green-600' : 'text-red-600'}`}>
                {isPassed ? 'Passed' : 'Failed'}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Question Review</h3>
          
          {selectedAssignment.questions.map((question, index) => {
            const answer = submission.answers.find(a => a.questionId === question._id);
            const isCorrect = answer?.isCorrect || false;

            return (
              <div
                key={question._id}
                className={`p-4 rounded-lg border-2 ${
                  isCorrect
                    ? 'border-green-200 bg-green-50'
                    : 'border-red-200 bg-red-50'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-gray-900">
                    Question {index + 1}: {question.question}
                  </h4>
                  <div className="flex items-center gap-2">
                    {isCorrect ? (
                      <CheckCircle className="h-5 w-5 text-green-600" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-600" />
                    )}
                    <span className="text-sm font-medium text-gray-700">
                      {answer?.points || 0} / {question.points} pts
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {question.options.map((option, optIndex) => {
                    const isSelected = answer?.selectedAnswer === optIndex;
                    const isCorrectAnswer = question.correctAnswer === optIndex;

                    return (
                      <div
                        key={optIndex}
                        className={`p-3 rounded ${
                          isCorrectAnswer
                            ? 'bg-green-100 border border-green-300'
                            : isSelected
                            ? 'bg-red-100 border border-red-300'
                            : 'bg-white border border-gray-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-gray-800">{option}</span>
                          {isCorrectAnswer && (
                            <span className="text-xs font-medium text-green-700">
                              ✓ Correct Answer
                            </span>
                          )}
                          {isSelected && !isCorrectAnswer && (
                            <span className="text-xs font-medium text-red-700">
                              ✗ Your Answer
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Assignments</h1>
          <p className="text-gray-600 mt-1">View and complete your course assignments</p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            {view === 'list' && renderAssignmentList()}
            {view === 'quiz' && renderQuizView()}
            {view === 'upload' && renderUploadView()}
            {view === 'result' && renderResultView()}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export { StudentAssignments };
