import { Router } from 'express';
import authService from '../services/auth.js';

const router = Router();

// POST /api/auth/signup - Password-based signup
router.post('/signup', async (req, res) => {
  try {
    const { email, password, business_name, owner_email, role } = req.body;

    if (!email || !password || !business_name) {
      return res.status(400).json({ error: 'Email, password, and business_name are required' });
    }

    const userRole = role === 'admin' ? 'admin' : 'host';
    const result = await authService.signup(email, password, business_name, owner_email, userRole);
    res.status(201).json(result);
  } catch (error: any) {
    // Handle duplicate email or business name errors
    if (
      error.message.includes('email already exists') ||
      error.message.includes('business with this name already exists')
    ) {
      return res.status(409).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// POST /api/auth/login - Password-based login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await authService.login(email, password);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// POST /api/auth/magic-link - Generate magic link
router.post('/magic-link', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const magicLink = await authService.generateMagicLink(email);
    // In production, send email. For now, return link (remove in production)
    res.json({ magic_link: magicLink, message: 'Magic link generated (dev mode)' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/auth/magic-link/verify - Verify magic link
router.get('/magic-link/verify', async (req, res) => {
  try {
    const { token } = req.query;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Token is required' });
    }

    const result = await authService.verifyMagicLink(token);
    res.json(result);
  } catch (error: any) {
    res.status(401).json({ error: error.message });
  }
});

// POST /api/auth/forgot-password - Request password reset
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const resetLink = await authService.requestPasswordReset(email);
    
    // Always return success (don't reveal if user exists)
    // In production, send email. For now, return link (remove in production)
    res.json({ 
      message: 'If an account exists with this email, a password reset link has been sent.',
      reset_link: resetLink // Remove this in production, only for dev
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/auth/reset-password - Reset password with token
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ error: 'Token and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    await authService.resetPassword(token, password);
    res.json({ message: 'Password reset successful. You can now login with your new password.' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default router;

