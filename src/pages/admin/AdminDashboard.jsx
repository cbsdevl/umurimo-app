import { useEffect, useState } from 'react';
import { Users, ClipboardList, CheckCircle, Clock, Wallet, TrendingUp, AlertCircle } from 'lucide-react';
import { supabase } from '../../supabase';
import { formatRwf } from '../../utils/earnings';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalCreators: 0,
    pendingSubmissions: 0,
    approvedToday: 0,
    totalPaidOut: 0,
    pendingCertificates: 0,
    totalSubmissions: 0,
  });
  const [recentSubmissions, setRecentSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    fetchRecent();
  }, []);

  async function fetchStats() {
    const today = new Date().toISOString().split('T')[0];

    const [
      { count: totalCreators },
      { count: pendingSubmissions },
      { count: approvedToday },
      { count: pendingCertificates },
      { count: totalSubmissions },
      { data: payoutData },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'creator'),
      supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('tasks').select('*', { count: 'exact', head: true }).eq('status', 'approved').gte('reviewed_at', today + 'T00:00:00'),
      supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('certificate_status', 'pending').not('a2_certificate_url', 'is', null),
      supabase.from('tasks').select('*', { count: 'exact', head: true }),
      supabase.from('wallet_transactions').select('amount').eq('type', 'credit'),
    ]);

    const totalPaidOut = (payoutData || []).reduce((s, t) => s + (t.amount || 0), 0);

    setStats({
      totalCreators: totalCreators || 0,
      pendingSubmissions: pendingSubmissions || 0,
      approvedToday: approvedToday || 0,
      totalPaidOut,
      pendingCertificates: pendingCertificates || 0,
      totalSubmissions: totalSubmissions || 0,
    });
    setLoading(false);
  }

  async function fetchRecent() {
    const { data } = await supabase
      .from('tasks')
      .select('*, profiles(full_name)')
      .eq('status', 'pending')
      .order('submitted_at', { ascending: false })
      .limit(5);
    setRecentSubmissions(data || []);
  }

  const statCards = [
    { icon: Users, label: 'Total Creators', value: stats.totalCreators, color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
    { icon: Clock, label: 'Pending Reviews', value: stats.pendingSubmissions, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
    { icon: CheckCircle, label: 'Approved Today', value: stats.approvedToday, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
    { icon: Wallet, label: 'Total Paid Out', value: formatRwf(stats.totalPaidOut), color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
    { icon: AlertCircle, label: 'Pending Certs', value: stats.pendingCertificates, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
    { icon: ClipboardList, label: 'Total Submissions', value: stats.totalSubmissions, color: '#06b6d4', bg: 'rgba(6,182,212,0.1)' },
  ];

  return (
    <div>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 800 }}>Dashboard Overview</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '14px', marginBottom: '28px' }}>
        {statCards.map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="stat-card" style={{ background: bg, borderColor: `${color}30` }}>
            <div className="stat-icon" style={{ background: `${color}20` }}>
              <Icon size={18} color={color} />
            </div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Recent Pending Submissions */}
      <div>
        <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px' }}>Recent Pending Submissions</h3>
        {recentSubmissions.length === 0 ? (
          <div className="card card-padded" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            No pending submissions 🎉
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Creator</th>
                  <th>Video</th>
                  <th>Channel</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentSubmissions.map(sub => (
                  <tr key={sub.id}>
                    <td style={{ fontWeight: 600 }}>{sub.profiles?.full_name || '—'}</td>
                    <td>
                      <a href={sub.submission_url} target="_blank" rel="noreferrer"
                        style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: '12px' }}>
                        {(sub.video_title || 'Video').slice(0, 40)}...
                      </a>
                    </td>
                    <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{sub.channel_name}</td>
                    <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {new Date(sub.submitted_at).toLocaleDateString()}
                    </td>
                    <td><span className="status-badge status-pending">Pending</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
