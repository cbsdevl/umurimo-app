import { useEffect, useState } from 'react';
import { Wallet, ArrowDownCircle, TrendingDown, XCircle } from 'lucide-react';
import { supabase } from '../../supabase';
import { formatRwf } from '../../utils/earnings';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function AdminPayouts() {
  const { profile: adminProfile } = useAuth();
  const [creators, setCreators] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payoutModal, setPayoutModal] = useState(null);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    const [{ data: cr }, { data: tx }] = await Promise.all([
      supabase.from('profiles').select('id, full_name, email, wallet_balance, total_earned, level').eq('role', 'creator').order('wallet_balance', { ascending: false }),
      supabase.from('wallet_transactions').select('*, profiles(full_name)').eq('type', 'payout').order('created_at', { ascending: false }).limit(50),
    ]);
    setCreators(cr || []);
    setTransactions(tx || []);
    setLoading(false);
  }

  async function processPayout(e) {
    e.preventDefault();
    if (!payoutModal) return;
    const amount = Number(payoutAmount);
    if (!amount || amount <= 0) { toast.error('Enter valid amount'); return; }
    if (amount > payoutModal.wallet_balance) { toast.error(`Max available: ${formatRwf(payoutModal.wallet_balance)}`); return; }

    setProcessing(true);
    try {
      // Insert payout transaction
      await supabase.from('wallet_transactions').insert({
        creator_id: payoutModal.id,
        type: 'payout',
        amount,
        description: `Manual payout by admin`,
      });

      // Deduct from wallet
      await supabase.from('profiles')
        .update({ wallet_balance: payoutModal.wallet_balance - amount })
        .eq('id', payoutModal.id);

      toast.success(`${formatRwf(amount)} paid out to ${payoutModal.full_name}`);
      setPayoutModal(null);
      setPayoutAmount('');
      fetchAll();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProcessing(false);
    }
  }

  const totalWallets = creators.reduce((s, c) => s + (c.wallet_balance || 0), 0);
  const totalPaidOut = transactions.reduce((s, t) => s + (t.amount || 0), 0);

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Payouts</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Manage creator wallet payouts</p>
      </div>

      {/* Overview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '14px', marginBottom: '24px' }}>
        {[
          { label: 'Total Wallet Balances', value: formatRwf(totalWallets), color: '#6366f1', icon: Wallet },
          { label: 'Total Paid Out', value: formatRwf(totalPaidOut), color: '#10b981', icon: ArrowDownCircle },
          { label: 'Creators with Balance', value: creators.filter(c => c.wallet_balance > 0).length, color: '#f59e0b', icon: TrendingDown },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="stat-card" style={{ background: `${color}0d`, borderColor: `${color}30` }}>
            <div className="stat-icon" style={{ background: `${color}20` }}><Icon size={18} color={color} /></div>
            <div className="stat-value">{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Creator Balances */}
      <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px' }}>Creator Balances</h3>
      {loading ? (
        <div className="empty-state"><div className="loader-ring" /></div>
      ) : (
        <div className="admin-table-wrap" style={{ marginBottom: '28px' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Creator</th>
                <th>Level</th>
                <th>Wallet Balance</th>
                <th>Total Earned</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {creators.map(c => (
                <tr key={c.id}>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{c.full_name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{c.email}</div>
                  </td>
                  <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Level {c.level || 1}</td>
                  <td style={{ fontWeight: 700, color: '#10b981', fontSize: '14px' }}>{formatRwf(c.wallet_balance || 0)}</td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{formatRwf(c.total_earned || 0)}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={!c.wallet_balance}
                      onClick={() => { setPayoutModal(c); setPayoutAmount(String(c.wallet_balance)); }}
                    >
                      Pay Out
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payout History */}
      <h3 style={{ fontSize: '16px', fontWeight: 700, marginBottom: '14px' }}>Payout History</h3>
      {transactions.length === 0 ? (
        <div className="card card-padded" style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
          No payouts processed yet.
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Creator</th><th>Amount</th><th>Date</th></tr></thead>
            <tbody>
              {transactions.map(tx => (
                <tr key={tx.id}>
                  <td style={{ fontWeight: 600 }}>{tx.profiles?.full_name}</td>
                  <td style={{ color: '#6366f1', fontWeight: 700 }}>{formatRwf(tx.amount)}</td>
                  <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{new Date(tx.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payout Modal */}
      {payoutModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setPayoutModal(null)}>
          <div className="modal" style={{ borderRadius: '16px' }}>
            <div className="modal-header">
              <div className="modal-title">Process Payout</div>
              <button className="modal-close" onClick={() => setPayoutModal(null)}><XCircle size={18} /></button>
            </div>
            <form className="modal-body" onSubmit={processPayout}>
              <div style={{ background: 'var(--bg-card)', borderRadius: '12px', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="avatar avatar-sm">
                  {payoutModal.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <div style={{ fontWeight: 600 }}>{payoutModal.full_name}</div>
                  <div style={{ fontSize: '12px', color: '#10b981' }}>
                    Available: {formatRwf(payoutModal.wallet_balance)}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Payout Amount (RWF)</label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  max={payoutModal.wallet_balance}
                  value={payoutAmount}
                  onChange={e => setPayoutAmount(e.target.value)}
                  required
                />
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Max: {formatRwf(payoutModal.wallet_balance)}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setPayoutModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={processing}>
                  {processing ? 'Processing...' : <><ArrowDownCircle size={15} /> Pay Out</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
