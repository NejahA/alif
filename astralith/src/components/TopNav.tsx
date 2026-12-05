import React, { useRef } from 'react';
import { Volume2, VolumeX, Sparkles, Plus, Orbit, Sliders, Palette, Download, Upload, Wand2 } from 'lucide-react';
import type { NodeCategory, CosmicThemeId } from '../types';
import { CATEGORY_COLORS } from '../data/initialNodes';
import { COSMIC_THEMES } from '../data/themes';

interface TopNavProps {
  isAudioPlaying: boolean;
  onToggleAudio: () => void;
  activeFilter: string | null;
  onSelectFilter: (filter: string | null) => void;
  onOpenCreate: () => void;
  onOpenMixer: () => void;
  onOpenOracle: () => void;
  themeId: CosmicThemeId;
  onSelectTheme: (theme: CosmicThemeId) => void;
  onExportUniverse: () => void;
  onImportUniverse: (file: File) => void;
  totalNodes: number;
  completedQuests: number;
}

export const TopNav: React.FC<TopNavProps> = ({
  isAudioPlaying,
  onToggleAudio,
  activeFilter,
  onSelectFilter,
  onOpenCreate,
  onOpenMixer,
  onOpenOracle,
  themeId,
  onSelectTheme,
  onExportUniverse,
  onImportUniverse,
  totalNodes,
  completedQuests
}) => {
  const categories: NodeCategory[] = ['concept', 'lore', 'quest', 'artifact', 'memory'];
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImportUniverse(e.target.files[0]);
    }
  };

  return (
    <header className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-6 py-4 pointer-events-none">
      {/* Brand & Stats */}
      <div className="flex items-center gap-3 pointer-events-auto">
        <div className="flex items-center gap-2.5 glass-panel px-4 py-2 rounded-2xl border border-white/10 shadow-lg">
          <Orbit className="w-5 h-5 text-sky-400" />
          <div className="flex flex-col">
            <span className="font-bold tracking-wider text-sm bg-clip-text text-transparent bg-gradient-to-r from-sky-300 via-indigo-300 to-purple-300 font-mono">
              ASTRALITH
            </span>
            <span className="text-[10px] text-slate-400 font-sans tracking-wide">
              Living Universe & Focus Deck
            </span>
          </div>
        </div>

        {/* Constellation Counter */}
        <div className="hidden md:flex items-center gap-2.5 glass-pill px-3 py-1.5 rounded-xl text-xs text-slate-300">
          <span className="flex items-center gap-1 font-mono">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <strong className="text-white">{totalNodes}</strong> Stars
          </span>
          <span className="w-1 h-1 rounded-full bg-slate-600" />
          <span className="text-emerald-400 font-mono">
            <strong className="text-white">{completedQuests}</strong> Quests Done
          </span>
        </div>

        {/* Theme Picker Dropdown */}
        <div className="flex items-center glass-pill px-2.5 py-1.5 rounded-xl border border-white/5">
          <Palette className="w-3.5 h-3.5 text-slate-400 mr-1.5" />
          <select
            value={themeId}
            onChange={e => onSelectTheme(e.target.value as CosmicThemeId)}
            className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
          >
            {Object.values(COSMIC_THEMES).map(t => (
              <option key={t.id} value={t.id} className="bg-slate-900 text-white">
                {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="hidden xl:flex items-center gap-1.5 glass-panel px-3 py-1.5 rounded-2xl border border-white/10 shadow-lg pointer-events-auto">
        <button
          onClick={() => onSelectFilter(null)}
          className={`px-3 py-1 rounded-xl text-xs font-medium transition ${
            activeFilter === null
              ? 'bg-white/15 text-white shadow'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          All Stars
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => onSelectFilter(activeFilter === cat ? null : cat)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs capitalize transition ${
              activeFilter === cat
                ? 'bg-white/15 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[cat] }}
            />
            {cat}
          </button>
        ))}
      </div>

      {/* Audio Engine, Oracle, Export & Action Buttons */}
      <div className="flex items-center gap-2.5 pointer-events-auto">
        {/* The Oracle Spawner */}
        <button
          onClick={onOpenOracle}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium glass-panel text-purple-300 border-purple-500/30 hover:bg-purple-500/10 transition"
          title="Open The Oracle & Constellation Spawners"
        >
          <Wand2 className="w-4 h-4 text-purple-400" />
          <span className="hidden sm:inline">Oracle</span>
        </button>

        {/* Soundscape Mixer Modal Button */}
        <button
          onClick={onOpenMixer}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium glass-panel text-slate-300 border-white/10 hover:bg-white/10 transition"
          title="Open Soundscape Mixer & Audio Spectrum"
        >
          <Sliders className="w-4 h-4 text-sky-400" />
          <span className="hidden sm:inline">Mixer</span>
        </button>

        {/* Ambient Master Toggle Button */}
        <button
          onClick={onToggleAudio}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition ${
            isAudioPlaying
              ? 'bg-sky-500/20 text-sky-300 border-sky-500/40 shadow-lg shadow-sky-500/10'
              : 'glass-panel text-slate-400 hover:text-white border-white/10 hover:bg-white/5'
          }`}
          title={isAudioPlaying ? 'Mute ambient soundscape' : 'Awaken ambient audio engine'}
        >
          {isAudioPlaying ? (
            <Volume2 className="w-4 h-4 animate-pulse text-sky-400" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
        </button>

        {/* Export / Backup Universe Button */}
        <button
          onClick={onExportUniverse}
          className="p-2 rounded-xl glass-panel text-slate-400 hover:text-white border-white/10 hover:bg-white/5 transition"
          title="Export Universe JSON Backup"
        >
          <Download className="w-4 h-4" />
        </button>

        {/* Import Universe Button */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".json"
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-2 rounded-xl glass-panel text-slate-400 hover:text-white border-white/10 hover:bg-white/5 transition"
          title="Import Universe JSON"
        >
          <Upload className="w-4 h-4" />
        </button>

        {/* Synthesize Star Button */}
        <button
          onClick={onOpenCreate}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-sky-400 to-indigo-500 hover:from-sky-300 hover:to-indigo-400 text-slate-950 shadow-lg shadow-sky-500/20 transition active:scale-95"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Synthesize Star</span>
          <span className="hidden sm:inline px-1 py-0.5 rounded bg-black/20 text-[10px] font-mono opacity-80">
            Ctrl+K
          </span>
        </button>
      </div>
    </header>
  );
};
