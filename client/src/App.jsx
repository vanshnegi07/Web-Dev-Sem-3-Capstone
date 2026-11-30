import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';

import { StudentDashboard } from './pages/StudentDashboard';
import { ExamInstructionsPage } from './pages/ExamInstructionsPage';
import { LiveExamPage } from './pages/LiveExamPage';
import { SubmissionConfirmationPage } from './pages/SubmissionConfirmationPage';
import { ResultDetailPage } from './pages/ResultDetailPage';
import { StudentHistoryPage } from './pages/StudentHistoryPage';

import { TeacherDashboard } from './pages/TeacherDashboard';
import { QuestionBankPage } from './pages/QuestionBankPage';
import { QuestionFormPage } from './pages/QuestionFormPage';
import { ExamBuilderPage } from './pages/ExamBuilderPage';
import { EvaluationQueuePage } from './pages/EvaluationQueuePage';
import { AttemptEvaluationPage } from './pages/AttemptEvaluationPage';
import { TeacherReportsPage } from './pages/TeacherReportsPage';

import { AdminDashboard } from './pages/AdminDashboard';
import { AdminUsersClassesPage } from './pages/AdminUsersClassesPage';
import { AdminAuditLogPage } from './pages/AdminAuditLogPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Shared Protected */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Student Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute roles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/history"
              element={
                <ProtectedRoute roles={['student']}>
                  <StudentHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/exams/:id/instructions"
              element={
                <ProtectedRoute roles={['student']}>
                  <ExamInstructionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/exams/:id/attempt"
              element={
                <ProtectedRoute roles={['student']}>
                  <LiveExamPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/attempts/:attemptId/submitted"
              element={
                <ProtectedRoute roles={['student']}>
                  <SubmissionConfirmationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/attempts/:attemptId/result"
              element={
                <ProtectedRoute roles={['student', 'teacher', 'admin']}>
                  <ResultDetailPage />
                </ProtectedRoute>
              }
            />

            {/* Teacher & Admin Assessment Routes */}
            <Route
              path="/teacher"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <TeacherDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/questions"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <QuestionBankPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/questions/new"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <QuestionFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/questions/:id/edit"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <QuestionFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/exams/new"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <ExamBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/exams/:id/edit"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <ExamBuilderPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/evaluations"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <EvaluationQueuePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/attempts/:attemptId/evaluate"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <AttemptEvaluationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teacher/reports"
              element={
                <ProtectedRoute roles={['teacher', 'admin']}>
                  <TeacherReportsPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminUsersClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute roles={['admin']}>
                  <AdminAuditLogPage />
                </ProtectedRoute>
              }
            />

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
