import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, ClipboardCheck, PlayCircle,
  Wallet, LogOut, Menu, X, Shield, Sun, Moon
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

const NAV = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/creators', icon: Users, label: 'Creators' },
  { to: '/admin/submissions', icon: ClipboardCheck, label: 'Submissions' },
  { to: '/admin/channels', icon: PlayCircle, label: 'Channels' },
  { to: '/admin/payouts', icon: Wallet, label: 'Payouts' },
];

export default function AdminLayout() {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  const initials = profile?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'A';

  const sidebar = (
    <div className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark"><span>U</span></div>
        <div className="sidebar-logo-text">
          <h1>Umurimo</h1>
          <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Shield size={9} /> Admin Portal</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section">Management</div>
        {NAV.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon size={17} /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button onClick={toggleTheme} className="sidebar-link" style={{ marginBottom: '4px' }}>
          {theme === 'dark' ? <><Sun size={17} /> Light Mode</> : <><Moon size={17} /> Dark Mode</>}
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '8px', background: 'rgba(26,58,140,0.06)', marginBottom: '6px' }}>
          <div className="avatar avatar-sm">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '12px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile?.full_name}</div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '1px' }}>Administrator</div>
          </div>
        </div>
        <button onClick={handleSignOut} className="sidebar-link" style={{ color: 'var(--danger)', border: 'none', background: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>
          <LogOut size={17} /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="app-shell">
      {sidebar}

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 199, backdropFilter: 'blur(2px)' }}
        />
      )}

      <div className="admin-content">
        {/* Mobile top bar */}
        <div className="topbar mobile-topbar" style={{ display: 'flex' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', padding: '4px' }}
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <span style={{ fontWeight: 800, fontSize: '16px', color: 'var(--navy)' }}>Umurimo Admin</span>
          </div>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        <div className="admin-page">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
