import type { CosmicThemeConfig, CosmicThemeId } from '../types';

export const COSMIC_THEMES: Record<CosmicThemeId, CosmicThemeConfig> = {
  void: {
    id: 'void',
    name: 'Deep Void',
    bgGradStart: '#0a0f1d',
    bgGradMid: '#05070f',
    bgGradEnd: '#020307',
    nebulaColor1: 'rgba(56, 189, 248, 0.08)',
    nebulaColor2: 'rgba(139, 92, 246, 0.05)',
    stardustColor: 'rgba(226, 232, 240, 0.7)',
    accentColor: '#38bdf8'
  },
  solar: {
    id: 'solar',
    name: 'Solar Corona',
    bgGradStart: '#1f0d0a',
    bgGradMid: '#0e0503',
    bgGradEnd: '#050201',
    nebulaColor1: 'rgba(245, 158, 11, 0.1)',
    nebulaColor2: 'rgba(239, 68, 68, 0.07)',
    stardustColor: 'rgba(254, 215, 170, 0.75)',
    accentColor: '#f59e0b'
  },
  emerald: {
    id: 'emerald',
    name: 'Cyber Aurora',
    bgGradStart: '#051814',
    bgGradMid: '#020d0a',
    bgGradEnd: '#010504',
    nebulaColor1: 'rgba(16, 185, 129, 0.09)',
    nebulaColor2: 'rgba(6, 182, 212, 0.06)',
    stardustColor: 'rgba(167, 243, 208, 0.75)',
    accentColor: '#10b981'
  },
  vesper: {
    id: 'vesper',
    name: 'Vesper Astral',
    bgGradStart: '#180720',
    bgGradMid: '#0d0312',
    bgGradEnd: '#050107',
    nebulaColor1: 'rgba(217, 70, 239, 0.09)',
    nebulaColor2: 'rgba(168, 85, 247, 0.06)',
    stardustColor: 'rgba(245, 208, 254, 0.8)',
    accentColor: '#d946ef'
  },
  monochrome: {
    id: 'monochrome',
    name: 'Phosphor CRT',
    bgGradStart: '#031408',
    bgGradMid: '#010904',
    bgGradEnd: '#000301',
    nebulaColor1: 'rgba(34, 197, 94, 0.07)',
    nebulaColor2: 'rgba(74, 222, 128, 0.04)',
    stardustColor: 'rgba(134, 239, 172, 0.8)',
    accentColor: '#22c55e'
  }
};
