import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ProtectedRoute, RoleRoute, GuestRoute } from './routes/ProtectedRoute';

// Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentsPage from './pages/admin/StudentsPage';
import FacultyPage from './pages/admin/FacultyPage';
import DepartmentsPage from './pages/admin/DepartmentsPage';
import SubjectsPage from './pages/admin/SubjectsPage';
import TimetablePage from './pages/admin/TimetablePage';
import AnalyticsPage from './pages/admin/AnalyticsPage';
import ReportsPage from './pages/admin/ReportsPage';

// Faculty
import FacultyDashboard from './pages/faculty/FacultyDashboard';
import SessionPage from './pages/faculty/SessionPage';
import PastSessionsPage from './pages/faculty/PastSessionsPage';
import SessionDetailPage from './pages/faculty/SessionDetailPage';
import LeavesReviewPage from './pages/faculty/LeavesReviewPage';

// Student
import StudentDashboard from './pages/student/StudentDashboard';
import QRScannerPage from './pages/student/QRScannerPage';
import AttendanceHistoryPage from './pages/student/AttendanceHistoryPage';
import LeaveApplicationPage from './pages/student/LeaveApplicationPage';
import StudentSubjectsPage from './pages/student/SubjectsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: { fontSize: '14px', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.07)' },
              success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            }}
          />
          <Routes>
            {/* Public */}
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              {/* Admin routes */}
              <Route element={<RoleRoute role="admin" />}>
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/students" element={<StudentsPage />} />
                <Route path="/admin/faculty" element={<FacultyPage />} />
                <Route path="/admin/departments" element={<DepartmentsPage />} />
                <Route path="/admin/subjects" element={<SubjectsPage />} />
                <Route path="/admin/timetable" element={<TimetablePage />} />
                <Route path="/admin/analytics" element={<AnalyticsPage />} />
                <Route path="/admin/reports" element={<ReportsPage />} />
                <Route path="/admin/leaves" element={<LeavesReviewPage />} />
              </Route>

              {/* Faculty routes */}
              <Route element={<RoleRoute role="faculty" />}>
                <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
                <Route path="/faculty/session" element={<SessionPage />} />
                <Route path="/faculty/sessions" element={<PastSessionsPage />} />
                <Route path="/faculty/sessions/:sessionId" element={<SessionDetailPage />} />
                <Route path="/faculty/leaves" element={<LeavesReviewPage />} />
                <Route path="/faculty/analytics" element={<AnalyticsPage />} />
                <Route path="/faculty/reports" element={<ReportsPage />} />
              </Route>

              {/* Student routes */}
              <Route element={<RoleRoute role="student" />}>
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/student/scan" element={<QRScannerPage />} />
                <Route path="/student/attendance" element={<AttendanceHistoryPage />} />
                <Route path="/student/subjects" element={<StudentSubjectsPage />} />
                <Route path="/student/leave" element={<LeaveApplicationPage />} />
              </Route>
            </Route>

            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
