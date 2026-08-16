import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, ExternalLink, MessageSquare, Filter } from 'lucide-react';
import { supabase } from '../../supabase';
import { formatRwf } from '../../utils/earnings';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

const FILTERS = ['all', 'pending', 'approved', 'rejected'];

export default function AdminSubmissions() {
  const { profile: adminProfile } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState('');

  useEffect(() => { fetchTasks(); }, [filter]);

  async function fetchTasks() {
    setLoading(true);
    let q = supabase
      .from('tasks')
      .select('*, profiles(full_name, email, level)')
      .order('submitted_at', { ascending: false })
      .limit(100);
    if (filter !== 'all') q = q.eq('status', filter);
    const { data } = await q;
    setTasks(data || []);
    setLoading(false);
  }

  async function approveTask(task) {
    setProcessing(task.id);
    try {
      // Update task status
      const { error } = await supabase
        .from('tasks')
        .update({ status: 'approved', reviewed_at: new Date().toISOString(), reviewed_by: adminProfile.id })
        .eq('id', task.id);
      if (error) throw error;

      // Credit wallet
      const amount = task.earnings_amount || 0;
      await supabase.from('wallet_transactions').insert({
        creator_id: task.creator_id,
        type: 'credit',
        amount,
        description: `Task approved: ${(task.video_title || 'Video').slice(0, 50)}`,
        task_id: task.id,
      });

      // Update profile wallet balance + total_earned
      const { data: prof } = await supabase.from('profiles').select('wallet_balance, total_earned').eq('id', task.creator_id).single();
      await supabase.from('profiles').update({
        wallet_balance: (prof?.wallet_balance || 0) + amount,
        total_earned: (prof?.total_earned || 0) + amount,
      }).eq('id', task.creator_id);

      toast.success(`Approved! +${formatRwf(amount)} credited to creator.`);
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing('');
    }
  }

  async function rejectTask() {
    if (!rejectModal) return;
    if (!rejectReason.trim()) { toast.error('Please enter a rejection reason'); return; }

    setProcessing(rejectModal.id);
    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          status: 'rejected',
          rejection_reason: rejectReason,
          reviewed_at: new Date().toISOString(),
          reviewed_by: adminProfile.id,
        })
        .eq('id', rejectModal.id);
      if (error) throw error;
      toast.success('Task rejected.');
      setRejectModal(null);
      setRejectReason('');
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing('');
    }
  }

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Submissions</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Review and approve/reject creator task submissions</p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '7px 18px', borderRadius: '9999px', border: 'none',
              fontFamily: 'inherit', fontSize: '12px', fontWeight: 600,
              cursor: 'pointer', transition: 'all 0.2s',
              background: filter === f ? 'var(--primary)' : 'var(--bg-card)',
              color: filter === f ? 'white' : 'var(--text-secondary)',
              boxShadow: filter === f ? '0 2px 12px rgba(99,102,241,0.4)' : 'none',
            }}
          >{f.charAt(0).toUpperCase() + f.slice(1)}</button>
        ))}
      </div>

      {loading ? (
        <div className="empty-state"><div className="loader-ring" /></div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <CheckCircle size={40} />
          <h3>No {filter} submissions</h3>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {tasks.map(task => (
            <div key={task.id} className="card" style={{ overflow: 'hidden' }}>
              <div style={{ display: 'flex', gap: '0', flexWrap: 'wrap' }}>
                {/* Thumbnail */}
                <img
                  src={task.thumbnail_url || `https://img.youtube.com/vi/${task.video_id}/mqdefault.jpg`}
                  alt=""
                  style={{ width: '160px', height: '100px', objectFit: 'cover', flexShrink: 0 }}
                  onError={e => { e.target.src = 'https://via.placeholder.com/160x100/1a1a3e/6366f1?text=YT'; }}
                />
                <div style={{ flex: 1, padding: '14px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {task.video_title || 'YouTube Video'}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>📺 {task.channel_name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        👤 {task.profiles?.full_name} · Level {task.profiles?.level || 1}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {new Date(task.submitted_at).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, color: '#10b981', fontSize: '14px' }}>
                        {formatRwf(task.earnings_amount || 0)}
                      </div>
                      <span className={`status-badge status-${task.status}`} style={{ marginTop: '4px', display: 'inline-flex' }}>
                        {task.status}
                      </span>
                    </div>
                  </div>

                  {task.rejection_reason && (
                    <div style={{ marginTop: '8px', fontSize: '11px', color: '#ef4444', background: 'rgba(239,68,68,0.08)', padding: '6px 10px', borderRadius: '6px' }}>
                      ✗ {task.rejection_reason}
                    </div>
                  )}

                  {task.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                      <a
                        href={task.submission_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost btn-sm"
                      >
                        <ExternalLink size={13} /> View Video
                      </a>
                      <button
                        className="btn btn-accent btn-sm"
                        disabled={processing === task.id}
                        onClick={() => approveTask(task)}
                      >
                        <CheckCircle size={13} /> Approve
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        disabled={processing === task.id}
                        onClick={() => { setRejectModal(task); setRejectReason(''); }}
                      >
                        <XCircle size={13} /> Reject
                      </button>
                    </div>
                  )}

                  {task.status !== 'pending' && (
                    <div style={{ marginTop: '10px' }}>
                      <a href={task.submission_url} target="_blank" rel="noreferrer"
                        style={{ fontSize: '12px', color: 'var(--primary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <ExternalLink size={12} /> View Video
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setRejectModal(null)}>
          <div className="modal" style={{ borderRadius: '16px' }}>
            <div className="modal-header">
              <div className="modal-title">Reject Submission</div>
              <button className="modal-close" onClick={() => setRejectModal(null)}><XCircle size={18} /></button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                You're rejecting: <strong style={{ color: 'var(--text-primary)' }}>{rejectModal.video_title?.slice(0, 60)}</strong>
              </div>
              <div className="form-group">
                <label className="form-label">Rejection Reason *</label>
                <textarea
                  className="form-textarea"
                  placeholder="e.g. Video does not meet quality standards..."
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  rows={3}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setRejectModal(null)}>Cancel</button>
                <button
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  disabled={processing === rejectModal.id}
                  onClick={rejectTask}
                >
                  <XCircle size={15} /> Confirm Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
