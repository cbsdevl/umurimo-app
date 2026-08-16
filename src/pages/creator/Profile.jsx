import { useState, useEffect, useRef } from 'react';
import { User, Mail, Phone, Upload, Award, PlayCircle, CheckCircle, Clock, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../supabase';
import LevelBadge from '../../components/LevelBadge';
import { formatRwf, getLevelInfo, getMonthlyEarnings, getVideosPerDay, getChannelsAllowed, getPerTaskEarnings } from '../../utils/earnings';
import toast from 'react-hot-toast';

export default function Profile() {
  const { profile, refreshProfile } = useAuth();
  const [channels, setChannels] = useState([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const level = profile?.level || 1;
  const lvlInfo = getLevelInfo(level);

  useEffect(() => {
    if (profile?.id) fetchChannels();
  }, [profile]);

  async function fetchChannels() {
    const { data } = await supabase.from('channels').select('*').eq('creator_id', profile.id);
    setChannels(data || []);
  }

  async function handleCertUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('File too large. Max 5MB.'); return; }
    const allowed = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
    if (!allowed.includes(file.type)) { toast.error('Only JPG, PNG or PDF allowed'); return; }

    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `certificates/${profile.id}/a2_certificate.${ext}`;
      const { error: upErr } = await supabase.storage.from('documents').upload(path, file, { upsert: true });
      if (upErr) throw upErr;

      const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(path);
      const { error: dbErr } = await supabase.from('profiles').update({
        a2_certificate_url: publicUrl,
        certificate_status: 'pending',
      }).eq('id', profile.id);
      if (dbErr) throw dbErr;

      await refreshProfile();
      toast.success('Certificate uploaded! Admin will review it.');
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  const certStatus = profile?.certificate_status;
  const certColor = { approved: '#10b981', rejected: '#ef4444', pending: '#f59e0b' }[certStatus] || '#f59e0b';

  const initials = profile?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <div>
      <div className="page-header">
        <div className="page-title">My Profile</div>
      </div>

      <div className="content-area">
        {/* Profile Card */}
        <div className="card card-padded" style={{ textAlign: 'center' }}>
          <div className="avatar avatar-lg" style={{ margin: '0 auto 12px' }}>{initials}</div>
          <div style={{ fontSize: '18px', fontWeight: 700 }}>{profile?.full_name}</div>
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>{profile?.email}</div>
          {profile?.phone && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{profile.phone}</div>}
          <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
            <LevelBadge level={level} size="lg" />
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
            Member since {new Date(profile?.created_at || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </div>
        </div>

        {/* Level Details */}
        <div className="card card-padded" style={{
          background: `${lvlInfo.color}0d`,
          border: `1px solid ${lvlInfo.color}30`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <Award size={20} color={lvlInfo.color} />
            <span style={{ fontWeight: 700, fontSize: '15px' }}>{lvlInfo.label} Details</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {[
              { label: 'Monthly Potential', value: formatRwf(getMonthlyEarnings(level)) },
              { label: 'Per Task Earning', value: formatRwf(getPerTaskEarnings(level)) },
              { label: 'Videos/Day', value: getVideosPerDay(level) },
              { label: 'Channels Allowed', value: getChannelsAllowed(level) },
            ].map(({ label, value }) => (
              <div key={label} style={{
                background: 'rgba(255,255,255,0.04)', borderRadius: '10px',
                padding: '12px', textAlign: 'center',
              }}>
                <div style={{ fontSize: '16px', fontWeight: 700, color: lvlInfo.color }}>{value}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '3px' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* A2 Certificate */}
        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <Award size={20} color="#f59e0b" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '14px' }}>A2 Certificate</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Required for account activation</div>
            </div>
          </div>

          {/* Status */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '10px 14px', borderRadius: '10px',
            background: `${certColor}12`, border: `1px solid ${certColor}30`,
            marginBottom: '14px',
          }}>
            {certStatus === 'approved' && <CheckCircle size={16} color={certColor} />}
            {certStatus === 'pending' && <Clock size={16} color={certColor} />}
            {certStatus === 'rejected' && <XCircle size={16} color={certColor} />}
            <span style={{ fontSize: '13px', fontWeight: 600, color: certColor }}>
              {certStatus === 'approved' && 'Certificate Approved ✓'}
              {certStatus === 'pending' && (profile?.a2_certificate_url ? 'Under Review...' : 'Certificate Not Uploaded')}
              {certStatus === 'rejected' && 'Certificate Rejected — Please re-upload'}
            </span>
          </div>

          {profile?.a2_certificate_url && (
            <a
              href={profile.a2_certificate_url}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-sm btn-full"
              style={{ marginBottom: '12px' }}
            >
              View Uploaded Certificate
            </a>
          )}

          <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={handleCertUpload} style={{ display: 'none' }} />
          <button
            id="cert-upload-btn"
            className="btn btn-primary btn-full"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            style={{ padding: '13px' }}
          >
            <Upload size={16} />
            {uploading ? 'Uploading...' : profile?.a2_certificate_url ? 'Replace Certificate' : 'Upload A2 Certificate'}
          </button>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px', textAlign: 'center' }}>
            JPG, PNG or PDF · Max 5MB
          </div>
        </div>

        {/* Channels */}
        <div className="card card-padded">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <PlayCircle size={20} color="#ef4444" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '14px' }}>My YouTube Channels</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Assigned by admin</div>
            </div>
          </div>

          {channels.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '13px' }}>
              No channels assigned yet. Admin will assign your channel(s).
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {channels.map(ch => (
                <div key={ch.id} style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '12px', background: 'var(--bg-card)', borderRadius: '10px',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '50%',
                    background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <PlayCircle size={18} color="#ef4444" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{ch.channel_name}</div>
                    <a href={ch.channel_url} target="_blank" rel="noreferrer"
                      style={{ fontSize: '11px', color: 'var(--primary)', textDecoration: 'none' }}>
                      View Channel ↗
                    </a>
                  </div>
                  <div style={{
                    fontSize: '11px', padding: '3px 8px', borderRadius: '9999px',
                    background: ch.is_active ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.12)',
                    color: ch.is_active ? '#10b981' : '#ef4444',
                    border: `1px solid ${ch.is_active ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.2)'}`,
                  }}>
                    {ch.is_active ? 'Active' : 'Inactive'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
