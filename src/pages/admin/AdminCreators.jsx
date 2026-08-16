import { useEffect, useState } from 'react';
import { Users, TrendingUp, Award, CheckCircle, XCircle, Eye, FileText } from 'lucide-react';
import { supabase } from '../../supabase';
import LevelBadge from '../../components/LevelBadge';
import { formatRwf, LEVELS } from '../../utils/earnings';
import toast from 'react-hot-toast';

export default function AdminCreators() {
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [promoting, setPromoting] = useState(false);
  const [certAction, setCertAction] = useState('');

  useEffect(() => { fetchCreators(); }, []);

  async function fetchCreators() {
    const { data } = await supabase
      .from('profiles')
      .select('*, tasks(count)')
      .eq('role', 'creator')
      .order('created_at', { ascending: false });
    setCreators(data || []);
    setLoading(false);
  }

  async function promoteLevel(creatorId, newLevel) {
    setPromoting(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ level: newLevel })
        .eq('id', creatorId);
      if (error) throw error;
      toast.success(`Promoted to Level ${newLevel}!`);
      setSelected(prev => ({ ...prev, level: newLevel }));
      fetchCreators();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPromoting(false);
    }
  }

  async function updateCertStatus(creatorId, status) {
    setCertAction(status);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ certificate_status: status })
        .eq('id', creatorId);
      if (error) throw error;
      toast.success(`Certificate ${status}!`);
      setSelected(prev => ({ ...prev, certificate_status: status }));
      fetchCreators();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCertAction('');
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Creators</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{creators.length} registered creators</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state"><div className="loader-ring" /></div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Creator</th>
                <th>Level</th>
                <th>Certificate</th>
                <th>Balance</th>
                <th>Total Earned</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {creators.map(c => (
                <tr key={c.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div className="avatar avatar-sm">
                        {c.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U'}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{c.full_name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><LevelBadge level={c.level || 1} size="sm" /></td>
                  <td>
                    <span className={`status-badge status-${c.certificate_status || 'pending'}`}>
                      {c.certificate_status || 'pending'}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600, color: '#10b981' }}>{formatRwf(c.wallet_balance || 0)}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{formatRwf(c.total_earned || 0)}</td>
                  <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {new Date(c.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSelected(c)}
                      style={{ gap: '5px' }}
                    >
                      <Eye size={13} /> Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Creator Detail Modal */}
      {selected && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div className="modal" style={{ borderRadius: '16px' }}>
            <div className="modal-header">
              <div className="modal-title">Manage Creator</div>
              <button className="modal-close" onClick={() => setSelected(null)}><XCircle size={18} /></button>
            </div>
            <div className="modal-body">
              {/* Profile info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', background: 'var(--bg-card)', borderRadius: '12px' }}>
                <div className="avatar avatar-lg">
                  {selected.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '16px' }}>{selected.full_name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{selected.email}</div>
                  <div style={{ marginTop: '6px' }}><LevelBadge level={selected.level || 1} /></div>
                </div>
              </div>

              {/* Certificate */}
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>A2 Certificate</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {selected.a2_certificate_url ? (
                    <a href={selected.a2_certificate_url} target="_blank" rel="noreferrer"
                      className="btn btn-ghost btn-sm">
                      <FileText size={13} /> View Certificate
                    </a>
                  ) : (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No certificate uploaded</span>
                  )}
                  {selected.a2_certificate_url && (
                    <>
                      <button
                        className="btn btn-accent btn-sm"
                        disabled={certAction === 'approved'}
                        onClick={() => updateCertStatus(selected.id, 'approved')}
                      >
                        <CheckCircle size={13} /> Approve
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        disabled={certAction === 'rejected'}
                        onClick={() => updateCertStatus(selected.id, 'rejected')}
                      >
                        <XCircle size={13} /> Reject
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Level promotion */}
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>Promote / Demote Level</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {Object.entries(LEVELS).map(([lvl, info]) => (
                    <button
                      key={lvl}
                      className="btn btn-sm"
                      disabled={promoting || selected.level === Number(lvl)}
                      onClick={() => promoteLevel(selected.id, Number(lvl))}
                      style={{
                        background: selected.level === Number(lvl) ? `${info.color}22` : 'var(--bg-card)',
                        border: `1px solid ${selected.level === Number(lvl) ? info.color : 'var(--border)'}`,
                        color: selected.level === Number(lvl) ? info.color : 'var(--text-secondary)',
                      }}
                    >
                      L{lvl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {[
                  { label: 'Wallet Balance', value: formatRwf(selected.wallet_balance || 0), color: '#10b981' },
                  { label: 'Total Earned', value: formatRwf(selected.total_earned || 0), color: '#6366f1' },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ background: 'var(--bg-card)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                    <div style={{ fontWeight: 700, color, fontSize: '14px' }}>{value}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
