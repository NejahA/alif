import type { CelestialNode } from '../types';

export const INITIAL_NODES: CelestialNode[] = [
  {
    id: 'node-1',
    title: 'The Astral Singularity',
    category: 'lore',
    content: `### Origin of the Singularity\n\nThe zero-point coordinates from which all celestial resonance emanates. Ancient skyfarers believed this rift tethered thought to physical reality.\n\n- **Resonance frequency:** 432 Hz\n- **Stability:** Nominal\n- **Faction Affinity:** Keepers of the Core`,
    x: 450,
    y: 300,
    radius: 28,
    frequency: 432,
    color: '#38bdf8', // Sky blue
    connections: ['node-2', 'node-3', 'node-5'],
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'node-2',
    title: 'Starlight Harmonic Archive',
    category: 'concept',
    content: `### The Harmonic Matrix\n\nA theoretical framework linking acoustic frequency to mental clarity and spatial memory. Every thought generates an ambient oscillation that can be mapped into constellations.`,
    x: 650,
    y: 220,
    radius: 22,
    frequency: 528,
    color: '#a855f7', // Purple
    connections: ['node-1', 'node-4'],
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'node-3',
    title: 'Survey Outer Nebulae',
    category: 'quest',
    content: `### Deep Space Reconnaissance\n\n- [x] Calibrate binaural focus sensor\n- [ ] Traverse the obsidian rift line\n- [ ] Catalog 3 celestial anomalies\n\n*Reward upon completion: Prismatic Horizon Relic.*`,
    x: 300,
    y: 450,
    radius: 24,
    frequency: 392,
    color: '#f59e0b', // Amber
    connections: ['node-1', 'node-5'],
    status: 'active',
    relicDrop: 'Prismatic Horizon Relic',
    createdAt: new Date().toISOString()
  },
  {
    id: 'node-4',
    title: 'Chronolith of Eons',
    category: 'artifact',
    content: `### Relic of the First Dynasty\n\nAn obsidian monolith floating at zero gravity. It hums whenever an observer maintains unbroken concentration for 25 continuous minutes.`,
    x: 820,
    y: 380,
    radius: 20,
    frequency: 587,
    color: '#10b981', // Emerald
    connections: ['node-2'],
    status: 'completed',
    createdAt: new Date().toISOString()
  },
  {
    id: 'node-5',
    title: 'Chrono-Fractal Memory',
    category: 'memory',
    content: `### Memory Shard #049\n\n*"We did not build this universe to escape the present, but to anchor our focus into something infinite."*\n\nTimestamp recorded during the initial synthesis cycle.`,
    x: 220,
    y: 240,
    radius: 18,
    frequency: 330,
    color: '#ec4899', // Pink
    connections: ['node-1', 'node-3'],
    status: 'active',
    createdAt: new Date().toISOString()
  }
];

export const CATEGORY_COLORS: Record<string, string> = {
  lore: '#38bdf8',      // Cyan / Blue
  concept: '#a855f7',   // Purple
  quest: '#f59e0b',     // Amber
  artifact: '#10b981',  // Emerald
  memory: '#ec4899'     // Rose
};
