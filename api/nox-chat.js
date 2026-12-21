import { handleNoxChatRequest } from '../server/noxProvider.mjs';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  const result = await handleNoxChatRequest(req.body);
  res.setHeader('Cache-Control', 'no-store');
  res.status(result.status).json(result.body);
}
