import { useEffect, useState } from 'react';
import { ExternalLink, Filter, ClipboardList } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../supabase';
import { formatRwf } from '../../utils/earnings';

const STATUS_FILTERS = ['all', 'pending', 'approved', 'rejected'];

export default function Tasks() {
  const { profile } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.id) fetchTasks();
  }, [profile]);

  async function fetchTasks() {
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('creator_id', profile.id)
      .order('submitted_at', { ascending: false });
    setTasks(data || []);
    setLoading(false);
  }

  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">My Tasks</div>
          <div className="page-subtitle">{tasks.length} total submissions</div>
        </div>
      </div>

      <div className="content-area">
        {/* Filter tabs */}
        <div style={{
          display: 'flex', gap: '8px', overflowX: 'auto',
          paddingBottom: '4px', scrollbarWidth: 'none',
        }}>
          {STATUS_FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '7px 16px', borderRadius: '9999px', border: 'none',
                fontFamily: 'inherit', fontSize: '12px', fontWeight: 600,
                cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.2s',
                background: filter === f ? 'var(--primary)' : 'var(--bg-card)',
                color: filter === f ? 'white' : 'var(--text-secondary)',
                boxShadow: filter === f ? '0 2px 12px rgba(99,102,241,0.4)' : 'none',
              }}
            >{f.charAt(0).toUpperCase() + f.slice(1)} {f !== 'all' ? `(${tasks.filter(t => t.status === f).length})` : `(${tasks.length})`}</button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state"><div className="loader-ring" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <ClipboardList size={48} />
            <h3>No {filter !== 'all' ? filter : ''} submissions</h3>
            <p>Your task submissions will appear here.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map(task => <TaskCard key={task.id} task={task} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function TaskCard({ task }) {
  const statusColor = { approved: '#10b981', rejected: '#ef4444', pending: '#f59e0b' }[task.status] || '#f59e0b';
  const statusBg = { approved: 'rgba(16,185,129,0.12)', rejected: 'rgba(239,68,68,0.12)', pending: 'rgba(245,158,11,0.12)' }[task.status];

  return (
    <div className="task-card">
      <img
        className="task-card__thumb"
        src={task.thumbnail_url || `https://img.youtube.com/vi/${task.video_id}/maxresdefault.jpg`}
        alt={task.video_title}
        onError={e => { e.target.src = 'https://via.placeholder.com/400x140/1a1a3e/6366f1?text=YouTube'; }}
      />
      <div className="task-card__body">
        <div className="task-card__title">{task.video_title || 'YouTube Video'}</div>
        <div className="task-card__channel">📺 {task.channel_name}</div>
        <div className="task-card__footer">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="status-badge" style={{ background: statusBg, color: statusColor, border: `1px solid ${statusColor}33` }}>
              {task.status.charAt(0).toUpperCase() + task.status.slice(1)}
            </span>
            {task.status === 'rejected' && task.rejection_reason && (
              <div style={{ fontSize: '11px', color: '#ef4444', marginTop: '4px' }}>
                ✗ {task.rejection_reason}
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="task-card__amount">
              {task.status === 'approved' ? `+${formatRwf(task.earnings_amount)}` : formatRwf(task.earnings_amount)}
            </div>
            <div className="task-card__date">
              {new Date(task.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </div>
            <a href={task.submission_url} target="_blank" rel="noreferrer" style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              fontSize: '11px', color: 'var(--primary)', marginTop: '4px', textDecoration: 'none',
            }}>
              <ExternalLink size={11} /> View Video
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
