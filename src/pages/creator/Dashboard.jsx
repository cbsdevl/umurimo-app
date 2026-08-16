import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlayCircle, CheckCircle, Clock, XCircle, TrendingUp, Plus, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../supabase';
import LevelBadge from '../../components/LevelBadge';
import {
  formatRwf, getDailyEarnings, getVideosPerDay,
  getChannelsAllowed, getMonthlyEarnings, getLevelInfo
} from '../../utils/earnings';

export default function Dashboard() {
  const { profile } = useAuth();
  const [todayTasks, setTodayTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  const level = profile?.level || 1;
  const videosPerDay = getVideosPerDay(level);
  const dailyEarning = getDailyEarnings(level);
  const monthlyEarning = getMonthlyEarnings(level);
  const levelInfo = getLevelInfo(level);

  useEffect(() => {
    if (profile?.id) fetchTodayTasks();
  }, [profile]);

  async function fetchTodayTasks() {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('creator_id', profile.id)
      .gte('submitted_at', today + 'T00:00:00')
      .lte('submitted_at', today + 'T23:59:59')
      .order('submitted_at', { ascending: false });
    setTodayTasks(data || []);
    setLoading(false);
  }

  const approved = todayTasks.filter(t => t.status === 'approved').length;
  const pending = todayTasks.filter(t => t.status === 'pending').length;
  const rejected = todayTasks.filter(t => t.status === 'rejected').length;
  const progress = Math.min((todayTasks.length / videosPerDay) * 100, 100);
  const todayEarned = approved * (dailyEarning / videosPerDay);

  const certStatus = profile?.certificate_status;

  return (
    <div style={{ paddingBottom: '16px' }}>
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">
            Good {getGreeting()}, {profile?.full_name?.split(' ')[0] || 'Creator'} 👋
          </div>
          <div className="page-subtitle">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        </div>
        <LevelBadge level={level} size="md" />
      </div>

      <div className="content-area">
        {/* Certificate alert */}
        {certStatus === 'pending' && !profile?.a2_certificate_url && (
          <div style={{
            background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)',
            borderRadius: '12px', padding: '14px 16px',
            display: 'flex', alignItems: 'flex-start', gap: '12px',
          }}>
            <AlertCircle size={18} style={{ color: '#f59e0b', marginTop: '1px', flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '13px', color: '#f59e0b' }}>Upload your A2 Certificate</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                Your account needs an A2 certificate for verification.
              </div>
              <Link to="/dashboard/profile" className="btn btn-sm" style={{
                marginTop: '8px', background: 'rgba(245,158,11,0.15)',
                border: '1px solid rgba(245,158,11,0.4)', color: '#f59e0b',
              }}>Upload Now</Link>
            </div>
          </div>
        )}

        {certStatus === 'rejected' && (
          <div style={{
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: '12px', padding: '14px 16px',
            display: 'flex', alignItems: 'flex-start', gap: '12px',
          }}>
            <XCircle size={18} style={{ color: '#ef4444', flexShrink: 0, marginTop: '1px' }} />
            <div>
              <div style={{ fontWeight: 600, fontSize: '13px', color: '#ef4444' }}>Certificate Rejected</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                Your A2 certificate was rejected. Please upload a valid one.
              </div>
              <Link to="/dashboard/profile" className="btn btn-sm" style={{
                marginTop: '8px', background: 'rgba(239,68,68,0.12)',
                border: '1px solid rgba(239,68,68,0.3)', color: '#ef4444',
              }}>Re-upload</Link>
            </div>
          </div>
        )}

        {/* Wallet Card */}
        <div className="wallet-hero">
          <div className="wallet-balance-label">AVAILABLE BALANCE</div>
          <div>
            <span className="wallet-balance-amount">{Number(profile?.wallet_balance || 0).toLocaleString()}</span>
            <span className="wallet-balance-currency">RWF</span>
          </div>
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'center', gap: '24px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#10b981' }}>{formatRwf(monthlyEarning)}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Monthly Potential</div>
            </div>
            <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#6366f1' }}>{formatRwf(dailyEarning)}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Daily Potential</div>
            </div>
            <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#f59e0b' }}>{formatRwf(profile?.total_earned || 0)}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Earned</div>
            </div>
          </div>
        </div>

        {/* Today Progress */}
        <div className="card card-padded">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ fontWeight: 700, fontSize: '14px' }}>Today's Progress</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {todayTasks.length}/{videosPerDay} videos
            </div>
          </div>
          <div className="progress-wrap">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px', marginTop: '14px', flexWrap: 'wrap' }}>
            <StatPill icon={<CheckCircle size={13} />} label="Approved" value={approved} color="#10b981" />
            <StatPill icon={<Clock size={13} />} label="Pending" value={pending} color="#f59e0b" />
            <StatPill icon={<XCircle size={13} />} label="Rejected" value={rejected} color="#ef4444" />
            <StatPill icon={<TrendingUp size={13} />} label="Earned Today" value={formatRwf(todayEarned)} color="#6366f1" />
          </div>
        </div>

        {/* Stats */}
        <div className="stats-grid">
          <div className="stat-card" style={{ background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.2)' }}>
            <div className="stat-icon" style={{ background: 'rgba(99,102,241,0.15)' }}>
              <PlayCircle size={18} color="#6366f1" />
            </div>
            <div className="stat-value">{getChannelsAllowed(level)}</div>
            <div className="stat-label">Channels Allowed</div>
          </div>
          <div className="stat-card" style={{ background: 'rgba(16,185,129,0.08)', borderColor: 'rgba(16,185,129,0.2)' }}>
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>
              <TrendingUp size={18} color="#10b981" />
            </div>
            <div className="stat-value">{videosPerDay}</div>
            <div className="stat-label">Videos/Day Required</div>
          </div>
        </div>

        {/* Quick Action */}
        <Link to="/dashboard/submit" className="btn btn-primary btn-full" style={{ padding: '15px', fontSize: '14px', gap: '8px' }}>
          <Plus size={18} /> Submit Today's Task
        </Link>

        {/* Recent Tasks */}
        {todayTasks.length > 0 && (
          <div>
            <div className="section-title">Today's Submissions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {todayTasks.slice(0, 3).map(task => (
                <TaskRow key={task.id} task={task} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatPill({ icon, label, value, color }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '6px',
      background: `${color}14`, border: `1px solid ${color}30`,
      borderRadius: '8px', padding: '6px 10px',
      color, fontSize: '12px', fontWeight: 600,
    }}>
      {icon} {label}: {value}
    </div>
  );
}

function TaskRow({ task }) {
  const statusColor = task.status === 'approved' ? '#10b981' : task.status === 'rejected' ? '#ef4444' : '#f59e0b';
  return (
    <div className="card card-sm" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <img
        src={task.thumbnail_url || `https://img.youtube.com/vi/${task.video_id}/mqdefault.jpg`}
        alt="" style={{ width: '60px', height: '38px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }}
        onError={e => { e.target.src = 'https://via.placeholder.com/60x38/1a1a3e/6366f1?text=YT'; }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {task.video_title || 'Video Submission'}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{task.channel_name}</div>
      </div>
      <div style={{ fontSize: '11px', fontWeight: 600, color: statusColor, flexShrink: 0, textTransform: 'capitalize' }}>
        {task.status}
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}
