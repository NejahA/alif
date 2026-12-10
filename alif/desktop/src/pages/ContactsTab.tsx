import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Search, Mail, Phone, Building2, Users, X } from 'lucide-react';

interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  tags: string[];
  notes: string;
}

const ACCENT = '#e879f9';

export default function ContactsTab() {
  const [contacts, setContacts] = useState<Contact[]>(() => {
    const saved = localStorage.getItem('alif_contacts');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return [];
  });
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', tags: '', notes: '' });

  useEffect(() => {
    localStorage.setItem('alif_contacts', JSON.stringify(contacts));
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return contacts;
    return contacts.filter(c =>
      [c.name, c.email, c.company, c.phone, ...c.tags].some(field => field.toLowerCase().includes(q)),
    );
  }, [contacts, search]);

  const companies = useMemo(
    () => new Set(contacts.map(c => c.company).filter(Boolean)).size,
    [contacts],
  );

  const resetForm = () => {
    setForm({ name: '', email: '', phone: '', company: '', tags: '', notes: '' });
    setEditingId(null);
    setShowForm(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload: Contact = {
      id: editingId ?? Date.now().toString(),
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      company: form.company.trim(),
      tags: form.tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean),
      notes: form.notes.trim(),
    };
    setContacts(editingId ? contacts.map(c => (c.id === editingId ? payload : c)) : [payload, ...contacts]);
    resetForm();
  };

  const edit = (c: Contact) => {
    setForm({ name: c.name, email: c.email, phone: c.phone, company: c.company, tags: c.tags.join(', '), notes: c.notes });
    setEditingId(c.id);
    setShowForm(true);
  };

  const remove = (id: string) => setContacts(contacts.filter(c => c.id !== id));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="hero-banner">
        <h2>👥 Contacts & CRM</h2>
        <p>Keep your network organized — people, companies, and the notes that matter.</p>
      </div>

      <div className="cards-grid">
        <div className="card">
          <span className="card-title"><Users size={13} style={{ verticalAlign: '-2px' }} /> Contacts</span>
          <span className="card-value" style={{ color: ACCENT }}>{contacts.length}</span>
        </div>
        <div className="card">
          <span className="card-title"><Building2 size={13} style={{ verticalAlign: '-2px' }} /> Companies</span>
          <span className="card-value">{companies}</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={15} style={{ position: 'absolute', left: '11px', top: '12px', color: '#64748b' }} />
          <input
            className="greet-input"
            style={{ width: '100%', paddingLeft: '34px' }}
            placeholder="Search by name, company, tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Plus size={16} /> Add Contact
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} className="interactive-panel" style={{ border: '1px solid rgba(232, 121, 249, 0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600 }}>{editingId ? 'Edit Contact' : 'New Contact'}</h3>
            <button type="button" onClick={resetForm} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <input className="greet-input" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="greet-input" placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            <input className="greet-input" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="greet-input" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="greet-input" style={{ gridColumn: 'span 2' }} placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
            <input className="greet-input" style={{ gridColumn: 'span 2' }} placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" onClick={resetForm} className="btn-primary" style={{ background: '#334155' }}>Cancel</button>
            <button type="submit" className="btn-primary">{editingId ? 'Update' : 'Save'}</button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
        {filtered.length === 0 ? (
          <div className="interactive-panel" style={{ gridColumn: '1 / -1', alignItems: 'center', color: '#64748b', padding: '32px' }}>
            {contacts.length === 0 ? 'No contacts yet. Add your first one.' : 'No contacts match your search.'}
          </div>
        ) : filtered.map(c => (
          <div key={c.id} className="card" style={{ gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '38px', height: '38px', borderRadius: '50%', flex: 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(232, 121, 249, 0.15)', color: ACCENT, fontWeight: 700, fontSize: '15px',
              }}>
                {c.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</div>
                {c.company && <div style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}><Building2 size={11} /> {c.company}</div>}
              </div>
            </div>

            {c.email && <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}><Mail size={12} /> {c.email}</div>}
            {c.phone && <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}><Phone size={12} /> {c.phone}</div>}
            {c.notes && <div style={{ fontSize: '12px', color: '#64748b' }}>{c.notes}</div>}

            {c.tags.length > 0 && (
              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                {c.tags.map(t => (
                  <span key={t} style={{ fontSize: '10px', padding: '2px 7px', borderRadius: '10px', background: 'rgba(232,121,249,0.12)', color: ACCENT }}>#{t}</span>
                ))}
              </div>
            )}

            <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '6px' }}>
              <button onClick={() => edit(c)} className="btn-primary" style={{ flex: 1, background: 'rgba(255,255,255,0.06)', color: '#cbd5e1', fontSize: '12px', padding: '7px' }}>Edit</button>
              <button onClick={() => remove(c.id)} style={{ background: 'rgba(239,68,68,0.12)', border: 'none', borderRadius: '8px', color: '#f87171', cursor: 'pointer', padding: '7px 10px' }}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
