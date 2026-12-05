import React, { useState, useEffect } from 'react';
import type { CelestialNode, CosmicThemeId } from './types';
import type { BinauralMode } from './audio/AudioEngine';
import { INITIAL_NODES, CATEGORY_COLORS } from './data/initialNodes';
import { CosmicCanvas } from './components/CosmicCanvas';
import { TopNav } from './components/TopNav';
import { FocusTimer } from './components/FocusTimer';
import { NodeDrawer } from './components/NodeDrawer';
import { CommandPalette } from './components/CommandPalette';
import { SoundscapeMixer } from './components/SoundscapeMixer';
import { OracleModal } from './components/OracleModal';
import { audio } from './audio/AudioEngine';
import { Sparkles, Monitor, Smartphone } from 'lucide-react';
import { getDeviceStorageKey, getPlatformType } from './utils/platform';
import { MobileHarpBar } from './components/MobileHarpBar';

export const App: React.FC = () => {
  const platform = getPlatformType();
  const STORAGE_KEY = getDeviceStorageKey('universe_nodes_v1');
  const THEME_KEY = getDeviceStorageKey('universe_theme_v1');

  const [nodes, setNodes] = useState<CelestialNode[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_NODES;
  });

  const [themeId, setThemeId] = useState<CosmicThemeId>(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_KEY) as CosmicThemeId;
      if (savedTheme) return savedTheme;
    } catch {}
    return 'void';
  });

  const [selectedNode, setSelectedNode] = useState<CelestialNode | null>(null);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isMixerOpen, setIsMixerOpen] = useState(false);
  const [isOracleOpen, setIsOracleOpen] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [binauralMode, setBinauralMode] = useState<BinauralMode>('off');
  const [showWelcomeTip, setShowWelcomeTip] = useState(true);
  const [viewportCenter, setViewportCenter] = useState<{ x: number; y: number }>({ x: 500, y: 350 });

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nodes));
  }, [nodes]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, themeId);
  }, [themeId]);

  // Keyboard celestial harp: Keys 1 to 7 play pentatonic notes!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      const notesMap: Record<string, number> = {
        '1': 261.63, // C4
        '2': 293.66, // D4
        '3': 329.63, // E4
        '4': 392.00, // G4
        '5': 440.00, // A4
        '6': 523.25, // C5
        '7': 587.33  // D5
      };

      if (notesMap[e.key]) {
        audio.playCelestialChime(notesMap[e.key]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Ambient audio toggle
  const handleToggleAudio = () => {
    if (isAudioPlaying) {
      audio.stopAmbience();
      setIsAudioPlaying(false);
      setBinauralMode('off');
    } else {
      audio.startAmbience();
      setIsAudioPlaying(true);
    }
  };

  const handleSetBinauralMode = (mode: BinauralMode) => {
    setBinauralMode(mode);
    if (mode !== 'off' && !isAudioPlaying) {
      audio.startAmbience();
      setIsAudioPlaying(true);
    }
    audio.setBinauralMode(mode);
  };

  // Node position updates
  const handleUpdateNodePosition = (id: string, x: number, y: number) => {
    setNodes(prev =>
      prev.map(n => (n.id === id ? { ...n, x, y } : n))
    );
  };

  // Node updates & edits
  const handleUpdateNode = (updated: CelestialNode) => {
    setNodes(prev =>
      prev.map(n => (n.id === updated.id ? updated : n))
    );
    if (selectedNode?.id === updated.id) {
      setSelectedNode(updated);
    }
  };

  // Node deletion
  const handleDeleteNode = (id: string) => {
    setNodes(prev =>
      prev
        .filter(n => n.id !== id)
        .map(n => ({
          ...n,
          connections: n.connections.filter(cId => cId !== id)
        }))
    );
    if (selectedNode?.id === id) {
      setSelectedNode(null);
    }
  };

  // Add single node
  const handleAddNode = (newNode: CelestialNode) => {
    setNodes(prev => [...prev, newNode]);
    setSelectedNode(newNode);
  };

  // Add node at exact world position (from double-click, long-press, or Add Star mode)
  const handleAddNodeAtPosition = (
    worldX: number,
    worldY: number,
    customTitle?: string,
    customCategory?: import('./types').NodeCategory
  ) => {
    const proceduralNames = [
      'Aura Nexus Point',
      'Chronos Singularity',
      'Prism Gateway Alpha',
      'Starlight Archive',
      'Nebula Drift Beacon',
      'Resonance Monolith',
      'Quantum Shard',
      'Cygnus Rift Node',
      'Hyperion Outpost',
      'Elysian Stardust Shard'
    ];
    const pickedTitle = customTitle || proceduralNames[Math.floor(Math.random() * proceduralNames.length)];
    const category = customCategory || (['concept', 'lore', 'quest', 'artifact', 'memory'][Math.floor(Math.random() * 5)] as import('./types').NodeCategory);
    const baseFrequencies = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    const randomFreq = baseFrequencies[Math.floor(Math.random() * baseFrequencies.length)];

    const newNode: CelestialNode = {
      id: `node-${Date.now()}`,
      title: pickedTitle,
      category,
      content: `### ${pickedTitle}\n\n*Formed during celestial survey cycle ${nodes.length + 1}.*\n\n- Click to expand chronicle\n- Add subtasks or connections in the inspector.`,
      x: Math.round(worldX),
      y: Math.round(worldY),
      radius: category === 'artifact' ? 26 : category === 'quest' ? 24 : 22,
      frequency: randomFreq,
      color: CATEGORY_COLORS[category] || '#38bdf8',
      connections: selectedNode ? [selectedNode.id] : [],
      status: 'active',
      createdAt: new Date().toISOString()
    };

    setNodes(prev => [...prev, newNode]);
    setSelectedNode(newNode);
    audio.playCelestialChime(newNode.frequency);
  };

  // Spawn cluster of nodes from Oracle
  const handleSpawnCluster = (clusterNodes: CelestialNode[]) => {
    setNodes(prev => [...prev, ...clusterNodes]);
    if (clusterNodes.length > 0) {
      setSelectedNode(clusterNodes[0]);
    }
  };

  // Export universe JSON
  const handleExportUniverse = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(nodes, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `astralith_universe_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    audio.playCelestialChime(528);
  };

  // Import universe JSON
  const handleImportUniverse = (file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (Array.isArray(parsed)) {
          setNodes(parsed);
          audio.playResonanceChord();
        }
      } catch {
        alert('Invalid universe JSON file.');
      }
    };
    reader.readAsText(file);
  };

  // Reward on Focus Timer completion: Generate a procedural cosmic anomaly / relic!
  const handleFocusCompleted = (duration: number) => {
    const relicTitles = [
      'Chronos Core Anomaly',
      'Solar Weaver Shard',
      'Resonance Prism of Theta',
      'The Obsidian Monolith',
      'Aura Beacon Delta',
      'Quantum Stasis Ring'
    ];
    const pickedTitle = relicTitles[Math.floor(Math.random() * relicTitles.length)];
    const w = window.innerWidth;
    const h = window.innerHeight;

    const relicNode: CelestialNode = {
      id: `relic-${Date.now()}`,
      title: pickedTitle,
      category: 'artifact',
      content: `### Cosmic Anomaly Materialized!\n\nThis relic forged from **${duration} minutes** of unbroken focus.\n\n- **Resonance Harmonics:** Attuned to Deep Theta\n- **Stability:** Crystallized\n- **Word Count Potential:** Infinite`,
      x: w / 2 + (Math.random() - 0.5) * 220,
      y: h / 2 + (Math.random() - 0.5) * 220,
      radius: 28,
      frequency: 659.25,
      color: CATEGORY_COLORS['artifact'],
      connections: selectedNode ? [selectedNode.id] : ['node-1'],
      status: 'completed',
      createdAt: new Date().toISOString()
    };

    setNodes(prev => [...prev, relicNode]);
    setSelectedNode(relicNode);
  };

  const completedQuests = nodes.filter(
    n => (n.category === 'quest' || n.category === 'artifact') && n.status === 'completed'
  ).length;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#05070f] text-slate-100 select-none">
      {/* Interactive Cosmos Canvas */}
      <CosmicCanvas
        nodes={nodes}
        selectedNodeId={selectedNode?.id || null}
        onSelectNode={setSelectedNode}
        onUpdateNodePosition={handleUpdateNodePosition}
        onAddNodeAtPosition={handleAddNodeAtPosition}
        activeCategoryFilter={activeFilter}
        themeId={themeId}
        onViewportCenterChange={setViewportCenter}
      />

      {/* Top HUD Navigation */}
      <TopNav
        isAudioPlaying={isAudioPlaying}
        onToggleAudio={handleToggleAudio}
        activeFilter={activeFilter}
        onSelectFilter={setActiveFilter}
        onOpenCreate={() => setIsCommandPaletteOpen(true)}
        onOpenMixer={() => setIsMixerOpen(true)}
        onOpenOracle={() => setIsOracleOpen(true)}
        themeId={themeId}
        onSelectTheme={setThemeId}
        onExportUniverse={handleExportUniverse}
        onImportUniverse={handleImportUniverse}
        totalNodes={nodes.length}
        completedQuests={completedQuests}
      />

      {/* Focus Timer Widget (Bottom Left) */}
      <div className="absolute bottom-6 left-6 z-20">
        <FocusTimer
          onCompleteSession={handleFocusCompleted}
          binauralActive={binauralMode !== 'off'}
          onToggleBinaural={(active) => handleSetBinauralMode(active ? 'alpha' : 'off')}
        />
      </div>

      {/* Selected Node Inspector / Chronicle Drawer */}
      <NodeDrawer
        node={selectedNode}
        allNodes={nodes}
        onClose={() => setSelectedNode(null)}
        onUpdateNode={handleUpdateNode}
        onDeleteNode={handleDeleteNode}
      />

      {/* Command Palette / Synthesis Modal */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onAddNode={handleAddNode}
        existingNodesCount={nodes.length}
        viewportCenter={viewportCenter}
      />

      {/* Soundscape Mixer Modal */}
      <SoundscapeMixer
        isOpen={isMixerOpen}
        onClose={() => setIsMixerOpen(false)}
        binauralMode={binauralMode}
        onSetBinauralMode={handleSetBinauralMode}
      />

      {/* Oracle of Astralith Modal */}
      <OracleModal
        isOpen={isOracleOpen}
        onClose={() => setIsOracleOpen(false)}
        onSpawnCluster={handleSpawnCluster}
        viewportCenter={viewportCenter}
      />

      {/* Mobile Celestial Harp Touch Bar (Bottom Center for Android/Touch) */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20">
        <MobileHarpBar />
      </div>

      {/* Quick Help / Celestial Harp Badge (Bottom Right) */}
      {showWelcomeTip && (
        <div className="absolute bottom-6 right-6 z-20 glass-panel px-4 py-3 rounded-2xl border border-white/10 shadow-xl max-w-sm flex items-start gap-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <Sparkles className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div className="flex flex-col gap-1 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white">Astralith Celestial Deck</span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono tracking-wider bg-sky-500/20 text-sky-300 border border-sky-400/30 flex items-center gap-1">
                {platform === 'android' ? <Smartphone className="w-2.5 h-2.5" /> : <Monitor className="w-2.5 h-2.5" />}
                {platform === 'android' ? 'Android Edition' : 'Desktop Edition'}
              </span>
            </div>
            <span className="text-slate-400 leading-relaxed">
              {platform === 'android' ? (
                <>• Tap <strong>HARP</strong> below to play celestial chimes.<br />• Touch & drag stars to shape your galaxy.<br />• Open <strong>Mixer</strong> for acoustic spectrum waves.</>
              ) : (
                <>• Tap keys <strong>1 - 7</strong> for celestial harp notes.<br />• Explore <strong>The Oracle</strong> for interconnected clusters.<br />• Open <strong>Mixer</strong> for acoustic spectrum & Theta waves.</>
              )}
            </span>
            <button
              onClick={() => setShowWelcomeTip(false)}
              className="text-[11px] text-sky-400 hover:text-sky-300 self-start font-medium mt-1"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
