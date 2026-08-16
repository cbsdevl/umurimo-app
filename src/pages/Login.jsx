import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, LogIn, Sun, Moon } from 'lucide-react';
import { supabase } from '../supabase';
import { useTheme } from '../contexts/ThemeContext';
import toast from 'react-hot-toast';

export default function Login() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    if (!email || !password) { toast.error('Please fill in all fields'); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { data: profile } = await supabase
        .from('profiles').select('role').eq('id', data.user.id).single();
      toast.success('Welcome back!');
      navigate(profile?.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', transition: 'background 0.3s' }}>
      {/* Mini nav */}
      <div className="auth-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="landing-brand-mark" style={{ width: '28px', height: '28px', borderRadius: '7px' }}>
            <span style={{ fontSize: '11px' }}>U</span>
          </div>
          <span style={{ fontWeight: 800, fontSize: '14px', color: 'var(--text-primary)' }}>Umurimo</span>
        </div>
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>

      <div className="auth-wrapper" style={{ paddingTop: '80px' }}>
        <div className="auth-card">
          <div className="auth-logo">
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              background: 'var(--navy)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', margin: '0 auto 14px',
            }}>
              <span style={{ fontSize: '20px', fontWeight: 900, color: 'var(--gold)' }}>U</span>
            </div>
            <h1>Welcome Back</h1>
            <p>Sign in to your Umurimo account</p>
          </div>

          <form className="auth-form" onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="input-wrap">
                <Mail size={15} className="input-icon" />
                <input id="login-email" type="email" className="form-input"
                  placeholder="you@example.com" value={email}
                  onChange={e => setEmail(e.target.value)} autoComplete="email" />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-wrap" style={{ position: 'relative' }}>
                <Lock size={15} className="input-icon" />
                <input id="login-password" type={showPw ? 'text' : 'password'}
                  className="form-input" placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                  autoComplete="current-password" style={{ paddingRight: '42px' }} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{
                  position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)', display: 'flex',
                }}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button id="login-submit" type="submit" className="btn btn-primary btn-full"
              disabled={loading} style={{ marginTop: '6px', padding: '12px' }}>
              {loading ? 'Signing in...' : <><LogIn size={16} /> Sign In</>}
            </button>
          </form>

          <div className="auth-link-row" style={{ marginTop: '16px' }}>
            Don't have an account? <Link to="/register">Create one</Link>
          </div>
          <div className="auth-link-row">
            <Link to="/" style={{ color: 'var(--text-muted)', fontSize: '12px' }}>← Back to home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
