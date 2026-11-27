import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Spinner from './components/Spinner';
import { homePath, useAuth } from './context/AuthContext';
import AdminDashboard from './pages/AdminDashboard';
import AdminExams from './pages/AdminExams';
import ExamAttempt from './pages/ExamAttempt';
import ExamForm from './pages/ExamForm';
import ExamQuestions from './pages/ExamQuestions';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Register from './pages/Register';
import ResultDetail from './pages/ResultDetail';
import Results from './pages/Results';
import StudentDashboard from './pages/StudentDashboard';

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return <Navigate to={user ? homePath(user) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute role="admin" />}>
        <Route element={<Layout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/exams" element={<AdminExams />} />
          <Route path="/admin/exams/new" element={<ExamForm />} />
          <Route path="/admin/exams/:id/edit" element={<ExamForm />} />
          <Route path="/admin/exams/:id/questions" element={<ExamQuestions />} />
          <Route path="/admin/results" element={<Results />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="student" />}>
        <Route element={<Layout />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/results" element={<Results />} />
        </Route>
        <Route path="/student/exams/:examId/attempt" element={<ExamAttempt />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/results/:id" element={<ResultDetail />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
