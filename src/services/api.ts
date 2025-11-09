import api from '../lib/axios';

// Auth API
export const authAPI = {
  register: (data: { name: string; email: string; password: string; role?: string }) =>
    api.post('/auth/register', data),
  
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  
  getMe: () =>
    api.get('/auth/me'),
  
  verifyEmail: (token: string) =>
    api.get(`/auth/verify-email/${token}`),
  
  resendVerification: () =>
    api.post('/auth/resend-verification'),
  
  resendVerificationPublic: (email: string) =>
    api.post('/auth/resend-verification-public', { email }),
  
  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }),
  
  resetPassword: (token: string, password: string) =>
    api.put(`/auth/reset-password/${token}`, { password }),
  
  updatePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put('/auth/update-password', data),
};

// Course API
export const courseAPI = {
  getAll: async (params?: any) => {
    const response = await api.get('/courses', { params });
    return response.data.courses || response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/courses/${id}`);
    return response.data.course || response.data;
  },
  
  create: async (data: any) => {
    const response = await api.post('/courses', data);
    return response.data.course || response.data;
  },
  
  update: async (id: string, data: any) => {
    const response = await api.put(`/courses/${id}`, data);
    return response.data.course || response.data;
  },
  
  delete: async (id: string) => {
    const response = await api.delete(`/courses/${id}`);
    return response.data;
  },
  
  getTeacherCourses: async () => {
    const response = await api.get('/courses/teacher/my-courses');
    return response.data.courses || response.data;
  },
  
  addLesson: async (courseId: string, data: any) => {
    const response = await api.post(`/courses/${courseId}/lessons`, data);
    return response.data.course || response.data;
  },
  
  updateLesson: async (courseId: string, lessonId: string, data: any) => {
    const response = await api.put(`/courses/${courseId}/lessons/${lessonId}`, data);
    return response.data.course || response.data;
  },
  
  deleteLesson: async (courseId: string, lessonId: string) => {
    const response = await api.delete(`/courses/${courseId}/lessons/${lessonId}`);
    return response.data.course || response.data;
  },
  
  // Admin course endpoints
  getAllAdmin: async () => {
    const response = await api.get('/courses/admin/all');
    return response.data.courses || response.data;
  },
  
  getPendingCourses: async () => {
    const response = await api.get('/courses/admin/pending');
    return response.data.data || response.data.courses || response.data;
  },
  
  approveCourse: async (id: string) => {
    const response = await api.put(`/courses/${id}/approve`);
    return response.data.course || response.data;
  },
  
  rejectCourse: async (id: string, reason: string) => {
    const response = await api.put(`/courses/${id}/reject`, { reason });
    return response.data.course || response.data;
  },

  // Get students enrolled in a course
  getStudents: async (courseId: string) => {
    const response = await api.get(`/courses/${courseId}/students`);
    return response.data.students || response.data;
  },

  // Get analytics for a course
  getAnalytics: async (courseId: string) => {
    const response = await api.get(`/courses/${courseId}/analytics`);
    return response.data.analytics || response.data;
  },
};

// Enrollment API
export const enrollmentAPI = {
  enroll: async (courseId: string) => {
    const response = await api.post('/enrollments', { courseId });
    return response.data.enrollment || response.data;
  },
  
  getMyEnrollments: async () => {
    const response = await api.get('/enrollments/my-enrollments');
    return response.data.enrollments || response.data;
  },
  
  getMyCourses: async () => {
    const response = await api.get('/enrollments/my-courses');
    // Backend returns enrollments with courseId populated
    const enrollments = response.data.enrollments || response.data;
    // Extract courses from enrollments
    return enrollments.map((enrollment: any) => enrollment.courseId || enrollment.course).filter(Boolean);
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/enrollments/${id}`);
    return response.data.enrollment || response.data;
  },
  
  updateProgress: async (id: string, data: { lessonId: string; completed: boolean }) => {
    const response = await api.put(`/enrollments/${id}/progress`, data);
    return response.data.enrollment || response.data;
  },
  
  addReview: async (id: string, data: { rating: number; review: string }) => {
    const response = await api.post(`/enrollments/${id}/review`, data);
    return response.data.enrollment || response.data;
  },
  
  getCourseEnrollments: async (courseId: string) => {
    const response = await api.get(`/enrollments/course/${courseId}`);
    return response.data.enrollments || response.data;
  },
};

