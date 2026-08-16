import { useEffect, useState } from 'react';
import { ArrowUpCircle, ArrowDownCircle, Wallet as WalletIcon, TrendingUp, Calendar } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../supabase';
import { formatRwf, getDailyEarnings, getMonthlyEarnings } from '../../utils/earnings';

export default function Wallet() {
  const { profile } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [thisMonth, setThisMonth] = useState(0);

  const level = profile?.level || 1;

  useEffect(() => {
    if (profile?.id) {
      fetchTransactions();
      fetchMonthEarnings();
    }
  }, [profile]);

  async function fetchTransactions() {
    const { data } = await supabase
      .from('wallet_transactions')
      .select('*')
      .eq('creator_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(50);
    setTransactions(data || []);
    setLoading(false);
  }

  async function fetchMonthEarnings() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const { data } = await supabase
      .from('wallet_transactions')
      .select('amount')
      .eq('creator_id', profile.id)
      .eq('type', 'credit')
      .gte('created_at', startOfMonth);
    const total = (data || []).reduce((sum, t) => sum + (t.amount || 0), 0);
    setThisMonth(total);
  }

  const monthlyPotential = getMonthlyEarnings(level);
  const monthProgress = Math.min((thisMonth / monthlyPotential) * 100, 100);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">My Wallet</div>
          <div className="page-subtitle">Track your earnings and transactions</div>
        </div>
      </div>

      <div className="content-area">
        {/* Balance card */}
        <div className="wallet-hero">
          <div className="wallet-balance-label">AVAILABLE BALANCE</div>
          <div>
            <span className="wallet-balance-amount">
              {Number(profile?.wallet_balance || 0).toLocaleString()}
            </span>
            <span className="wallet-balance-currency">RWF</span>
          </div>
          <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
            Total earned: {formatRwf(profile?.total_earned || 0)}
          </div>
        </div>

        {/* Stats Row */}
        <div className="stats-grid">
          <div className="stat-card" style={{ background: 'rgba(16,185,129,0.07)', borderColor: 'rgba(16,185,129,0.2)' }}>
            <div className="stat-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>
              <Calendar size={18} color="#10b981" />
            </div>
            <div className="stat-value" style={{ fontSize: '16px' }}>{formatRwf(thisMonth)}</div>
            <div className="stat-label">This Month</div>
          </div>
          <div className="stat-card" style={{ background: 'rgba(99,102,241,0.07)', borderColor: 'rgba(99,102,241,0.2)' }}>
            <div className="stat-icon" style={{ background: 'rgba(99,102,241,0.15)' }}>
              <TrendingUp size={18} color="#6366f1" />
            </div>
            <div className="stat-value" style={{ fontSize: '16px' }}>{formatRwf(getDailyEarnings(level))}</div>
            <div className="stat-label">Daily Potential</div>
          </div>
        </div>

        {/* Monthly progress */}
        <div className="card card-padded">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600 }}>Monthly Progress</span>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              {formatRwf(thisMonth)} / {formatRwf(monthlyPotential)}
            </span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${monthProgress}%` }} />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
            {monthProgress.toFixed(1)}% of monthly potential reached
          </div>
        </div>

        {/* Transactions */}
        <div>
          <div className="section-title">Transaction History</div>
          {loading ? (
            <div className="empty-state"><div className="loader-ring" /></div>
          ) : transactions.length === 0 ? (
            <div className="empty-state">
              <WalletIcon size={40} />
              <h3>No transactions yet</h3>
              <p>Your earnings will appear here after your tasks are approved.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {transactions.map(tx => <TxRow key={tx.id} tx={tx} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TxRow({ tx }) {
  const isCredit = tx.type === 'credit';
  const color = isCredit ? '#10b981' : tx.type === 'payout' ? '#6366f1' : '#ef4444';
  const icon = isCredit ? <ArrowUpCircle size={18} color={color} /> : <ArrowDownCircle size={18} color={color} />;

  return (
    <div className="card card-sm" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div style={{
        width: '38px', height: '38px', borderRadius: '50%',
        background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{tx.description}</div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          {new Date(tx.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
      <div style={{ fontSize: '14px', fontWeight: 700, color, flexShrink: 0 }}>
        {isCredit ? '+' : '-'}{formatRwf(Math.abs(tx.amount))}
      </div>
    </div>
  );
}
