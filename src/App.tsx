import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import EmployerDashboard from './pages/EmployerDashboard';
import CandidateDashboard from './pages/CandidateDashboard';
import PostJob from './pages/PostJob';
import ApplyToJob from './pages/ApplyToJob';
import ViewJob from './pages/ViewJob';
import ViewApplications from './pages/ViewApplications';

// Protected Route Component
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: ('employer' | 'candidate')[];
}> = ({ children, allowedRoles }) => {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user || !profile) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Dashboard Router Component
const DashboardRouter: React.FC = () => {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (profile?.role === 'employer') {
    return <EmployerDashboard />;
  } else if (profile?.role === 'candidate') {
    return <CandidateDashboard />;
  }

  return <Navigate to="/login" replace />;
};

// Public Route Component (redirects to dashboard if already logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/signup"
        element={
          <PublicRoute>
            <Signup />
          </PublicRoute>
        }
      />

      {/* Protected Routes - All Users */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardRouter />
          </ProtectedRoute>
        }
      />

      {/* Protected Routes - Employer Only */}
      <Route
        path="/jobs/new"
        element={
          <ProtectedRoute allowedRoles={['employer']}>
            <PostJob />
          </ProtectedRoute>
        }
      />
      <Route
        path="/jobs/:jobId/applications"
        element={
          <ProtectedRoute allowedRoles={['employer']}>
            <ViewApplications />
          </ProtectedRoute>
        }
      />

      {/* Protected Routes - Candidate Only */}
      <Route
        path="/jobs/:jobId/view"
        element={
          <ProtectedRoute allowedRoles={['candidate']}>
            <ViewJob />
          </ProtectedRoute>
        }
      />
      <Route
        path="/jobs/:jobId/apply"
        element={
          <ProtectedRoute allowedRoles={['candidate']}>
            <ApplyToJob />
          </ProtectedRoute>
        }
      />

      {/* Employer can also view their own job details */}
      <Route
        path="/jobs/:jobId"
        element={
          <ProtectedRoute allowedRoles={['employer']}>
            <ViewJob />
          </ProtectedRoute>
        }
      />

      {/* Default Route */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
};

export default App;
