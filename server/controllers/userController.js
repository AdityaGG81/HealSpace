/**
 * HealSpace — User Controller
 *
 * Thin HTTP layer only: parse request → delegate to services → send response.
 * Zero business logic lives here.
 */

import { readFile, writeFile } from 'fs/promises';
import { fileURLToPath } from 'url';
import path from 'path';

import {
  validateSessionPayload,
  buildSession,
  checkNewMilestones,
  buildAdaptiveProfileUpdate,
  computeProgressScore,
} from '../services/sessionService.js';
import { getRecommendedIntensity } from '../services/decisionEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, '../data/users.json');

// ── Data helpers (data-access layer, stays in controller) ──────────────────
async function readData() {
  const raw = await readFile(DATA_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function writeData(data) {
  await writeFile(DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ── GET /api/users ─────────────────────────────────────────────────────────
export async function getAllUsers(_req, res, next) {
  try {
    const { users } = await readData();
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

// ── GET /api/users/:id ─────────────────────────────────────────────────────
export async function getUserById(req, res, next) {
  try {
    const { users } = await readData();
    const user = users.find(u => u.id === req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

// ── POST /api/users/:id/sessions ───────────────────────────────────────────
export async function addSession(req, res, next) {
  try {
    // 1. Validate
    validateSessionPayload(req.body);

    // 2. Load data
    const db  = await readData();
    const idx = db.users.findIndex(u => u.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'User not found' });

    const user = db.users[idx];

    // 3. Build session record
    const newSession = buildSession(user, req.body);
    const newTotal   = user.sessions.length + 1;

    // 4. Milestones
    const newMilestones = checkNewMilestones(user, newSession, newTotal);

    // 5. Adaptive profile
    const profileUpdate = buildAdaptiveProfileUpdate(user, newSession);

    // 6. Progress score (trend-based)
    const progressScore = computeProgressScore(user, newSession);

    // 7. Commit to in-memory db
    db.users[idx] = {
      ...user,
      sessions: [...user.sessions, newSession],
      milestones: [...user.milestones, ...newMilestones],
      adaptiveProfile: {
        ...user.adaptiveProfile,
        ...profileUpdate,
        progressScore,
      },
    };

    // 8. Persist
    await writeData(db);

    // 9. Decision engine → recommended intensity for next session
    const recommendedIntensity = await getRecommendedIntensity(newSession, user);

    // 10. Respond
    res.status(201).json({
      success: true,
      data: db.users[idx],
      newMilestones,
      recommendedIntensity,
    });
  } catch (err) {
    next(err);
  }
}

// ── PATCH /api/users/:id/profile ───────────────────────────────────────────
export async function updateProfile(req, res, next) {
  try {
    const db  = await readData();
    const idx = db.users.findIndex(u => u.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false, message: 'User not found' });

    const allowed = ['therapistNotes', 'sensitivityLevel', 'triggerType', 'traumaType'];
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([k]) => allowed.includes(k))
    );

    db.users[idx] = { ...db.users[idx], ...updates };
    await writeData(db);
    res.json({ success: true, data: db.users[idx] });
  } catch (err) {
    next(err);
  }
}
