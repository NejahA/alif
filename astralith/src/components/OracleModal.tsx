import React, { useState } from 'react';
import { X, Sparkles, Orbit, Layers } from 'lucide-react';
import type { CelestialNode } from '../types';
import { CATEGORY_COLORS } from '../data/initialNodes';
import { audio } from '../audio/AudioEngine';
import confetti from 'canvas-confetti';

interface OracleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSpawnCluster: (newNodes: CelestialNode[]) => void;
  viewportCenter?: { x: number; y: number };
}

const CLUSTERS = [
  {
    id: 'cyber-syndicate',
    title: 'Neon Nexus Syndicate',
    desc: '4 interconnected stars mapping a high-tech underground syndicate, mainframe relic, and subroutines.',
    category: 'lore',
    nodes: [
      { title: 'The Obsidian Core', cat: 'lore', offset: { x: -80, y: -70 }, freq: 440, content: 'Central neural mainframe storing banned biometric logs.' },
      { title: 'Syndicate Operatives', cat: 'concept', offset: { x: 70, y: -50 }, freq: 520, content: 'Underground faction dedicated to decentralizing the orbital grid.' },
      { title: 'Decrypt Cipher Relic', cat: 'quest', offset: { x: -60, y: 80 }, freq: 390, content: '- [ ] Bypass perimeter firewall\n- [ ] Extract shard 7B' },
      { title: 'Memory of the Blackout', cat: 'memory', offset: { x: 90, y: 70 }, freq: 660, content: 'The night all orbital stations went silent simultaneously.' }
    ]
  },
  {
    id: 'deep-worldbuilding',
    title: 'Arcane Eldritch Realm',
    desc: '4 stars featuring ancient pantheons, forgotten catacombs, and a celestial talisman.',
    category: 'lore',
    nodes: [
      { title: 'The Celestial Wellspring', cat: 'concept', offset: { x: 0, y: -90 }, freq: 528, content: 'The primordial font of resonance that weaves mortal fates.' },
      { title: 'Temple of the Forgotten Saint', cat: 'lore', offset: { x: -90, y: 20 }, freq: 350, content: 'Submerged deep within the shimmering rift basin.' },
      { title: 'Retrieve Opal Talisman', cat: 'quest', offset: { x: 90, y: 20 }, freq: 432, content: 'Unearth the sacred talisman before the lunar eclipse.' },
      { title: 'Talisman of Vesper', cat: 'artifact', offset: { x: 0, y: 90 }, freq: 659, content: 'A relic that reflects only what lies three seconds in the future.' }
    ]
  },
  {
    id: 'software-epic',
    title: 'Engineering Milestone Epic',
    desc: '4 stars framing an entire technical sprint: Architecture, Prototype, Core Feature, and Review.',
    category: 'quest',
    nodes: [
      { title: 'System Architecture v2', cat: 'concept', offset: { x: -90, y: -60 }, freq: 440, content: 'Modular micro-service contracts and offline IndexedDB sync schema.' },
      { title: 'Build Audio DSP Pipeline', cat: 'quest', offset: { x: 90, y: -60 }, freq: 587, content: '- [ ] Low-pass filter sweeps\n- [ ] Stereo panner for binaural waves' },
      { title: 'Canvas Physics Optimization', cat: 'quest', offset: { x: -90, y: 70 }, freq: 392, content: 'Optimize force-directed links and QuadTree spatial partitioning.' },
      { title: 'Production Release Candidate', cat: 'artifact', offset: { x: 90, y: 70 }, freq: 659, content: 'Shipped with 0 known defects and clean audit.' }
    ]
  }
];

export const OracleModal: React.FC<OracleModalProps> = ({
  isOpen,
  onClose,
  onSpawnCluster,
  viewportCenter
}) => {
  const [oracleWisdom, setOracleWisdom] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSpawn = (cluster: typeof CLUSTERS[0]) => {
    const cx = viewportCenter?.x ?? (window.innerWidth / 2);
    const cy = viewportCenter?.y ?? (window.innerHeight / 2);
    const centerX = cx + (Math.random() - 0.5) * 120;
    const centerY = cy + (Math.random() - 0.5) * 120;
    const timestamp = Date.now();

    const createdIds: string[] = [];
    const newNodes: CelestialNode[] = cluster.nodes.map((n, idx) => {
      const id = `node-${timestamp}-${idx}`;
      createdIds.push(id);
      return {
        id,
        title: n.title,
        category: n.cat as any,
        content: n.content,
        x: centerX + n.offset.x,
        y: centerY + n.offset.y,
        radius: n.cat === 'artifact' ? 26 : 22,
        frequency: n.freq,
        color: CATEGORY_COLORS[n.cat] || '#38bdf8',
        connections: [],
        status: 'active',
        createdAt: new Date().toISOString()
      };
    });

    // Interconnect the cluster!
    for (let i = 0; i < newNodes.length; i++) {
      const nextIdx = (i + 1) % newNodes.length;
      newNodes[i].connections.push(newNodes[nextIdx].id);
      if (i === 0 && newNodes.length > 2) {
        newNodes[i].connections.push(newNodes[2].id);
      }
    }

    onSpawnCluster(newNodes);
    audio.playResonanceChord();
    confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
    onClose();
  };

  const PROMPTS = [
    "What ancient oath binds the two closest factions together across the rift?",
    "If your current project had an arcane counterpart, what relic would it protect?",
    "Every star in this universe vibrates with an unspoken priority. Which one will you finish today?",
    "The noise of the world is only frequency waiting to be tuned."
  ];

  const handleAskOracle = () => {
    const randomPrompt = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    setOracleWisdom(randomPrompt);
    audio.playCelestialChime(528);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel w-full max-w-lg rounded-2xl border border-white/10 p-6 shadow-2xl flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center gap-2 text-white font-semibold tracking-wide">
            <Orbit className="w-5 h-5 text-purple-400" />
            <span>The Oracle of Astralith</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Oracle Prompt Generator */}
        <div className="bg-purple-950/20 border border-purple-500/20 rounded-xl p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Whispers of the Void
            </span>
            <button
              onClick={handleAskOracle}
              className="text-xs text-sky-400 hover:text-sky-300 font-medium underline"
            >
              Consult Oracle
            </button>
          </div>
          <p className="text-xs text-slate-300 italic leading-relaxed">
            {oracleWisdom || '"Press Consult Oracle to receive a creative spark or contemplation prompt."'}
          </p>
        </div>

        {/* Constellation Cluster Spawners */}
        <div className="flex flex-col gap-2">
          <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-sky-400" /> Materialize Pre-Formed Constellation Clusters
          </label>
          <div className="flex flex-col gap-2">
            {CLUSTERS.map(cluster => (
              <div
                key={cluster.id}
                className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 transition flex items-center justify-between gap-3"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-semibold text-white">{cluster.title}</span>
                  <span className="text-[11px] text-slate-400">{cluster.desc}</span>
                </div>
                <button
                  onClick={() => handleSpawn(cluster)}
                  className="px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-medium border border-sky-500/30 shrink-0 transition"
                >
                  Spawn (4 Stars)
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-white/5 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
