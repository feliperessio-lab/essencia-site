// POST /api/evento : repassa a Meta (API de Conversoes) o clique no WhatsApp. Nao grava nada no banco.
import { json, corpoJson, origemPermitida } from './_lib.js';
import { enviarMeta } from './_meta.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false, erro: 'metodo' });
  }
  if (!(req.headers.origin || req.headers.referer) || !origemPermitida(req)) return json(res, 403, { ok: false, erro: 'origem' });
  const b = corpoJson(req);
  if (b.evento !== 'Contact') return json(res, 400, { ok: false, erro: 'evento' });
  await enviarMeta(req, 'Contact', b.meta);
  return json(res, 200, { ok: true });
}
