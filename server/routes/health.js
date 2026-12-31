import { Router } from 'express';
import { getDbStatus } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDbStatus();
  res.status(200).json({
    status: 'ok',
    service: 'dream-desktop-api',
    apiVersion: 'v1',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: db
  });
});

export default router;
