import express from 'express';
import {
  getAllUsers,
  getUserById,
  addSession,
  updateProfile,
} from '../controllers/userController.js';

const router = express.Router();

// GET  /api/users          — all users
router.get('/', getAllUsers);

// GET  /api/users/:id      — single user
router.get('/:id', getUserById);

// POST /api/users/:id/sessions — append new session + recompute milestones
router.post('/:id/sessions', addSession);

// PATCH /api/users/:id/profile — update therapist notes / profile fields
router.patch('/:id/profile', updateProfile);

export default router;
