export type NodeCategory = 'lore' | 'quest' | 'concept' | 'memory' | 'artifact';

export type CosmicThemeId = 'void' | 'solar' | 'emerald' | 'vesper' | 'monochrome';

export interface SubTask {
  id: string;
  text: string;
  done: boolean;
}

export type StarTier = 'proto' | 'radiant' | 'pulsar';

export interface CelestialNode {
  id: string;
  title: string;
  category: NodeCategory;
  content: string;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  radius: number;
  frequency: number; // Hz for Web Audio tone
  color: string;
  connections: string[];
  status?: 'active' | 'completed' | 'dormant';
  relicDrop?: string;
  subtasks?: SubTask[];
  createdAt: string;
}

export interface CosmicThemeConfig {
  id: CosmicThemeId;
  name: string;
  bgGradStart: string;
  bgGradMid: string;
  bgGradEnd: string;
  nebulaColor1: string;
  nebulaColor2: string;
  stardustColor: string;
  accentColor: string;
}

export interface AmbientAudioState {
  isPlaying: boolean;
  droneVolume: number;
  binauralMode: 'theta' | 'alpha' | 'gamma' | 'off';
  windVolume: number;
  masterVolume: number;
}
