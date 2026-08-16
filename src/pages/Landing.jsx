import { Link } from 'react-router-dom';
import { ArrowRight, Star, Sun, Moon } from 'lucide-react';
import { LEVELS, formatRwf } from '../utils/earnings';
import { useTheme } from '../contexts/ThemeContext';

const features = [
  { icon: '🎬', title: 'Create & Earn', desc: 'Upload YouTube videos daily and earn real money in RWF for every approved submission.', bg: 'rgba(26,58,140,0.07)' },
  { icon: '📈', title: '5 Earning Levels', desc: 'Start at Level 1 and get promoted as your performance grows — up to 500,000 RWF/month.', bg: 'rgba(245,194,0,0.08)' },
  { icon: '💰', title: 'Personal Wallet', desc: 'Track every earned franc in your wallet with full transaction history and payout requests.', bg: 'rgba(29,122,58,0.07)' },
  { icon: '✅', title: 'Content Verified', desc: 'Every submission is verified for authenticity to ensure fair earnings for all creators.', bg: 'rgba(26,58,140,0.07)' },
];

const levelColors = {
  1: { border: 'rgba(26,58,140,0.3)',  text: '#1a3a8c', bg: 'rgba(26,58,140,0.05)' },
  2: { border: 'rgba(245,194,0,0.4)',  text: '#b38a00', bg: 'rgba(245,194,0,0.06)' },
  3: { border: 'rgba(29,122,58,0.35)', text: '#1d7a3a', bg: 'rgba(29,122,58,0.05)' },
  4: { border: 'rgba(245,194,0,0.4)',  text: '#b38a00', bg: 'rgba(245,194,0,0.06)' },
  5: { border: 'rgba(26,58,140,0.3)',  text: '#1a3a8c', bg: 'rgba(26,58,140,0.05)' },
};

export default function Landing() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', transition: 'background 0.3s' }}>

      {/* NAV */}
      <nav className="landing-nav">
        <div className="landing-brand">
          <div className="landing-brand-mark"><span>U</span></div>
          <div>
            <div className="landing-brand-name">Umurimo</div>
            <div className="landing-brand-sub">Collective Hub Ltd</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button className="theme-toggle" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <Link to="/login"    className="btn btn-ghost btn-sm">Login</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
        </div>
      </nav>

      {/* HERO */}
      <section className="landing-hero">
        <div className="landing-eyebrow">
          <Star size={12} /> Rwanda's Content Creator Platform
        </div>

        <h1 className="landing-title">
          <span className="highlight">Create Content.</span><br />
          Earn in <span className="gold">RWF.</span>
        </h1>

        <p className="landing-subtitle">
          Join Umurimo Collective Hub and turn your YouTube content into real income.
          Submit daily tasks, get verified, and earn up to{' '}
          <strong style={{ color: 'var(--navy)' }}>500,000 RWF/month</strong>.
        </p>

        <div className="landing-actions">
          <Link to="/register" className="btn btn-primary btn-lg">
            Start Earning <ArrowRight size={17} />
          </Link>
          <Link to="/login" className="btn btn-ghost btn-lg">Sign In</Link>
        </div>

        {/* Feature cards */}
        <div className="features-grid">
          {features.map((f, i) => (
            <div key={i} className="feature-card">
              <div className="feature-icon" style={{ background: f.bg }}>{f.icon}</div>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* LEVELS SECTION */}
      <section style={{ padding: '40px 24px 60px', maxWidth: '860px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div className="section-title" style={{ marginBottom: '6px' }}>Earning Levels</div>
          <h2 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)' }}>Performance-Based Promotions</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px' }}>
            Admin assigns your level based on consistency and quality. You start at Level 1 automatically.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {Object.entries(LEVELS).map(([lvl, info]) => {
            const c = levelColors[lvl] || levelColors[1];
            return (
              <div key={lvl} className="card card-padded" style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                flexWrap: 'wrap', gap: '12px',
                borderColor: c.border,
                background: c.bg,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div style={{
                    width: '42px', height: '42px', borderRadius: '10px',
                    background: c.bg, border: `1px solid ${c.border}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '16px', fontWeight: 900, color: c.text,
                  }}>L{lvl}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>{info.label}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      {info.channels} channel{info.channels > 1 ? 's' : ''} · {info.videosPerDay} videos/day
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, fontSize: '16px', color: c.text }}>{formatRwf(info.monthlyRwf)}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>per month</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section style={{
        textAlign: 'center', padding: '48px 24px 64px',
        background: 'var(--bg-surface)',
        borderTop: '1px solid var(--border)',
      }}>
        <h2 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>
          Ready to Start Earning?
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', fontSize: '14px' }}>
          Create your account, upload your A2 certificate, and start your journey.
        </p>
        <Link to="/register" className="btn btn-primary btn-lg">
          Create Free Account <ArrowRight size={17} />
        </Link>
      </section>

      {/* Footer */}
      <footer style={{
        textAlign: 'center', padding: '18px 24px',
        borderTop: '1px solid var(--border)',
        color: 'var(--text-muted)', fontSize: '12px',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px',
        flexWrap: 'wrap',
      }}>
        <span>© 2026 Umurimo Collective Hub Ltd</span>
        <span style={{ opacity: 0.4 }}>·</span>
        <span>Made for Rwandan Content Creators</span>
      </footer>
    </div>
  );
}
