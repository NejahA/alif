import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, TrendingUp, TrendingDown, Wallet, PiggyBank, X } from 'lucide-react';

type TxType = 'income' | 'expense';

interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: TxType;
  category: string;
  date: string;
}

const ACCENT = '#fb923c';
const EXPENSE_CATEGORIES = ['Food', 'Rent', 'Transport', 'Utilities', 'Fun', 'Other'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Gift', 'Other'];

function fmt(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function FinanceTab() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('alif_finance');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return [];
  });
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<TxType>('expense');
  const [form, setForm] = useState({ description: '', amount: '', category: EXPENSE_CATEGORIES[0], date: new Date().toISOString().slice(0, 10) });

  useEffect(() => {
    localStorage.setItem('alif_finance', JSON.stringify(transactions));
  }, [transactions]);

  const totals = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, balance: income - expense };
  }, [transactions]);

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of transactions.filter(t => t.type === 'expense')) {
      map[t.category] = (map[t.category] ?? 0) + t.amount;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  const maxCategory = byCategory[0]?.[1] ?? 1;

  const addTx = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.description.trim() || !amount || amount <= 0) return;
    setTransactions([
      { id: Date.now().toString(), description: form.description.trim(), amount, type, category: form.category, date: form.date },
      ...transactions,
    ]);
    setForm({ description: '', amount: '', category: type === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0], date: new Date().toISOString().slice(0, 10) });
    setShowForm(false);
  };

  const switchType = (t: TxType) => {
    setType(t);
    setForm({ ...form, category: t === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0] });
  };

  const removeTx = (id: string) => setTransactions(transactions.filter(t => t.id !== id));

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="hero-banner">
        <h2>💰 Finance & Budget</h2>
        <p>Track income and expenses, then see where your money actually goes.</p>
      </div>

      <div className="cards-grid">
        <div className="card">
          <span className="card-title"><Wallet size={13} style={{ verticalAlign: '-2px' }} /> Balance</span>
          <span className="card-value" style={{ color: totals.balance >= 0 ? '#34d399' : '#f87171' }}>
            {totals.balance < 0 ? '-' : ''}${fmt(Math.abs(totals.balance))}
          </span>
        </div>
        <div className="card">
          <span className="card-title"><TrendingUp size={13} style={{ verticalAlign: '-2px' }} /> Income</span>
          <span className="card-value" style={{ color: '#34d399' }}>${fmt(totals.income)}</span>
        </div>
        <div className="card">
          <span className="card-title"><TrendingDown size={13} style={{ verticalAlign: '-2px' }} /> Expenses</span>
          <span className="card-value" style={{ color: '#f87171' }}>${fmt(totals.expense)}</span>
        </div>
        <div className="card">
          <span className="card-title"><PiggyBank size={13} style={{ verticalAlign: '-2px' }} /> Savings Rate</span>
          <span className="card-value" style={{ color: ACCENT }}>
            {totals.income > 0 ? Math.round((totals.balance / totals.income) * 100) : 0}%
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#cbd5e1' }}>Transactions</h3>
        <button onClick={() => setShowForm(v => !v)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {showForm ? <X size={16} /> : <Plus size={16} />} {showForm ? 'Close' : 'Add Transaction'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={addTx} className="interactive-panel" style={{ border: '1px solid rgba(251, 146, 60, 0.3)' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="button" onClick={() => switchType('expense')} style={typeBtn(type === 'expense', '#f87171')}>Expense</button>
            <button type="button" onClick={() => switchType('income')} style={typeBtn(type === 'income', '#34d399')}>Income</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ gridColumn: 'span 2' }}>
              <input
                className="greet-input"
                style={{ width: '100%' }}
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <input
              type="number"
              step="0.01"
              className="greet-input"
              placeholder="Amount ($)"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
            <select
              className="greet-input"
              style={selectStyle}
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <input
              type="date"
              className="greet-input"
              style={{ gridColumn: 'span 2' }}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn-primary">Save Transaction</button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
        {/* Transaction list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {transactions.length === 0 ? (
            <div className="interactive-panel" style={{ alignItems: 'center', color: '#64748b', padding: '32px' }}>
              No transactions yet. Add one to start budgeting.
            </div>
          ) : transactions.map(t => (
            <div key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(15, 23, 42, 0.6)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '34px', height: '34px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: t.type === 'income' ? 'rgba(52,211,153,0.12)' : 'rgba(248,113,113,0.12)',
                  color: t.type === 'income' ? '#34d399' : '#f87171',
                }}>
                  {t.type === 'income' ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: '#f1f5f9', fontWeight: 500 }}>{t.description}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>{t.category} · {t.date}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '14px', fontWeight: 600, color: t.type === 'income' ? '#34d399' : '#f87171' }}>
                  {t.type === 'income' ? '+' : '-'}${fmt(t.amount)}
                </span>
                <button onClick={() => removeTx(t.id)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Spending by category */}
        <div className="interactive-panel">
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Spending by Category</div>
          {byCategory.length === 0 ? (
            <div style={{ fontSize: '13px', color: '#64748b' }}>No expenses recorded.</div>
          ) : byCategory.map(([cat, amount]) => (
            <div key={cat} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                <span style={{ color: '#cbd5e1' }}>{cat}</span>
                <span style={{ color: '#94a3b8' }}>${fmt(amount)}</span>
              </div>
              <div style={{ height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${(amount / maxCategory) * 100}%`, height: '100%', background: ACCENT }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const selectStyle: React.CSSProperties = {
  background: 'rgba(11, 15, 25, 0.8)',
  border: '1px solid rgba(255, 255, 255, 0.12)',
  borderRadius: '8px',
  padding: '10px 14px',
  color: '#fff',
  outline: 'none',
  fontSize: '14px',
};

function typeBtn(isActive: boolean, color: string): React.CSSProperties {
  return {
    flex: 1,
    padding: '8px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
    border: isActive ? `1px solid ${color}` : '1px solid rgba(255,255,255,0.08)',
    background: isActive ? `${color}22` : 'rgba(15, 23, 42, 0.4)',
    color: isActive ? color : '#94a3b8',
  };
}
