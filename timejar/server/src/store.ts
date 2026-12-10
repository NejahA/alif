import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  CAPSULE_MOODS,
  type CapsuleMood,
  type CapsuleRecord,
  type CapsuleStats,
  type CapsuleStatus,
  type CapsuleView,
  type CreateCapsuleInput,
} from './types.js';

export const WRITING_PROMPTS: string[] = [
  'What problem feels huge right now that future-me will probably smile about?',
  'Describe today in three vivid sensory details.',
  'What risk am I glad I took (or wish I was braver about)?',
  'Who showed up for me lately, and what do I want to remember about them?',
  'What is one habit or project I hope is thriving when this opens?',
];

export function computeCapsuleStatus(
  record: CapsuleRecord,
  nowMs: number,
): CapsuleStatus {
  if (record.unsealedAt !== null) {
    return 'unsealed';
  }
  const unlockMs = Date.parse(record.unlockAt);
  return nowMs >= unlockMs ? 'ready' : 'sealed';
}

export function toCapsuleView(
  record: CapsuleRecord,
  nowMs: number = Date.now(),
): CapsuleView {
  const createdMs = Date.parse(record.createdAt);
  const unlockMs = Date.parse(record.unlockAt);
  const status = computeCapsuleStatus(record, nowMs);
  const remainingMs = Math.max(0, unlockMs - nowMs);
  const totalSpanMs = Math.max(1, unlockMs - createdMs);
  const progress =
    status === 'sealed'
      ? Math.min(1, Math.max(0, (nowMs - createdMs) / totalSpanMs))
      : 1;

  return {
    id: record.id,
    title: record.title,
    message: status === 'unsealed' ? record.message : null,
    prompt: record.prompt,
    mood: record.mood,
    status,
    createdAt: record.createdAt,
    unlockAt: record.unlockAt,
    unsealedAt: record.unsealedAt,
    reflection: record.reflection,
    reflectedAt: record.reflectedAt,
    remainingMs,
    progress,
  };
}

function buildSeedRecords(nowMs: number): CapsuleRecord[] {
  const hour = 60 * 60 * 1000;
  const day = 24 * hour;

  return [
    {
      id: 'seed-ready-1',
      title: 'A Note for the Next Chapter',
      message:
        'Remember how nervous you felt before launching this project? You still shipped it anyway. Take a breath and celebrate how far you have come.',
      prompt: 'What risk am I glad I took (or wish I was braver about)?',
      mood: 'hopeful',
      createdAt: new Date(nowMs - 3 * day).toISOString(),
      unlockAt: new Date(nowMs - 2 * hour).toISOString(),
      unsealedAt: null,
      reflection: null,
      reflectedAt: null,
    },
    {
      id: 'seed-sealed-1',
      title: 'Seven-Day Sprint Check-In',
      message:
        'Did you keep the momentum going this week without burning out? Check your journal and reward yourself with an unplugged evening.',
      prompt: 'What is one habit or project I hope is thriving when this opens?',
      mood: 'ambitious',
      createdAt: new Date(nowMs - day).toISOString(),
      unlockAt: new Date(nowMs + 6 * day).toISOString(),
      unsealedAt: null,
      reflection: null,
      reflectedAt: null,
    },
    {
      id: 'seed-unsealed-1',
      title: 'Rainy Afternoon Gratitude',
      message:
        'Coffee on the desk, rain tapping the window, and a quiet hour to think clearly. Today felt small in the best possible way.',
      prompt: 'Describe today in three vivid sensory details.',
      mood: 'grateful',
      createdAt: new Date(nowMs - 14 * day).toISOString(),
      unlockAt: new Date(nowMs - 7 * day).toISOString(),
      unsealedAt: new Date(nowMs - 6 * day).toISOString(),
      reflection:
        'Reading this back made me slow down and make time for another quiet morning.',
      reflectedAt: new Date(nowMs - 5 * day).toISOString(),
    },
  ];
}

export interface CapsuleStoreOptions {
  filePath?: string | null;
  seed?: boolean;
  now?: () => number;
}

export class CapsuleStore {
  private readonly filePath: string | null;
  private readonly shouldSeed: boolean;
  private readonly now: () => number;
  private records: CapsuleRecord[] = [];
  private initialized = false;

  constructor(options: CapsuleStoreOptions = {}) {
    this.filePath = options.filePath ?? null;
    this.shouldSeed = options.seed ?? true;
    this.now = options.now ?? (() => Date.now());
  }

  async init(): Promise<void> {
    if (this.initialized) return;

    if (this.filePath) {
      try {
        const raw = await fs.readFile(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          this.records = parsed as CapsuleRecord[];
          this.initialized = true;
          return;
        }
      } catch (err) {
        const code = (err as NodeJS.ErrnoException).code;
        if (code !== 'ENOENT') {
          throw err;
        }
      }
    }

    this.records = this.shouldSeed ? buildSeedRecords(this.now()) : [];
    this.initialized = true;
    await this.persist();
  }

