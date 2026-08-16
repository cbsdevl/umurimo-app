import { NavLink, useNavigate } from 'react-router-dom';
import { Home, PlusCircle, ClipboardList, Wallet, User, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const navItems = [
  { to: '/dashboard',         icon: Home,          label: 'Home',    end: true },
  { to: '/dashboard/submit',  icon: PlusCircle,    label: 'Submit' },
  { to: '/dashboard/tasks',   icon: ClipboardList, label: 'Tasks' },
  { to: '/dashboard/wallet',  icon: Wallet,        label: 'Wallet' },
  { to: '/dashboard/profile', icon: User,          label: 'Profile' },
];

export default function BottomNav() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  return (
    <nav className="bottom-nav">
      {navItems.map(({ to, icon: Icon, label, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <Icon size={21} />
          <span>{label}</span>
        </NavLink>
      ))}
      <button className="bottom-nav-item logout-btn" onClick={handleSignOut}>
        <LogOut size={21} />
        <span>Logout</span>
      </button>
    </nav>
  );
}
