import { json, cookieLimpo } from '../_lib.js';

export default function handler(req, res) {
  res.setHeader('Set-Cookie', cookieLimpo());
  return json(res, 200, { ok: true });
}