  private async persist(): Promise<void> {
    if (!this.filePath) return;
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tempPath = `${this.filePath}.tmp`;
    await fs.writeFile(
      tempPath,
      JSON.stringify(this.records, null, 2),
      'utf8',
    );
    await fs.rename(tempPath, this.filePath);
  }

  async list(filters?: {
    status?: CapsuleStatus;
    mood?: CapsuleMood;
  }): Promise<CapsuleView[]> {
    await this.init();
    const nowMs = this.now();
    let views = this.records.map((r) => toCapsuleView(r, nowMs));

    if (filters?.status) {
      views = views.filter((v) => v.status === filters.status);
    }
    if (filters?.mood) {
      views = views.filter((v) => v.mood === filters.mood);
    }

    const rank: Record<CapsuleStatus, number> = {
      ready: 0,
      sealed: 1,
      unsealed: 2,
    };

    views.sort((a, b) => {
      if (rank[a.status] !== rank[b.status]) {
        return rank[a.status] - rank[b.status];
      }
      if (a.status === 'sealed') {
        return Date.parse(a.unlockAt) - Date.parse(b.unlockAt);
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });

    return views;
  }

  async getById(id: string): Promise<CapsuleView | null> {
    await this.init();
    const record = this.records.find((r) => r.id === id);
    return record ? toCapsuleView(record, this.now()) : null;
  }

  async create(input: CreateCapsuleInput): Promise<CapsuleView> {
    await this.init();
    const nowMs = this.now();
    const record: CapsuleRecord = {
      id: randomUUID(),
      title: input.title.trim(),
      message: input.message.trim(),
      prompt: input.prompt?.trim() ? input.prompt.trim() : null,
      mood: input.mood,
      createdAt: new Date(nowMs).toISOString(),
      unlockAt: new Date(input.unlockAt).toISOString(),
      unsealedAt: null,
      reflection: null,
      reflectedAt: null,
    };

    this.records.push(record);
    await this.persist();
    return toCapsuleView(record, nowMs);
  }

  async unseal(
    id: string,
  ): Promise<
    | { ok: true; capsule: CapsuleView }
    | { ok: false; reason: 'not_found' }
    | { ok: false; reason: 'locked'; remainingMs: number; unlockAt: string }
  > {
    await this.init();
    const record = this.records.find((r) => r.id === id);
    if (!record) {
      return { ok: false, reason: 'not_found' };
    }

    const nowMs = this.now();
    const unlockMs = Date.parse(record.unlockAt);
    if (nowMs < unlockMs && record.unsealedAt === null) {
      return {
        ok: false,
        reason: 'locked',
        remainingMs: unlockMs - nowMs,
        unlockAt: record.unlockAt,
      };
    }

    if (record.unsealedAt === null) {
      record.unsealedAt = new Date(nowMs).toISOString();
      await this.persist();
    }

    return { ok: true, capsule: toCapsuleView(record, nowMs) };
  }

  async reflect(
    id: string,
    reflection: string,
  ): Promise<
    | { ok: true; capsule: CapsuleView }
    | { ok: false; reason: 'not_found' | 'not_unsealed' }
  > {
    await this.init();
    const record = this.records.find((r) => r.id === id);
    if (!record) {
      return { ok: false, reason: 'not_found' };
    }
    if (record.unsealedAt === null) {
      return { ok: false, reason: 'not_unsealed' };
    }

    const nowMs = this.now();
    record.reflection = reflection.trim();
    record.reflectedAt = new Date(nowMs).toISOString();
    await this.persist();

    return { ok: true, capsule: toCapsuleView(record, nowMs) };
  }

  async delete(id: string): Promise<boolean> {
    await this.init();
    const idx = this.records.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    this.records.splice(idx, 1);
    await this.persist();
    return true;
  }

  async stats(): Promise<CapsuleStats> {
    await this.init();
    const nowMs = this.now();
    const views = this.records.map((r) => toCapsuleView(r, nowMs));

    const byMood = Object.fromEntries(
      CAPSULE_MOODS.map((m) => [m, 0]),
    ) as Record<CapsuleMood, number>;

    let sealed = 0;
    let ready = 0;
    let unsealed = 0;
    let reflected = 0;

    for (const v of views) {
      byMood[v.mood] += 1;
      if (v.status === 'sealed') sealed += 1;
      else if (v.status === 'ready') ready += 1;
      else unsealed += 1;

      if (v.reflection !== null) reflected += 1;
    }

    const nextSealed = views
      .filter((v) => v.status === 'sealed')
      .sort((a, b) => a.remainingMs - b.remainingMs)[0];

    return {
      total: views.length,
      sealed,
      ready,
      unsealed,
      reflected,
      byMood,
      nextUnlock: nextSealed
        ? {
            id: nextSealed.id,
            title: nextSealed.title,
            unlockAt: nextSealed.unlockAt,
            remainingMs: nextSealed.remainingMs,
          }
        : null,
    };
  }
}
