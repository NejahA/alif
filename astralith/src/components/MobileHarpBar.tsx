import React, { useState } from 'react';
import { Music, ChevronUp, ChevronDown, Sparkles } from 'lucide-react';
import { audio } from '../audio/AudioEngine';

interface NoteItem {
  key: string;
  name: string;
  freq: number;
  color: string;
}

const CELESTIAL_NOTES: NoteItem[] = [
  { key: '1', name: 'C4', freq: 261.63, color: '#38bdf8' },
  { key: '2', name: 'D4', freq: 293.66, color: '#818cf8' },
  { key: '3', name: 'E4', freq: 329.63, color: '#a855f7' },
  { key: '4', name: 'G4', freq: 392.00, color: '#ec4899' },
  { key: '5', name: 'A4', freq: 440.00, color: '#f59e0b' },
  { key: '6', name: 'C5', freq: 523.25, color: '#10b981' },
  { key: '7', name: 'D5', freq: 587.33, color: '#06b6d4' }
];

interface MobileHarpBarProps {
  onPlayChime?: (freq: number) => void;
}

export const MobileHarpBar: React.FC<MobileHarpBarProps> = ({ onPlayChime }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const handleTriggerNote = (note: NoteItem) => {
    setActiveKey(note.key);
    audio.playCelestialChime(note.freq);
    if (onPlayChime) onPlayChime(note.freq);

    setTimeout(() => {
      setActiveKey(null);
    }, 250);
  };

  return (
    <div className="flex flex-col items-center select-none pointer-events-auto">
      {/* Toggle Tab */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1.5 px-3 py-1 glass-panel rounded-t-xl border-b-0 border-white/10 text-xs font-mono text-sky-300 shadow-md transition active:scale-95"
      >
        <Music className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
        <span className="font-semibold tracking-wider">HARP</span>
        {isExpanded ? <ChevronDown className="w-3 h-3 text-slate-400" /> : <ChevronUp className="w-3 h-3 text-slate-400" />}
      </button>

      {/* Touch Pad Ribbon */}
      {isExpanded && (
        <div className="glass-panel px-2.5 py-2 rounded-2xl border border-white/15 shadow-2xl flex items-center gap-1.5 max-w-sm backdrop-blur-xl animate-in slide-in-from-bottom-2 duration-200">
          {CELESTIAL_NOTES.map(note => {
            const isActive = activeKey === note.key;
            return (
              <button
                key={note.key}
                onTouchStart={(e) => {
                  e.preventDefault();
                  handleTriggerNote(note);
                }}
                onClick={() => handleTriggerNote(note)}
                style={{
                  boxShadow: isActive ? `0 0 16px ${note.color}` : 'none',
                  borderColor: isActive ? note.color : 'rgba(255,255,255,0.1)'
                }}
                className={`flex flex-col items-center justify-center w-10 h-14 rounded-xl border transition-all active:scale-90 ${
                  isActive
                    ? 'bg-white/25 text-white scale-95'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Sparkles
                  className="w-2.5 h-2.5 mb-1"
                  style={{ color: note.color }}
                />
                <span className="text-xs font-bold font-mono tracking-tighter">
                  {note.name}
                </span>
                <span className="text-[9px] text-slate-400 font-mono">
                  {note.key}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
