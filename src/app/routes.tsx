import { createBrowserRouter } from "react-router";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import TeacherDashboard from "./pages/TeacherDashboard";
import UploadVideo from "./pages/UploadVideo";
import StudentAnalytics from "./pages/StudentAnalytics";
import TeacherStudentDetail from "./pages/TeacherStudentDetail";
import ProtectedRoute from "../components/ProtectedRoute";

export const router = createBrowserRouter([
  { path: "/", Component: Login },
  { path: "/register", Component: Register },
  {
    path: "/dashboard",
    element: (
      <ProtectedRoute requiredRole="student">
        <Dashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/profile",
    element: (
      <ProtectedRoute requiredRole="student">
        <Profile />
      </ProtectedRoute>
    ),
  },
  {
    path: "/teacher/dashboard",
    element: (
      <ProtectedRoute requiredRole="teacher">
        <TeacherDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: "/teacher/upload",
    element: (
      <ProtectedRoute requiredRole="teacher">
        <UploadVideo />
      </ProtectedRoute>
    ),
  },
  {
    path: "/teacher/students",
    element: (
      <ProtectedRoute requiredRole="teacher">
        <StudentAnalytics />
      </ProtectedRoute>
    ),
  },
  {
    path: "/teacher/students/:studentId",
    element: (
      <ProtectedRoute requiredRole="teacher">
        <TeacherStudentDetail />
      </ProtectedRoute>
    ),
  },
]);