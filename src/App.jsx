import { Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "@/pages/LandingPages";
import LoginPage from "@/pages/LoginPages";
import RegisterPage from "@/pages/RegistrationPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import NotFoundPage from "@/pages/NotFoundPage";

import ProtectedRoute from "@/components/ProtectedRoute";
import AppLayout from "@/components/layout/AppLayout";
import DashboardPage from "@/pages/DashboardPage";
import TasksPage from "@/pages/TasksPage";
import CreateTaskPage from "@/pages/CreateTaskPage";
import TaskDetailsPage from "@/pages/TaskDetailsPage";
import EditTaskPage from "@/pages/EditTaskPage";
import UsersPage from "@/pages/UsersPage";
import UserFormPage from "@/pages/UserFormPage";

function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      {/* Protected: all pages share the sidebar and top bar */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />

          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/tasks/new" element={<CreateTaskPage />} />
          <Route path="/tasks/:id" element={<TaskDetailsPage />} />
          <Route path="/tasks/:id/edit" element={<EditTaskPage />} />

          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/new" element={<UserFormPage mode="create" />} />
          <Route path="/users/:id/edit" element={<UserFormPage mode="edit" />} />

          {/* Old links keep working */}
          <Route path="/create-task" element={<Navigate to="/tasks/new" replace />} />
          <Route path="/employees" element={<Navigate to="/users" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App;
