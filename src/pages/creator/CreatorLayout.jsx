import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, PlusCircle, ClipboardList,
  Wallet, User, LogOut, Sun, Moon, Menu, X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import LevelBadge from '../../components/LevelBadge';
import BottomNav from '../../components/BottomNav';

const NAV = [
  { to: '/dashboard',         icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/dashboard/submit',  icon: PlusCircle,      label: 'Submit Task' },
  { to: '/dashboard/tasks',   icon: ClipboardList,   label: 'My Tasks' },
  { to: '/dashboard/wallet',  icon: Wallet,          label: 'Wallet' },
  { to: '/dashboard/profile', icon: User,            label: 'Profile' },
];

export default function CreatorLayout() {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  const initials = profile?.full_name
    ?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div className="app-shell">

      {/* ── SIDEBAR ── */}
      <aside className={`creator-sidebar ${sidebarOpen ? 'open' : ''}`}>

        {/* Logo */}
        <div className="sidebar-logo">
          <img
            src="/logo.svg"
            alt="Umurimo Logo"
            style={{ width: '36px', height: '36px', objectFit: 'contain', flexShrink: 0 }}
          />
          <div className="sidebar-logo-text">
            <h1>Umurimo</h1>
            <p>Collective Hub Ltd</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav" style={{ flex: 1 }}>
          <div className="sidebar-section">Menu</div>
          {NAV.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <button onClick={toggleTheme} className="sidebar-link" style={{ marginBottom: '6px' }}>
            {theme === 'dark' ? <><Sun size={16} /> Light Mode</> : <><Moon size={16} /> Dark Mode</>}
          </button>

          <div style={{
            display: 'flex', alignItems: 'center', gap: '10px',
            padding: '9px 12px', borderRadius: '8px',
            background: 'rgba(26,58,140,0.06)', marginBottom: '6px',
          }}>
            <div className="avatar avatar-sm">{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {profile?.full_name}
              </div>
              <div style={{ marginTop: '2px' }}>
                <LevelBadge level={profile?.level || 1} size="sm" />
              </div>
            </div>
          </div>

          <button onClick={handleSignOut} className="sidebar-link" style={{ color: 'var(--danger)' }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile overlay (only shows when sidebar is open on mobile) */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: 'fixed', inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 299,
            backdropFilter: 'blur(2px)',
          }}
        />
      )}

      {/* ── MAIN CONTENT ── */}
      <div className="creator-content">

        {/* Mobile top bar — only shows on small screens */}
        <div className="topbar mobile-topbar" style={{ display: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => setSidebarOpen(s => !s)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', padding: '4px' }}
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <img src="/logo.svg" alt="Umurimo" style={{ width: '26px', height: '26px', objectFit: 'contain' }} />
            <span style={{ fontWeight: 800, fontSize: '15px', color: 'var(--text-primary)' }}>Umurimo</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button className="theme-toggle" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <div className="avatar avatar-sm">{initials}</div>
          </div>
        </div>

        {/* Page content */}
        <div className="page-content">
          <Outlet />
        </div>
      </div>

      {/* Mobile bottom nav */}
      <BottomNav />
    </div>
  );
}
