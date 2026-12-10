import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Search, NotebookPen, Tag } from 'lucide-react';

interface Note {
  id: string;
  title: string;
  body: string;
  tags: string[];
  updatedAt: number;
}

const ACCENT = '#a3e635';

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotesTab() {
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('alif_notes');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return [{
      id: 'n1',
      title: 'Welcome to Notes & Journal',
      body: 'Capture ideas, logs, and reflections here.\nUse tags to organize and the search bar to find anything fast.',
      tags: ['getting-started'],
      updatedAt: Date.now(),
    }];
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('alif_notes', JSON.stringify(notes));
  }, [notes]);

  const active = notes.find(n => n.id === activeId) ?? null;

  const allTags = useMemo(
    () => Array.from(new Set(notes.flatMap(n => n.tags))).sort(),
    [notes],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return notes
      .filter(n => {
        const matchesText = !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
        const matchesTag = !activeTag || n.tags.includes(activeTag);
        return matchesText && matchesTag;
      })
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, search, activeTag]);

  const createNote = () => {
    const note: Note = { id: Date.now().toString(), title: 'Untitled note', body: '', tags: [], updatedAt: Date.now() };
    setNotes([note, ...notes]);
    setActiveId(note.id);
  };

  const updateActive = (patch: Partial<Note>) => {
    if (!activeId) return;
    setNotes(notes.map(n => n.id === activeId ? { ...n, ...patch, updatedAt: Date.now() } : n));
  };

  const updateTags = (raw: string) => {
    const tags = raw.split(',').map(t => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean);
    updateActive({ tags });
  };

  const removeNote = (id: string) => {
    setNotes(notes.filter(n => n.id !== id));
    if (activeId === id) setActiveId(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="hero-banner">
        <h2>📝 Notes & Journal</h2>
        <p>Write, tag, and search everything from quick thoughts to long-form reflections.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.4fr)', gap: '20px', alignItems: 'start' }}>
        {/* List pane */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={15} style={{ position: 'absolute', left: '11px', top: '12px', color: '#64748b' }} />
              <input
                className="greet-input"
                style={{ width: '100%', paddingLeft: '34px' }}
                placeholder="Search notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button onClick={createNote} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Plus size={16} /> New
            </button>
          </div>

          {allTags.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <button
                onClick={() => setActiveTag(null)}
                style={tagChip(activeTag === null)}
              >
                All ({notes.length})
              </button>
              {allTags.map(tag => (
                <button key={tag} onClick={() => setActiveTag(tag === activeTag ? null : tag)} style={tagChip(activeTag === tag)}>
                  #{tag}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '28px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>No notes match.</div>
            ) : filtered.map(note => (
              <button
                key={note.id}
                onClick={() => setActiveId(note.id)}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  border: activeId === note.id ? `1px solid ${ACCENT}` : '1px solid rgba(255,255,255,0.06)',
                  background: activeId === note.id ? 'rgba(163, 230, 53, 0.08)' : 'rgba(15, 23, 42, 0.6)',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {note.title || 'Untitled note'}
                </div>
                <div style={{ fontSize: '11px', color: '#64748b', margin: '3px 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {note.body || 'No content yet'}
                </div>
                <div style={{ fontSize: '10px', color: '#475569' }}>{timeAgo(note.updatedAt)}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Editor pane */}
        <div className="interactive-panel" style={{ minHeight: '360px' }}>
          {!active ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', color: '#475569', padding: '40px 0' }}>
              <NotebookPen size={40} />
              <span style={{ fontSize: '14px' }}>Select a note or create a new one</span>
            </div>
          ) : (
            <>
              <input
                className="greet-input"
                style={{ fontSize: '17px', fontWeight: 600 }}
                value={active.title}
                onChange={(e) => updateActive({ title: e.target.value })}
                placeholder="Note title"
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Tag size={14} color={ACCENT} />
                <input
                  className="greet-input"
                  style={{ flex: 1 }}
                  placeholder="tags, comma separated"
                  value={active.tags.join(', ')}
                  onChange={(e) => updateTags(e.target.value)}
                />
              </div>
              <textarea
                className="greet-input"
                style={{ flex: 1, minHeight: '240px', resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }}
                value={active.body}
                onChange={(e) => updateActive({ body: e.target.value })}
                placeholder="Write your note..."
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', color: '#475569' }}>Saved locally · {timeAgo(active.updatedAt)}</span>
                <button onClick={() => removeNote(active.id)} className="btn-primary"
                  style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function tagChip(isActive: boolean): React.CSSProperties {
  return {
    padding: '5px 11px',
    borderRadius: '20px',
    fontSize: '12px',
    cursor: 'pointer',
    border: isActive ? `1px solid ${ACCENT}` : '1px solid rgba(255,255,255,0.08)',
    background: isActive ? 'rgba(163, 230, 53, 0.12)' : 'rgba(15, 23, 42, 0.5)',
    color: isActive ? ACCENT : '#94a3b8',
  };
}
