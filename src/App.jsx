import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';

// Public pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';

// Creator pages
import CreatorLayout from './pages/creator/CreatorLayout';
import Dashboard from './pages/creator/Dashboard';
import SubmitTask from './pages/creator/SubmitTask';
import Tasks from './pages/creator/Tasks';
import Wallet from './pages/creator/Wallet';
import Profile from './pages/creator/Profile';

// Admin pages
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminCreators from './pages/admin/AdminCreators';
import AdminSubmissions from './pages/admin/AdminSubmissions';
import AdminChannels from './pages/admin/AdminChannels';
import AdminPayouts from './pages/admin/AdminPayouts';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                background: 'var(--bg-surface, #ffffff)',
                color: 'var(--text-primary, #0d1b3e)',
                border: '1px solid var(--border, #e0e6f0)',
                borderRadius: '10px',
                fontSize: '13px',
                fontFamily: 'Inter, sans-serif',
                boxShadow: '0 4px 20px rgba(0,0,0,0.12)',
              },
              success: { iconTheme: { primary: '#1d7a3a', secondary: '#fff' } },
              error: { iconTheme: { primary: '#c0392b', secondary: '#fff' } },
          }}
        />

        <Routes>
          {/* Public */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Creator Portal */}
          <Route path="/dashboard" element={
            <ProtectedRoute role="creator">
              <CreatorLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="submit" element={<SubmitTask />} />
            <Route path="tasks" element={<Tasks />} />
            <Route path="wallet" element={<Wallet />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          {/* Admin Portal */}
          <Route path="/admin" element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }>
            <Route index element={<AdminDashboard />} />
            <Route path="creators" element={<AdminCreators />} />
            <Route path="submissions" element={<AdminSubmissions />} />
            <Route path="channels" element={<AdminChannels />} />
            <Route path="payouts" element={<AdminPayouts />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
