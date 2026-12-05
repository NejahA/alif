import React, { useState, useEffect } from 'react';
import type { CelestialNode, NodeCategory } from '../types';
import { Sparkles, X, PlusCircle, Wand2 } from 'lucide-react';
import { CATEGORY_COLORS } from '../data/initialNodes';
import { audio } from '../audio/AudioEngine';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onAddNode: (newNode: CelestialNode) => void;
  existingNodesCount: number;
  viewportCenter?: { x: number; y: number };
}

const PROCEDURAL_IDEAS = [
  { title: 'The Prism Gateway', category: 'lore' as NodeCategory, freq: 480, content: 'A crystalline portal connecting disparate dimensional sectors.' },
  { title: 'Refactor Core Memory Leaks', category: 'quest' as NodeCategory, freq: 360, content: 'Profile heap allocation and eliminate orphaned event listeners.' },
  { title: 'Zero-Point Energy Capacitor', category: 'artifact' as NodeCategory, freq: 520, content: 'Extracts quantum fluctuations into usable creative stamina.' },
  { title: 'Harmonic Flow State', category: 'concept' as NodeCategory, freq: 440, content: 'A sustained cognitive rhythm driven by synchronized sensory cues.' },
  { title: 'First Contact Log', category: 'memory' as NodeCategory, freq: 320, content: 'Transmission recorded at the edge of the Cygnus Rift.' }
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onAddNode,
  existingNodesCount,
  viewportCenter
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<NodeCategory>('concept');
  const [content, setContent] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSynthesize = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    // Place near current viewport center
    const cx = viewportCenter?.x ?? (window.innerWidth / 2);
    const cy = viewportCenter?.y ?? (window.innerHeight / 2);
    const randOffset = () => (Math.random() - 0.5) * 220;

    const baseFrequencies = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    const randomFreq = baseFrequencies[Math.floor(Math.random() * baseFrequencies.length)];

    const newNode: CelestialNode = {
      id: `node-${Date.now()}`,
      title: title.trim(),
      category,
      content: content.trim() || `*Documented during celestial cycle ${existingNodesCount + 1}.*`,
      x: cx + randOffset(),
      y: cy + randOffset(),
      radius: category === 'artifact' ? 26 : category === 'quest' ? 24 : 22,
      frequency: randomFreq,
      color: CATEGORY_COLORS[category] || '#38bdf8',
      connections: [],
      status: 'active',
      createdAt: new Date().toISOString()
    };

    onAddNode(newNode);
    audio.playCelestialChime(newNode.frequency);
    setTitle('');
    setContent('');
    onClose();
  };

  const handleProceduralGenerate = () => {
    const idea = PROCEDURAL_IDEAS[Math.floor(Math.random() * PROCEDURAL_IDEAS.length)];
    setTitle(idea.title);
    setCategory(idea.category);
    setContent(idea.content);
    audio.playCelestialChime(idea.freq);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel w-full max-w-lg rounded-2xl border border-white/10 p-6 shadow-2xl flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center gap-2 text-white font-semibold tracking-wide">
            <Sparkles className="w-5 h-5 text-sky-400" />
            <span>Synthesize Celestial Node</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleProceduralGenerate}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/15 text-purple-300 hover:bg-purple-500/25 border border-purple-500/30 text-xs font-medium transition"
              title="Generate procedural idea"
            >
              <Wand2 className="w-3.5 h-3.5" /> Inspire Me
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSynthesize} className="flex flex-col gap-4">
          {/* Node Category Selection */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
              Node Classification
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {(['concept', 'lore', 'quest', 'artifact', 'memory'] as NodeCategory[]).map(cat => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`py-1.5 px-2 rounded-xl text-xs capitalize font-medium border transition ${
                    category === cat
                      ? 'bg-white/15 text-white border-white/30 shadow'
                      : 'bg-white/5 text-slate-400 border-transparent hover:text-white hover:bg-white/10'
                  }`}
                  style={{
                    color: category === cat ? CATEGORY_COLORS[cat] : undefined
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
              Title / Name
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Nebula Core Alpha or Complete Prototype"
              className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition"
            />
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
              Notes or Initial Insight
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Write any thoughts, quest objectives, or lore lore snippets..."
              className="w-full bg-slate-900/70 border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-sky-500 transition resize-none leading-relaxed"
            />
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-sky-500 hover:bg-sky-400 text-slate-950 transition shadow-lg shadow-sky-500/20"
            >
              <PlusCircle className="w-4 h-4" /> Synthesize Star
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
