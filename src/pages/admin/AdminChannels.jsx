import { useEffect, useState } from 'react';
import { Plus, PlayCircle, Trash2, XCircle, ToggleLeft, ToggleRight } from 'lucide-react';
import { supabase } from '../../supabase';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function AdminChannels() {
  const { profile: adminProfile } = useAuth();
  const [channels, setChannels] = useState([]);
  const [creators, setCreators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ creator_id: '', channel_name: '', channel_url: '', platform: 'youtube' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    const [{ data: ch }, { data: cr }] = await Promise.all([
      supabase.from('channels').select('*, profiles(full_name)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name').eq('role', 'creator').order('full_name'),
    ]);
    setChannels(ch || []);
    setCreators(cr || []);
    setLoading(false);
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.creator_id || !form.channel_name || !form.channel_url) {
      toast.error('Fill in all fields'); return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('channels').insert({
        ...form,
        assigned_by: adminProfile.id,
        is_active: true,
      });
      if (error) throw error;
      toast.success('Channel assigned!');
      setShowModal(false);
      setForm({ creator_id: '', channel_name: '', channel_url: '', platform: 'youtube' });
      fetchAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(channel) {
    try {
      await supabase.from('channels').update({ is_active: !channel.is_active }).eq('id', channel.id);
      toast.success(`Channel ${channel.is_active ? 'deactivated' : 'activated'}`);
      fetchAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function deleteChannel(id) {
    if (!window.confirm('Delete this channel?')) return;
    try {
      await supabase.from('channels').delete().eq('id', id);
      toast.success('Channel deleted');
      fetchAll();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Channel Management</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Assign YouTube channels to creators</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
          <Plus size={15} /> Assign Channel
        </button>
      </div>

      {loading ? (
        <div className="empty-state"><div className="loader-ring" /></div>
      ) : channels.length === 0 ? (
        <div className="empty-state">
          <PlayCircle size={40} />
          <h3>No channels assigned</h3>
          <p>Click "Assign Channel" to assign a YouTube channel to a creator.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Channel</th>
                <th>Creator</th>
                <th>Platform</th>
                <th>Status</th>
                <th>Assigned</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {channels.map(ch => (
                <tr key={ch.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <PlayCircle size={16} color="#ef4444" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '13px' }}>{ch.channel_name}</div>
                        <a href={ch.channel_url} target="_blank" rel="noreferrer"
                          style={{ fontSize: '11px', color: 'var(--primary)', textDecoration: 'none' }}>
                          View Channel ↗
                        </a>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: '13px' }}>{ch.profiles?.full_name}</td>
                  <td>
                    <span style={{ fontSize: '11px', background: 'rgba(239,68,68,0.12)', color: '#ef4444', padding: '3px 8px', borderRadius: '9999px', fontWeight: 600 }}>
                      YouTube
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${ch.is_active ? 'status-approved' : 'status-rejected'}`}>
                      {ch.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {new Date(ch.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => toggleActive(ch)}
                        title={ch.is_active ? 'Deactivate' : 'Activate'}
                      >
                        {ch.is_active ? <ToggleRight size={15} color="#10b981" /> : <ToggleLeft size={15} />}
                      </button>
                      <button
                        className="btn btn-sm"
                        style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444' }}
                        onClick={() => deleteChannel(ch.id)}
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Assign Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal" style={{ borderRadius: '16px' }}>
            <div className="modal-header">
              <div className="modal-title">Assign YouTube Channel</div>
              <button className="modal-close" onClick={() => setShowModal(false)}><XCircle size={18} /></button>
            </div>
            <form className="modal-body" onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label">Creator *</label>
                <select className="form-select" value={form.creator_id}
                  onChange={e => setForm(p => ({ ...p, creator_id: e.target.value }))} required>
                  <option value="">-- Select Creator --</option>
                  {creators.map(c => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Channel Name *</label>
                <input className="form-input" placeholder="e.g. My Rwanda Channel"
                  value={form.channel_name} onChange={e => setForm(p => ({ ...p, channel_name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Channel URL *</label>
                <input className="form-input" type="url" placeholder="https://www.youtube.com/channel/..."
                  value={form.channel_url} onChange={e => setForm(p => ({ ...p, channel_url: e.target.value }))} required />
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                  {saving ? 'Saving...' : <><Plus size={15} /> Assign</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