// Payment API
export const paymentAPI = {
  generateQR: async (courseId: string) => {
    const response = await api.post('/payments/generate-qr', { courseId });
    return response.data.payment || response.data;
  },
  
  verify: async (paymentId: string, upiTransactionId: string) => {
    const response = await api.post(`/payments/verify/${paymentId}`, { upiTransactionId });
    return response.data.payment || response.data;
  },
  
  approve: async (paymentId: string) => {
    const response = await api.put(`/payments/approve/${paymentId}`);
    return response.data.payment || response.data;
  },
  
  reject: async (paymentId: string, reason: string) => {
    const response = await api.put(`/payments/reject/${paymentId}`, { reason });
    return response.data.payment || response.data;
  },
  
  getMyPayments: async () => {
    const response = await api.get('/payments/my-payments');
    return response.data.payments || response.data;
  },
  
  getAll: async (params?: any) => {
    const response = await api.get('/payments', { params });
    return response.data.payments || response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/payments/${id}`);
    return response.data.payment || response.data;
  },
};

// Quiz API
export const quizAPI = {
  getByCourse: async (courseId: string) => {
    const response = await api.get(`/quizzes/course/${courseId}`);
    return response.data.quizzes || response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/quizzes/${id}`);
    return response.data.quiz || response.data;
  },
  
  create: async (data: any) => {
    const response = await api.post('/quizzes', data);
    return response.data.quiz || response.data;
  },
  
  submit: async (id: string, data: { answers: number[]; timeTaken: number }) => {
    const response = await api.post(`/quizzes/${id}/submit`, data);
    return response.data.submission || response.data;
  },
  
  getSubmissions: async (id: string) => {
    const response = await api.get(`/quizzes/${id}/submissions`);
    return response.data.submissions || response.data;
  },
};

// Assignment API (supports both Quiz and Upload types)
export const assignmentAPI = {
  // Get assignments for a course
  getByCourse: async (courseId: string) => {
    const response = await api.get(`/assignments/course/${courseId}`);
    return response.data.assignments || response.data;
  },

  // Get teacher's assignments
  getMyAssignments: async () => {
    const response = await api.get('/assignments/teacher/my-assignments');
    return response.data.assignments || response.data;
  },

  // Get single assignment
  getById: async (id: string) => {
    const response = await api.get(`/assignments/${id}`);
    return response.data.assignment || response.data;
  },

  // Create assignment (Quiz or Upload type)
  create: async (data: any) => {
    const response = await api.post('/assignments', data);
    return response.data.assignment || response.data;
  },

  // Update assignment
  update: async (id: string, data: any) => {
    const response = await api.put(`/assignments/${id}`, data);
    return response.data.assignment || response.data;
  },

  // Delete assignment
  delete: async (id: string) => {
    const response = await api.delete(`/assignments/${id}`);
    return response.data;
  },

  // Submit assignment (Quiz answers or Upload file URL)
  submit: async (id: string, data: any) => {
    const response = await api.post(`/assignments/${id}/submit`, data);
    return response.data.submission || response.data;
  },

  // Get all submissions for an assignment (teacher only)
  getSubmissions: async (id: string) => {
    const response = await api.get(`/assignments/${id}/submissions`);
    return response.data.submissions || response.data;
  },

  // Get my submission (student)
  getMySubmission: async (id: string) => {
    const response = await api.get(`/assignments/${id}/my-submission`);
    return response.data.submission || response.data;
  },

  // Grade a submission (teacher only)
  gradeSubmission: async (assignmentId: string, submissionId: string, data: { score: number; feedback?: string }) => {
    const response = await api.put(`/assignments/${assignmentId}/grade/${submissionId}`, data);
    return response.data.submission || response.data;
  },

  // Get all assignments for student (from enrolled courses)
  getStudentAssignments: async () => {
    const response = await api.get('/assignments/student/my-assignments');
    return response.data;
  },

  // Get a specific submission
  getSubmission: async (assignmentId: string) => {
    const response = await api.get(`/assignments/${assignmentId}/my-submission`);
    return response.data;
  },

  // Submit quiz answers
  submitQuiz: async (assignmentId: string, data: { answers: any[]; timeTaken: number }) => {
    const response = await api.post(`/assignments/${assignmentId}/submit`, data);
    return response.data;
  },

  // Submit assignment (general)
  submitAssignment: async (assignmentId: string, data: any) => {
    const response = await api.post(`/assignments/${assignmentId}/submit`, data);
    return response.data;
  },

  // Submit upload assignment
  submitUpload: async (assignmentId: string, formData: FormData, config?: any) => {
    const response = await api.post(`/assignments/${assignmentId}/submit`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      ...config,
    });
    return response.data;
  },
};

