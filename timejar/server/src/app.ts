import cors from 'cors';
import express, { type Express } from 'express';
import { z } from 'zod';
import { CapsuleStore, WRITING_PROMPTS } from './store.js';
import { CAPSULE_MOODS, type CapsuleMood, type CapsuleStatus } from './types.js';

const createCapsuleSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(120),
    message: z.string().trim().min(1, 'Message is required').max(4000),
    prompt: z.string().trim().max(240).optional().nullable(),
    mood: z.enum(CAPSULE_MOODS),
    unlockAt: z.string().datetime().optional(),
    unlockInSeconds: z.number().int().min(1).max(315360000).optional(),
  })
  .refine((data) => data.unlockAt !== undefined || data.unlockInSeconds !== undefined, {
    message: 'Either unlockAt or unlockInSeconds must be provided',
  });

const reflectSchema = z.object({
  reflection: z.string().trim().min(1, 'Reflection cannot be empty').max(2000),
});

export function createApp(
  store: CapsuleStore,
  options: { now?: () => number } = {},
): Express {
  const app = express();
  const now = options.now ?? (() => Date.now());

  app.use(cors());
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'timejar-server',
      now: new Date(now()).toISOString(),
    });
  });

  app.get('/api/prompts', (_req, res) => {
    res.json({ prompts: WRITING_PROMPTS });
  });

  app.get('/api/stats', async (_req, res, next) => {
    try {
      const stats = await store.stats();
      res.json(stats);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/capsules', async (req, res, next) => {
    try {
      const statusParam = req.query.status as string | undefined;
      const moodParam = req.query.mood as string | undefined;

      const validStatuses: CapsuleStatus[] = ['sealed', 'ready', 'unsealed'];
      if (statusParam && !validStatuses.includes(statusParam as CapsuleStatus)) {
        res.status(400).json({ error: 'Invalid status filter' });
        return;
      }

      if (moodParam && !CAPSULE_MOODS.includes(moodParam as CapsuleMood)) {
        res.status(400).json({ error: 'Invalid mood filter' });
        return;
      }

      const capsules = await store.list({
        status: statusParam as CapsuleStatus | undefined,
        mood: moodParam as CapsuleMood | undefined,
      });
      res.json({ capsules });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/capsules/:id', async (req, res, next) => {
    try {
      const capsule = await store.getById(req.params.id);
      if (!capsule) {
        res.status(404).json({ error: 'Capsule not found' });
        return;
      }
      res.json({ capsule });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/capsules', async (req, res, next) => {
    try {
      const parsed = createCapsuleSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
        return;
      }

      const { title, message, prompt, mood, unlockAt, unlockInSeconds } =
        parsed.data;

      const nowMs = now();
      const targetUnlockMs =
        unlockInSeconds !== undefined
          ? nowMs + unlockInSeconds * 1000
          : Date.parse(unlockAt!);

      if (!Number.isFinite(targetUnlockMs) || targetUnlockMs <= nowMs) {
        res.status(400).json({
          error: 'unlockAt must be in the future',
        });
        return;
      }

      const capsule = await store.create({
        title,
        message,
        prompt,
        mood,
        unlockAt: new Date(targetUnlockMs).toISOString(),
      });

      res.status(201).json({ capsule });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/capsules/:id/unseal', async (req, res, next) => {
    try {
      const result = await store.unseal(req.params.id);
      if (!result.ok) {
        if (result.reason === 'not_found') {
          res.status(404).json({ error: 'Capsule not found' });
          return;
        }
        res.status(423).json({
          error: 'Capsule is still time-locked',
          remainingMs: result.remainingMs,
          unlockAt: result.unlockAt,
        });
        return;
      }
      res.json({ capsule: result.capsule });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/capsules/:id/reflect', async (req, res, next) => {
    try {
      const parsed = reflectSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: parsed.error.flatten(),
        });
        return;
      }

      const result = await store.reflect(req.params.id, parsed.data.reflection);
      if (!result.ok) {
        if (result.reason === 'not_found') {
          res.status(404).json({ error: 'Capsule not found' });
          return;
        }
        res.status(409).json({
          error: 'Capsule must be unsealed before adding a reflection',
        });
        return;
      }

      res.json({ capsule: result.capsule });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/capsules/:id', async (req, res, next) => {
    try {
      const deleted = await store.delete(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'Capsule not found' });
        return;
      }
      res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      next(err);
    }
  });

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      console.error(err);
      res.status(500).json({ error: 'Internal server error' });
    },
  );

  return app;
}
