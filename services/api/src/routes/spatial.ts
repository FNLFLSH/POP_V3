import { Router } from 'express';
import { authenticateToken, requireBusiness, AuthRequest } from '../middleware/auth.js';
import spatialService from '../services/spatial.js';

const router = Router();

// All spatial routes require authentication and business association
router.use(authenticateToken);
router.use(requireBusiness);

// GET /api/host/events/:id/spatial - Get spatial configuration
router.get('/events/:id/spatial', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const config = await spatialService.getSpatialConfig(id, req.user.business_id);

    if (!config) {
      return res.status(404).json({ error: 'Event not found' });
    }

    res.json({ spatial_config: config });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/host/events/:id/spatial - Update spatial configuration
router.put('/events/:id/spatial', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const { zones, assets } = req.body;

    const config = await spatialService.updateSpatialConfig(id, req.user.business_id, {
      zones,
      assets,
    });

    res.json({ spatial_config: config });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// GET /api/host/events/:id/roles - Get role configurations
router.get('/events/:id/roles', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const roles = await spatialService.getRoleConfigs(id, req.user.business_id);

    res.json({ roles });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/host/events/:id/roles - Update role configurations
router.put('/events/:id/roles', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const { roles } = req.body;

    if (!Array.isArray(roles)) {
      return res.status(400).json({ error: 'Roles must be an array' });
    }

    const updatedRoles = await spatialService.updateRoleConfigs(id, req.user.business_id, roles);

    res.json({ roles: updatedRoles });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

export default router;

