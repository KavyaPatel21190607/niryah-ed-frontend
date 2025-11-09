import { useState, useEffect } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { reviewAPI, enrollmentAPI, courseAPI } from '../../services/api';
import { Star } from 'lucide-react';
import { toast } from 'sonner';

interface Course {
  _id: string;
  title: string;
  description: string;
  teacherName: string;
  teacherId: string;
  thumbnail?: string;
}

interface Review {
  _id?: string;
  courseId: string;
  courseRating: number;
  courseReview: string;
  teacherRating: number;
  teacherReview: string;
}

export default function Rating() {
  const [enrolledCourses, setEnrolledCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  
  const [courseRating, setCourseRating] = useState(0);
  const [courseReview, setCourseReview] = useState('');
  const [teacherRating, setTeacherRating] = useState(0);
  const [teacherReview, setTeacherReview] = useState('');
  const [existingReview, setExistingReview] = useState<Review | null>(null);

  useEffect(() => {
    fetchEnrolledCourses();
  }, []);

  const fetchEnrolledCourses = async () => {
    try {
      setLoading(true);
      console.log('Fetching enrolled courses...');
      const data = await enrollmentAPI.getMyCourses();
      console.log('Enrolled courses data:', data);
      setEnrolledCourses(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error('Error fetching courses:', error);
      toast.error('Failed to load courses');
      setEnrolledCourses([]);
    } finally {
      setLoading(false);
    }
  };

  const loadCourseReview = async (course: Course) => {
    try {
      setSelectedCourse(course);
      const response = await reviewAPI.getByCourse(course._id);
      
      if (response.review) {
        setExistingReview(response.review);
        setCourseRating(response.review.courseRating);
        setCourseReview(response.review.courseReview || '');
        setTeacherRating(response.review.teacherRating);
        setTeacherReview(response.review.teacherReview || '');
      } else {
        setExistingReview(null);
        setCourseRating(0);
        setCourseReview('');
        setTeacherRating(0);
        setTeacherReview('');
      }
    } catch (error: any) {
      console.error('Error loading review:', error);
      // If no review exists, start fresh
      setExistingReview(null);
      setCourseRating(0);
      setCourseReview('');
      setTeacherRating(0);
      setTeacherReview('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCourse) {
      toast.error('Please select a course');
      return;
    }

    if (courseRating === 0 || teacherRating === 0) {
      toast.error('Please provide ratings for both course and teacher');
      return;
    }

    try {
      setSubmitting(true);

      await reviewAPI.createOrUpdate({
        courseId: selectedCourse._id,
        courseRating,
        courseReview,
        teacherRating,
        teacherReview
      });

      toast.success(existingReview ? 'Review updated successfully!' : 'Review submitted successfully!');
      setSelectedCourse(null);
      setCourseRating(0);
      setCourseReview('');
      setTeacherRating(0);
      setTeacherReview('');
    } catch (error: any) {
      console.error('Error submitting review:', error);
      toast.error(error.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (rating: number, setRating: (rating: number) => void) => {
    return (
      <div style={{ display: 'flex', gap: '8px' }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'scale(1.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <Star
              style={{
                width: '32px',
                height: '32px',
                fill: star <= rating ? '#FCD34D' : 'none',
                stroke: star <= rating ? '#FCD34D' : '#D1D5DB',
                strokeWidth: '2'
              }}
            />
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid #E5E7EB',
              borderTop: '4px solid #3B82F6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px'
            }} />
            <p style={{ color: '#6B7280' }}>Loading courses...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div style={{ padding: '24px' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '700', marginBottom: '8px' }}>
          Rate Courses & Teachers
        </h1>
        <p style={{ color: '#6B7280', marginBottom: '32px' }}>
          Share your feedback to help improve the learning experience
        </p>

        {!selectedCourse ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
            {enrolledCourses.length === 0 ? (
              <div style={{ 
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: '64px 24px',
                background: '#F9FAFB',
                borderRadius: '12px'
              }}>
                <Star style={{ width: '64px', height: '64px', margin: '0 auto 16px', color: '#D1D5DB' }} />
                <h3 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '8px' }}>No Enrolled Courses</h3>
                <p style={{ color: '#6B7280' }}>Enroll in courses to leave ratings and reviews</p>
              </div>
            ) : (
              enrolledCourses.map((course) => (
                <div
                  key={course._id}
                  style={{
                    background: '#FFFFFF',
                    borderRadius: '12px',
                    padding: '20px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    border: '2px solid transparent'
                  }}
                  onClick={() => loadCourseReview(course)}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
                    e.currentTarget.style.borderColor = '#3B82F6';
                    e.currentTarget.style.transform = 'translateY(-4px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                    e.currentTarget.style.borderColor = 'transparent';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {course.thumbnail && (
                    <img
                      src={course.thumbnail}
                      alt={course.title}
                      style={{
                        width: '100%',
                        height: '160px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        marginBottom: '16px'
                      }}
                    />
                  )}
                  <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>
                    {course.title}
                  </h3>
                  <p style={{ color: '#6B7280', fontSize: '14px', marginBottom: '12px' }}>
                    by {course.teacherName}
                  </p>
                  <button
                    style={{
                      width: '100%',
                      padding: '10px',
                      background: '#3B82F6',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    Rate This Course
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div style={{ maxWidth: '800px', margin: '0 auto' }}>
            <button
              onClick={() => setSelectedCourse(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#3B82F6',
                fontSize: '16px',
                fontWeight: '600',
                cursor: 'pointer',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              ← Back to Courses
            </button>

            <div style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              padding: '32px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
            }}>
              <h2 style={{ fontSize: '24px', fontWeight: '700', marginBottom: '8px' }}>
                {selectedCourse.title}
              </h2>
              <p style={{ color: '#6B7280', marginBottom: '32px' }}>
                Teacher: {selectedCourse.teacherName}
              </p>

              <form onSubmit={handleSubmit}>
                {/* Course Rating */}
                <div style={{ marginBottom: '32px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px' }}>
                    Rate the Course
                  </h3>
                  {renderStars(courseRating, setCourseRating)}
                  <textarea
                    value={courseReview}
                    onChange={(e) => setCourseReview(e.target.value)}
                    placeholder="Share your experience with this course (optional)"
                    style={{
                      width: '100%',
                      marginTop: '16px',
                      padding: '12px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      fontSize: '14px',
                      minHeight: '100px',
                      resize: 'vertical',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                {/* Teacher Rating */}
                <div style={{ marginBottom: '32px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px' }}>
                    Rate the Teacher
                  </h3>
                  {renderStars(teacherRating, setTeacherRating)}
                  <textarea
                    value={teacherReview}
                    onChange={(e) => setTeacherReview(e.target.value)}
                    placeholder="Share your feedback about the teacher (optional)"
                    style={{
                      width: '100%',
                      marginTop: '16px',
                      padding: '12px',
                      border: '1px solid #D1D5DB',
                      borderRadius: '8px',
                      fontSize: '14px',
                      minHeight: '100px',
                      resize: 'vertical',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || courseRating === 0 || teacherRating === 0}
                  style={{
                    width: '100%',
                    padding: '14px',
                    background: (submitting || courseRating === 0 || teacherRating === 0) ? '#9CA3AF' : '#10B981',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: '600',
                    cursor: (submitting || courseRating === 0 || teacherRating === 0) ? 'not-allowed' : 'pointer',
                    transition: 'background 0.2s'
                  }}
                >
                  {submitting ? 'Submitting...' : existingReview ? 'Update Review' : 'Submit Review'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
