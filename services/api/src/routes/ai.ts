import { Router } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';
import eventClassifier from '../services/ai/eventClassifier.js';
import inventoryRecommender from '../services/ai/inventoryRecommender.js';
import staffingSuggestions from '../services/ai/staffingSuggestions.js';

const router = Router();

// All AI routes require authentication
router.use(authenticateToken);

// POST /api/ai/classify-event - Classify event type
router.post('/classify-event', async (req: AuthRequest, res) => {
  try {
    const { name, description, expectedAttendance, duration, metadata } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Event name is required' });
    }

    const classification = await eventClassifier.classifyEvent({
      name,
      description,
      expectedAttendance,
      duration,
      metadata,
    });

    res.json(classification);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/ai/recommend-inventory - Get inventory recommendations
router.post('/recommend-inventory', async (req: AuthRequest, res) => {
  try {
    const { eventType, expectedAttendance, duration, zones, assets } = req.body;

    if (!eventType || !expectedAttendance || !duration) {
      return res.status(400).json({ error: 'eventType, expectedAttendance, and duration are required' });
    }

    const recommendations = await inventoryRecommender.recommendInventory({
      eventType,
      expectedAttendance: parseInt(expectedAttendance, 10),
      duration: parseFloat(duration),
      zones: zones || [],
      assets: assets || [],
    });

    res.json(recommendations);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/ai/suggest-staffing - Get staffing suggestions
router.post('/suggest-staffing', async (req: AuthRequest, res) => {
  try {
    const { eventType, expectedAttendance, duration, zones, assets } = req.body;

    if (!eventType || !expectedAttendance || !duration) {
      return res.status(400).json({ error: 'eventType, expectedAttendance, and duration are required' });
    }

    const suggestions = await staffingSuggestions.suggestStaffing({
      eventType,
      expectedAttendance: parseInt(expectedAttendance, 10),
      duration: parseFloat(duration),
      zones: zones || [],
      assets: assets || [],
    });

    res.json(suggestions);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

