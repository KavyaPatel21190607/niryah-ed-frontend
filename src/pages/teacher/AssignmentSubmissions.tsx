import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { assignmentAPI } from '../../services/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Download, ArrowLeft, Award, FileText, CheckCircle, Clock, User } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { useNavigation } from '../../context/NavigationContext';

interface Submission {
  _id: string;
  studentId: {
    _id: string;
    name: string;
    email: string;
    avatar?: string;
  };
  submissionFileUrl?: string;
  submissionFileName?: string;
  score?: number;
  percentage?: number;
  grade?: string;
  feedback?: string;
  status: 'submitted' | 'graded';
  submittedAt: string;
  gradedAt?: string;
  isLate: boolean;
}

interface Assignment {
  _id: string;
  title: string;
  description: string;
  type: 'quiz' | 'upload';
  totalPoints: number;
  dueDate: string;
  questionFileUrl?: string;
}

export default function AssignmentSubmissions() {
  const { navigateTo } = useNavigation();
  const [assignmentId, setAssignmentId] = useState<string>('');
  
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradeDialogOpen, setGradeDialogOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [grading, setGrading] = useState(false);
  
  const [gradeForm, setGradeForm] = useState({
    score: '',
    feedback: ''
  });

  useEffect(() => {
    const storedAssignmentId = localStorage.getItem('selectedAssignmentId');
    if (storedAssignmentId) {
      setAssignmentId(storedAssignmentId);
    }
  }, []);

  useEffect(() => {
    if (assignmentId) {
      fetchAssignmentDetails();
      fetchSubmissions();
    }
  }, [assignmentId]);

  const fetchAssignmentDetails = async () => {
    try {
      const data = await assignmentAPI.getById(assignmentId);
      setAssignment(data);
    } catch (error: any) {
      console.error('Failed to fetch assignment:', error);
      toast.error('Failed to load assignment details');
    }
  };

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const data = await assignmentAPI.getSubmissions(assignmentId);
      setSubmissions(data);
    } catch (error: any) {
      console.error('Failed to fetch submissions:', error);
      toast.error('Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const openGradeDialog = (submission: Submission) => {
    setSelectedSubmission(submission);
    setGradeForm({
      score: submission.score?.toString() || '',
      feedback: submission.feedback || ''
    });
    setGradeDialogOpen(true);
  };

  const handleGradeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission || !assignment) return;

    const score = parseInt(gradeForm.score);
    if (isNaN(score) || score < 0 || score > assignment.totalPoints) {
      toast.error(`Score must be between 0 and ${assignment.totalPoints}`);
      return;
    }

    try {
      setGrading(true);
      await assignmentAPI.gradeSubmission(
        assignmentId,
        selectedSubmission._id,
        {
          score,
          feedback: gradeForm.feedback
        }
      );

      toast.success('Submission graded successfully!');
      setGradeDialogOpen(false);
      fetchSubmissions(); // Refresh submissions
    } catch (error: any) {
      console.error('Failed to grade submission:', error);
      toast.error(error.response?.data?.message || 'Failed to grade submission');
    } finally {
      setGrading(false);
    }
  };

  if (loading || !assignment) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500">Loading...</div>
        </div>
      </DashboardLayout>
    );
  }

  const gradedCount = submissions.filter(s => s.status === 'graded').length;
  const avgScore = submissions.filter(s => s.status === 'graded').length > 0
    ? submissions.filter(s => s.status === 'graded').reduce((sum, s) => sum + (s.percentage || 0), 0) / gradedCount
    : 0;

  return (
    <DashboardLayout>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigateTo('assignments')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              color: '#3B82F6',
              cursor: 'pointer',
              background: 'none',
              border: 'none',
              fontSize: '14px',
              marginBottom: '16px'
            }}
          >
            <ArrowLeft style={{ width: '16px', height: '16px' }} />
            Back to Assignments
          </button>

          <div style={{ background: 'white', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
              <div>
                <h1 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px' }}>{assignment.title}</h1>
                <p style={{ color: '#6B7280', marginBottom: '16px' }}>{assignment.description}</p>
                <div style={{ display: 'flex', gap: '16px', fontSize: '14px', color: '#6B7280' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock style={{ width: '16px', height: '16px' }} />
                    Due: {format(new Date(assignment.dueDate), 'MMM dd, yyyy HH:mm')}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Award style={{ width: '16px', height: '16px' }} />
                    {assignment.totalPoints} points
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FileText style={{ width: '16px', height: '16px' }} />
                    {assignment.type === 'quiz' ? 'Quiz' : 'Upload Assignment'}
                  </div>
                </div>
              </div>

              {assignment.questionFileUrl && (
                <a
                  href={assignment.questionFileUrl}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 16px',
                    background: '#3B82F6',
                    color: 'white',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontSize: '14px',
                    fontWeight: '500'
                  }}
                >
                  <Download style={{ width: '16px', height: '16px' }} />
                  Question PDF
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '4px' }}>Total Submissions</div>
            <div style={{ fontSize: '32px', fontWeight: '700' }}>{submissions.length}</div>
          </div>
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '4px' }}>Graded</div>
            <div style={{ fontSize: '32px', fontWeight: '700', color: '#10B981' }}>{gradedCount}</div>
          </div>
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '4px' }}>Average Score</div>
            <div style={{ fontSize: '32px', fontWeight: '700' }}>{avgScore.toFixed(1)}%</div>
          </div>
        </div>

        {/* Submissions List */}
        <div style={{ background: 'white', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ padding: '20px', borderBottom: '1px solid #E5E7EB' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '600' }}>Submissions</h2>
          </div>

          {submissions.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center' }}>
              <FileText style={{ width: '48px', height: '48px', margin: '0 auto 16px', color: '#9CA3AF' }} />
              <p style={{ color: '#6B7280' }}>No submissions yet</p>
            </div>
          ) : (
            <div style={{ padding: '20px' }}>
              <div style={{ display: 'grid', gap: '16px' }}>
                {submissions.map((submission) => (
                  <div
                    key={submission._id}
                    style={{
                      border: '1px solid #E5E7EB',
                      borderRadius: '8px',
                      padding: '16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                        <div
                          style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '50%',
                            background: '#E5E7EB',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '16px',
                            fontWeight: '600',
                            color: '#6B7280'
                          }}
                        >
                          {submission.studentId.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: '600' }}>{submission.studentId.name}</div>
                          <div style={{ fontSize: '14px', color: '#6B7280' }}>{submission.studentId.email}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '16px', fontSize: '14px', color: '#6B7280', marginTop: '8px' }}>
                        <div>
                          Submitted: {format(new Date(submission.submittedAt), 'MMM dd, yyyy HH:mm')}
                        </div>
                        {submission.isLate && (
                          <span style={{ color: '#EF4444', fontWeight: '500' }}>Late Submission</span>
                        )}
                        {submission.status === 'graded' && (
                          <div style={{ color: '#10B981', fontWeight: '500' }}>
                            Score: {submission.score}/{assignment.totalPoints} ({submission.percentage}%)
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {submission.submissionFileUrl && (
                        <a
                          href={submission.submissionFileUrl}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px 16px',
                            background: '#F3F4F6',
                            color: '#374151',
                            borderRadius: '6px',
                            textDecoration: 'none',
                            fontSize: '14px',
                            fontWeight: '500',
                            border: '1px solid #E5E7EB'
                          }}
                        >
                          <Download style={{ width: '16px', height: '16px' }} />
                          Download
                        </a>
                      )}
                      
                      <button
                        onClick={() => openGradeDialog(submission)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 16px',
                          background: submission.status === 'graded' ? '#10B981' : '#3B82F6',
                          color: 'white',
                          borderRadius: '6px',
                          fontSize: '14px',
                          fontWeight: '500',
                          border: 'none',
                          cursor: 'pointer'
                        }}
                      >
                        {submission.status === 'graded' ? 'Re-grade' : 'Grade'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Grading Dialog */}
        <Dialog open={gradeDialogOpen} onOpenChange={setGradeDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Grade Submission</DialogTitle>
              <DialogDescription>
                Student: {selectedSubmission?.studentId.name}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleGradeSubmit}>
              <div style={{ padding: '20px 0' }}>
                <div style={{ marginBottom: '16px' }}>
                  <Label htmlFor="score">Score (out of {assignment.totalPoints})</Label>
                  <Input
                    id="score"
                    type="number"
                    min="0"
                    max={assignment.totalPoints}
                    value={gradeForm.score}
                    onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })}
                    required
                    style={{ marginTop: '8px' }}
                  />
                </div>

                <div>
                  <Label htmlFor="feedback">Feedback (optional)</Label>
                  <Textarea
                    id="feedback"
                    rows={4}
                    value={gradeForm.feedback}
                    onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                    placeholder="Enter feedback for the student..."
                    style={{ marginTop: '8px' }}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setGradeDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={grading}>
                  {grading ? 'Saving...' : 'Save Grade'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
