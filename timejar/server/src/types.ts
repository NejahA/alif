export const CAPSULE_MOODS = [
  'hopeful',
  'curious',
  'grateful',
  'ambitious',
  'reflective',
] as const;

export type CapsuleMood = (typeof CAPSULE_MOODS)[number];

export type CapsuleStatus = 'sealed' | 'ready' | 'unsealed';

export interface CapsuleRecord {
  id: string;
  title: string;
  message: string;
  prompt: string | null;
  mood: CapsuleMood;
  createdAt: string;
  unlockAt: string;
  unsealedAt: string | null;
  reflection: string | null;
  reflectedAt: string | null;
}

export interface CapsuleView {
  id: string;
  title: string;
  /** Masked as null until the capsule is unsealed. */
  message: string | null;
  prompt: string | null;
  mood: CapsuleMood;
  status: CapsuleStatus;
  createdAt: string;
  unlockAt: string;
  unsealedAt: string | null;
  reflection: string | null;
  reflectedAt: string | null;
  remainingMs: number;
  progress: number;
}

export interface CapsuleStats {
  total: number;
  sealed: number;
  ready: number;
  unsealed: number;
  reflected: number;
  byMood: Record<CapsuleMood, number>;
  nextUnlock: {
    id: string;
    title: string;
    unlockAt: string;
    remainingMs: number;
  } | null;
}

export interface CreateCapsuleInput {
  title: string;
  message: string;
  prompt?: string | null;
  mood: CapsuleMood;
  unlockAt: string;
}
