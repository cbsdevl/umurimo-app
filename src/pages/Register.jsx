import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Phone, Eye, EyeOff, UserPlus, Sun, Moon } from 'lucide-react';
import { supabase } from '../supabase';
import { useTheme } from '../contexts/ThemeContext';
import toast from 'react-hot-toast';

export default function Register() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);

  function set(field) { return e => setForm(prev => ({ ...prev, [field]: e.target.value })); }

  async function handleRegister(e) {
    e.preventDefault();
    const { fullName, email, phone, password, confirmPassword } = form;
    if (!fullName || !email || !password) { toast.error('Please fill in all required fields'); return; }
    if (password !== confirmPassword) { toast.error('Passwords do not match'); return; }
    if (password.length < 6) { toast.error('Password must be at least 6 characters'); return; }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: fullName, phone: phone || '' } },
      });
      if (error) throw error;
      if (data.session) {
        toast.success('Welcome to Umurimo! 🎉');
        navigate('/dashboard');
      } else {
        toast.success('Account created! Check your email to verify, then log in.');
        navigate('/login');
      }
    } catch (err) {
      toast.error(err.message || 'Registration failed');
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

      <div className="auth-wrapper" style={{ paddingTop: '80px', paddingBottom: '40px' }}>
        <div className="auth-card">
          <div className="auth-logo">
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px',
              background: 'var(--navy)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', margin: '0 auto 14px',
            }}>
              <span style={{ fontSize: '20px', fontWeight: 900, color: 'var(--gold)' }}>U</span>
            </div>
            <h1>Create Account</h1>
            <p>Join Umurimo — starts at Level 1</p>
          </div>

          <form className="auth-form" onSubmit={handleRegister}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <div className="input-wrap">
                <User size={15} className="input-icon" />
                <input id="reg-name" type="text" className="form-input"
                  placeholder="Amahoro Jean-Pierre" value={form.fullName} onChange={set('fullName')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <div className="input-wrap">
                <Mail size={15} className="input-icon" />
                <input id="reg-email" type="email" className="form-input"
                  placeholder="you@example.com" value={form.email} onChange={set('email')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <div className="input-wrap">
                <Phone size={15} className="input-icon" />
                <input id="reg-phone" type="tel" className="form-input"
                  placeholder="+250 7XX XXX XXX" value={form.phone} onChange={set('phone')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <div className="input-wrap" style={{ position: 'relative' }}>
                <Lock size={15} className="input-icon" />
                <input id="reg-password" type={showPw ? 'text' : 'password'} className="form-input"
                  placeholder="Min. 6 characters" value={form.password} onChange={set('password')}
                  style={{ paddingRight: '42px' }} />
                <button type="button" onClick={() => setShowPw(!showPw)} style={{
                  position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: 'var(--text-muted)', display: 'flex',
                }}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <div className="input-wrap">
                <Lock size={15} className="input-icon" />
                <input id="reg-confirm-password" type="password" className="form-input"
                  placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} />
              </div>
            </div>

            {/* Level notice */}
            <div style={{
              background: 'rgba(26,58,140,0.06)', border: '1px solid rgba(26,58,140,0.15)',
              borderRadius: '8px', padding: '11px 13px',
              fontSize: '12px', color: 'var(--text-secondary)',
              display: 'flex', gap: '8px', alignItems: 'flex-start',
            }}>
              <span style={{ fontSize: '14px', lineHeight: 1 }}>🎯</span>
              <span>
                You'll start at <strong style={{ color: 'var(--navy)' }}>Level 1</strong> — 100,000 RWF/month potential.
                Upload your A2 certificate after registration to activate your account.
              </span>
            </div>

            <button id="reg-submit" type="submit" className="btn btn-primary btn-full"
              disabled={loading} style={{ padding: '12px' }}>
              {loading ? 'Creating account...' : <><UserPlus size={16} /> Create Account</>}
            </button>
          </form>

          <div className="auth-link-row" style={{ marginTop: '14px' }}>
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
