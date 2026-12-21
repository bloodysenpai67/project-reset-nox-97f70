import { getHealthStatus } from '../server/noxProvider.mjs';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(getHealthStatus());
}
