export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phoneNumber?: string;
  bio?: string;
  isEmailVerified?: boolean;
  isActive?: boolean;
  createdAt: string;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  teacherId: string;
  teacherName: string;
  type: 'paid' | 'free';
  price?: number;
  thumbnail: string;
  duration: string;
  lessons: number;
  students: number;
  rating: number;
  category: string;
  createdAt: string;
}

export interface Enrollment {
  id: string;
  studentId: string;
  courseId: string;
  progress: number;
  paymentStatus: 'pending' | 'paid';
  certificateUrl?: string;
  enrolledAt: string;
  lastAccessed: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  questions: QuizQuestion[];
  deadline: string;
  duration: number; // in minutes
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
}

export interface QuizSubmission {
  id: string;
  studentId: string;
  quizId: string;
  answers: number[];
  score: number;
  submittedAt: string;
}

export interface Payment {
  id: string;
  studentId: string;
  courseId: string;
  amount: number;
  paymentDate: string;
  receiptUrl: string;
  status: 'completed' | 'pending' | 'failed';
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  duration: string;
  videoUrl: string;
  completed?: boolean;
}
