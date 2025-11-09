# 💜 Niryah Education - Smart Role-Based Learning Platform

A comprehensive educational platform with **role-based access control** featuring separate dashboards and functionalities for Students, Teachers, and Admins.

## 🎯 Features

### 👨‍🎓 Student Features
- ✅ **Browse & Enroll** in courses (Free & Paid)
- ✅ **Track Progress** with visual progress bars
- ✅ **Watch Video Lessons** with completion tracking
- ✅ **Take Quizzes** and view results
- ✅ **Earn Certificates** upon course completion
- ✅ **Payment Integration** (Mock UPI/Card payments)
- ✅ **Learning Streak** tracking
- ✅ **Course Recommendations**

### 👨‍🏫 Teacher Features
- ✅ **Create & Manage Courses** with full CRUD
- ✅ **Upload Video Lessons** and materials
- ✅ **Track Student Progress** with analytics
- ✅ **Create Assignments & Quizzes**
- ✅ **Grade Submissions**
- ✅ **Schedule Live Classes**
- ✅ **View Student Analytics**
- ✅ **Course Performance Metrics**

### 👑 Admin Features
- ✅ **Platform Analytics Dashboard** with charts
- ✅ **Manage Teachers** (Add/Remove/View)
- ✅ **Manage Students** with enrollment tracking
- ✅ **Monitor All Courses**
- ✅ **Generate Reports** (Revenue, Performance, Analytics)
- ✅ **View Revenue Trends**
- ✅ **Top Performing Courses**
- ✅ **User Management**

## 🏗️ Architecture

### Tech Stack (Frontend Only)
- **React** with TypeScript
- **Tailwind CSS** for styling
- **shadcn/ui** component library
- **Recharts** for data visualization
- **Lucide React** for icons
- **Context API** for state management

### Project Structure
```
/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui components
│   ├── CourseCard.tsx  # Course display card
│   ├── StatsCard.tsx   # Statistics card
│   ├── Navbar.tsx      # Top navigation
│   └── Sidebar.tsx     # Side navigation
├── context/            # React Context providers
│   ├── AuthContext.tsx     # Authentication
│   └── NavigationContext.tsx # Page routing
├── data/               # Mock data
│   └── mockData.ts     # All mock entities
├── pages/              # Page components
│   ├── student/        # Student pages
│   ├── teacher/        # Teacher pages
│   ├── admin/          # Admin pages
│   ├── Login.tsx       # Authentication
│   └── Settings.tsx    # Shared settings
├── types/              # TypeScript types
│   └── index.ts
└── App.tsx             # Main app with routing
```

## 🎨 Design System

### Colors
- **Primary**: Blue (#3b82f6)
- **Secondary**: Purple (#8b5cf6)
- **Success**: Green (#10b981)
- **Warning**: Orange (#f59e0b)
- **Gradients**: Blue to Purple

### Typography
- Clean, modern, professional
- Default system fonts
- Responsive sizing

## 🚀 Getting Started

### Demo Access
Use the quick login buttons on the login page:

**Student Account:**
- Email: `kavya@example.com`
- Role: Student

**Teacher Account:**
- Email: `amit@example.com`
- Role: Teacher

**Admin Account:**
- Email: `admin@niryah.com`
- Role: Admin

### Navigation
- Use the sidebar to navigate between pages
- Click on courses to view details
- Use the top navbar for profile access and notifications

## 📊 Mock Data

The application includes comprehensive mock data:
- **6 Courses** (Mix of free and paid)
- **3 Students** with enrollments
- **2 Teachers** with courses
- **1 Admin** account
- **Quizzes, Lessons, Payments**

## 🎓 User Journeys

### Student Journey
1. **Login** → View personalized dashboard
2. **Browse Courses** → Filter by category/type
3. **Enroll** → Free courses instant, Paid courses via payment
4. **Learn** → Watch videos, complete lessons
5. **Certificates** → Earn and download certificates

### Teacher Journey
1. **Login** → View teaching dashboard
2. **Create Course** → Add title, description, pricing
3. **Add Content** → Upload lessons and materials
4. **Track Students** → Monitor progress and engagement
5. **Manage** → Grade assignments, schedule classes

### Admin Journey
1. **Login** → View platform overview
2. **Analytics** → Monitor revenue and growth
3. **Manage Users** → Add teachers, view students
4. **Reports** → Generate and download reports
5. **Monitor** → Track course performance

## 📈 Analytics & Reports

### Charts Included
- **Line Charts**: Revenue trends, engagement
- **Bar Charts**: Course enrollments, performance
- **Area Charts**: Student growth
- **Pie Charts**: Category distribution

### Reports Available
- Revenue Report
- Student Enrollment Report
- Course Performance Report
- Teacher Performance Report

## 🔐 Security Features (UI)

- Role-based access control
- Protected routes
- Session management
- Password change functionality
- Two-factor authentication UI

## 💳 Payment Features (Mock)

- UPI Payment (PhonePe, Google Pay, Paytm)
- Credit/Debit Card
- Order summary
- Receipt generation
- Payment confirmation

## 📱 Responsive Design

Fully responsive across:
- 📱 Mobile (320px+)
- 📱 Tablet (768px+)
- 💻 Desktop (1024px+)
- 🖥️ Large Desktop (1440px+)

## 🎯 Key Features

### For Students
- Progress tracking with visual indicators
- Learning streak gamification
- Certificate showcase
- Course recommendations
- Payment history

### For Teachers
- Student analytics dashboard
- Course creation wizard
- Assignment grading system
- Live class scheduling
- Performance metrics

### For Admins
- Platform-wide analytics
- User management system
- Revenue tracking
- Report generation
- Course oversight

## 🌟 UI Highlights

- **Modern Educational Design**: Clean, professional interface
- **Intuitive Navigation**: Easy-to-use sidebar and navbar
- **Interactive Elements**: Hover effects, smooth transitions
- **Data Visualization**: Beautiful charts and graphs
- **Responsive Tables**: Mobile-friendly data tables
- **Toast Notifications**: Real-time feedback
- **Modal Dialogs**: Context-aware popups
- **Progress Indicators**: Visual learning progress

## 📝 Notes

This is a **frontend-only demo** with:
- Mock authentication
- Mock data (no real backend)
- UI-only file uploads
- Simulated payments
- Static analytics

Perfect for:
- Prototyping
- UI/UX demonstrations
- Frontend development showcase
- Design presentations

## 🔮 Future Enhancements (If Backend Added)

- Real Supabase integration
- Actual file storage
- Real-time video streaming
- Live chat support
- Email notifications
- Payment gateway integration
- Advanced analytics
- Mobile apps

---

**Built with ❤️ for Kavya**

*Niryah Education - Empowering Learning Through Technology*