// User API
export const userAPI = {
  getAll: async (params?: any) => {
    const response = await api.get('/users', { params });
    return response.data.users || response.data;
  },
  
  getById: async (id: string) => {
    const response = await api.get(`/users/${id}`);
    return response.data.user || response.data;
  },
  
  update: async (id: string, data: { name?: string; avatar?: string; subjects?: string[]; qualifications?: string; experience?: number; bio?: string; phoneNumber?: string }) => {
    const response = await api.put(`/users/${id}`, data);
    return response.data.user || response.data;
  },
  
  delete: async (id: string) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
  
  updateStatus: async (id: string, isActive: boolean) => {
    const response = await api.put(`/users/${id}/status`, { isActive });
    return response.data.user || response.data;
  },

  createTeacher: async (data: { name: string; email: string; password: string; subjects?: string[]; qualifications?: string; experience?: number; bio?: string; phoneNumber?: string }) => {
    const response = await api.post('/users/teacher', data);
    return response.data.user || response.data;
  },

  suspendTeacher: async (id: string, days: number, reason?: string) => {
    const response = await api.put(`/users/${id}/suspend`, { days, reason });
    return response.data.user || response.data;
  },

  unsuspendTeacher: async (id: string) => {
    const response = await api.put(`/users/${id}/unsuspend`);
    return response.data.user || response.data;
  },
};

// Upload API
export const uploadAPI = {
  upload: (file: File, bucket?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (bucket) formData.append('bucket', bucket);
    
    return api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  uploadVideo: (file: File) => {
    const formData = new FormData();
    formData.append('video', file);
    
    return api.post('/upload/video', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  delete: (filePath: string, bucket?: string) =>
    api.delete('/upload', { data: { filePath, bucket } }),
};

// Analytics API
export const analyticsAPI = {
  getPlatform: () =>
    api.get('/analytics/platform'),
  
  getTeacher: () =>
    api.get('/analytics/teacher'),
  
  getStudents: () =>
    api.get('/analytics/students'),
};

// Certificate API
export const certificateAPI = {
  // Generate certificate for completed course
  generate: async (enrollmentId: string) => {
    const response = await api.post(`/certificates/generate/${enrollmentId}`);
    return response.data;
  },

  // Download certificate PDF
  download: async (enrollmentId: string) => {
    const response = await api.get(`/certificates/download/${enrollmentId}`, {
      responseType: 'blob'
    });
    
    // Create blob URL and trigger download
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `certificate-${enrollmentId}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    return response.data;
  },
};

// Message API
export const messageAPI = {
  // Get all conversations
  getConversations: () => api.get('/messages/conversations'),
  
  // Get conversation with specific user
  getConversation: (userId: string) => api.get(`/messages/conversation/${userId}`),
  
  // Send a message
  send: (receiverId: string, message: string) => 
    api.post('/messages/send', { receiverId, message }),
  
  // Mark conversation as read
  markAsRead: (userId: string) => api.put(`/messages/mark-read/${userId}`),
  
  // Get unread count
  getUnreadCount: () => api.get('/messages/unread-count'),
  
  // Get all teachers (for students)
  getTeachers: () => api.get('/messages/teachers'),
};

// Review API
export const reviewAPI = {
  // Create or update review
  createOrUpdate: async (data: {
    courseId: string;
    courseRating: number;
    courseReview?: string;
    teacherRating: number;
    teacherReview?: string;
  }) => {
    const response = await api.post('/reviews', data);
    return response.data;
  },

  // Get student's review for a course
  getByCourse: async (courseId: string) => {
    const response = await api.get(`/reviews/${courseId}`);
    return response.data;
  },

  // Get all reviews for a course
  getAllCourseReviews: async (courseId: string) => {
    const response = await api.get(`/reviews/course/${courseId}/all`);
    return response.data;
  },

  // Delete review
  delete: async (reviewId: string) => {
    const response = await api.delete(`/reviews/${reviewId}`);
    return response.data;
  },
};


