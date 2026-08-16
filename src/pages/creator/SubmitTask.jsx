import { useState, useEffect } from 'react';
import { PlayCircle, Link2, CheckCircle, Loader, AlertCircle, Video } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../supabase';
import { fetchYouTubeMetadata, isValidYouTubeUrl } from '../../utils/youtube';
import { getDailyEarnings, getVideosPerDay, getPerTaskEarnings, formatRwf } from '../../utils/earnings';
import toast from 'react-hot-toast';

export default function SubmitTask() {
  const { profile, refreshProfile } = useAuth();
  const [url, setUrl] = useState('');
  const [channelId, setChannelId] = useState('');
  const [channels, setChannels] = useState([]);
  const [preview, setPreview] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [todayCount, setTodayCount] = useState(0);

  const level = profile?.level || 1;
  const videosPerDay = getVideosPerDay(level);
  const perTaskEarning = getPerTaskEarnings(level);
  const remaining = Math.max(0, videosPerDay - todayCount);

  useEffect(() => {
    if (profile?.id) {
      fetchChannels();
      fetchTodayCount();
    }
  }, [profile]);

  async function fetchChannels() {
    const { data } = await supabase
      .from('channels')
      .select('*')
      .eq('creator_id', profile.id)
      .eq('is_active', true);
    setChannels(data || []);
    if (data?.length === 1) setChannelId(data[0].id);
  }

  async function fetchTodayCount() {
    const today = new Date().toISOString().split('T')[0];
    const { count } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('creator_id', profile.id)
      .gte('submitted_at', today + 'T00:00:00');
    setTodayCount(count || 0);
  }

  async function handleFetchPreview() {
    if (!url.trim()) { toast.error('Paste your YouTube link first'); return; }
    if (!isValidYouTubeUrl(url)) { toast.error('Invalid YouTube URL. Please use a valid youtube.com or youtu.be link.'); return; }

    setFetching(true);
    setPreview(null);
    try {
      const meta = await fetchYouTubeMetadata(url);
      setPreview(meta);
    } catch (err) {
      toast.error('Could not fetch video info. Check the link and try again.');
    } finally {
      setFetching(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!preview) { toast.error('Please fetch video preview first'); return; }
    if (channels.length > 0 && !channelId) { toast.error('Select a channel'); return; }
    if (todayCount >= videosPerDay) { toast.error(`You've reached today's limit of ${videosPerDay} videos`); return; }

    // Check duplicate URL
    const { data: existing } = await supabase
      .from('tasks')
      .select('id')
      .eq('submission_url', url)
      .eq('creator_id', profile.id)
      .single();
    if (existing) { toast.error('You already submitted this video'); return; }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('tasks').insert({
        creator_id: profile.id,
        channel_id: channelId || null,
        submission_url: url,
        video_id: preview.videoId,
        video_title: preview.title,
        channel_name: preview.channelName,
        thumbnail_url: preview.thumbnailUrl,
        platform: 'PlayCircle',
        status: 'pending',
        earnings_amount: perTaskEarning,
      });

      if (error) throw error;

      toast.success('Task submitted! Waiting for admin approval.');
      setUrl('');
      setPreview(null);
      fetchTodayCount();
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  }

  const isLimitReached = todayCount >= videosPerDay;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Submit Task</div>
          <div className="page-subtitle">Submit your PlayCircle video link for review</div>
        </div>
      </div>

      <div className="content-area">
        {/* Progress */}
        <div className="card card-padded">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Today's Submissions</span>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{todayCount}/{videosPerDay}</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${Math.min((todayCount / videosPerDay) * 100, 100)}%` }} />
          </div>
          <div style={{ marginTop: '10px', display: 'flex', gap: '16px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            <span>✅ {todayCount} submitted</span>
            <span>⏳ {remaining} remaining</span>
            <span style={{ color: '#10b981' }}>💰 +{formatRwf(perTaskEarning)} per task</span>
          </div>
        </div>

        {isLimitReached && (
          <div style={{
            background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: '12px', padding: '16px', textAlign: 'center',
          }}>
            <CheckCircle size={28} color="#10b981" style={{ margin: '0 auto 8px' }} />
            <div style={{ fontWeight: 700, color: '#10b981' }}>Daily Goal Achieved! 🎉</div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              You've submitted all {videosPerDay} videos for today. Come back tomorrow!
            </div>
          </div>
        )}

        {!isLimitReached && (
          <form onSubmit={handleSubmit}>
            {/* Channel selector */}
            {channels.length > 1 && (
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label className="form-label">Select Channel</label>
                <select id="submit-channel" className="form-select" value={channelId} onChange={e => setChannelId(e.target.value)} required>
                  <option value="">-- Choose a channel --</option>
                  {channels.map(ch => (
                    <option key={ch.id} value={ch.id}>{ch.channel_name}</option>
                  ))}
                </select>
              </div>
            )}

            {channels.length === 0 && (
              <div style={{
                background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)',
                borderRadius: '10px', padding: '12px 14px', fontSize: '12px',
                color: 'var(--text-secondary)', marginBottom: '14px',
                display: 'flex', gap: '10px', alignItems: 'center',
              }}>
                <AlertCircle size={16} color="#f59e0b" />
                No channels assigned yet. Admin will assign your PlayCircle channel.
              </div>
            )}

            {/* URL Input */}
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label">PlayCircle Video URL *</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <div className="input-icon-wrap" style={{ flex: 1 }}>
                  <PlayCircle size={16} className="input-icon" color="#ef4444" />
                  <input
                    id="submit-url"
                    type="url"
                    className="form-input"
                    placeholder="https://www.PlayCircle.com/watch?v=..."
                    value={url}
                    onChange={e => { setUrl(e.target.value); setPreview(null); }}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleFetchPreview}
                  disabled={fetching}
                  style={{ flexShrink: 0 }}
                >
                  {fetching ? <Loader size={16} className="spin" /> : <Link2 size={16} />}
                  {fetching ? 'Loading...' : 'Verify'}
                </button>
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                Supports PlayCircle.com/watch, youtu.be, and PlayCircle Shorts links
              </div>
            </div>

            {/* Preview */}
            {preview && (
              <div className="card" style={{
                overflow: 'hidden',
                border: '1px solid rgba(16,185,129,0.3)',
                background: 'rgba(16,185,129,0.05)',
                marginBottom: '14px',
              }}>
                <img src={preview.thumbnailUrl} alt={preview.title}
                  style={{ width: '100%', height: '160px', objectFit: 'cover' }}
                  onError={e => { e.target.src = 'https://via.placeholder.com/400x160/1a1a3e/6366f1?text=Video'; }}
                />
                <div style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
                    <CheckCircle size={15} color="#10b981" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ fontSize: '13px', fontWeight: 600 }}>{preview.title}</div>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', paddingLeft: '23px' }}>
                    📺 {preview.channelName}
                  </div>
                  <div style={{
                    marginTop: '10px', paddingLeft: '23px',
                    fontSize: '12px', color: '#10b981', fontWeight: 600,
                  }}>
                    ✔ Video verified — you'll earn {formatRwf(perTaskEarning)} upon approval
                  </div>
                </div>
              </div>
            )}

            <button
              id="submit-task-btn"
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || !preview}
              style={{ padding: '14px' }}
            >
              {submitting ? 'Submitting...' : <><Video size={17} /> Submit for Review</>}
            </button>
          </form>
        )}
      </div>

      <style>{`.spin { animation: spin 0.8s linear infinite; }`}</style>
    </div>
  );
}
