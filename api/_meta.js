// API de Conversoes da Meta: envia pelo servidor o mesmo evento que o Pixel envia pelo navegador.
// O event_id igual nos dois lados faz a Meta contar uma vez so.
// Nao enviamos nome, telefone, e-mail nem mensagem: so IP, navegador e os cookies da propria Meta.
// Sem META_CAPI_TOKEN nas variaveis da Vercel, nada e enviado e o site segue normal.
import { ipDe, limpa } from './_lib.js';

const PIXEL_PADRAO = '1474197680997648';
const VERSAO = 'v24.0';

export async function enviarMeta(req, evento, meta) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token || !meta || typeof meta !== 'object') return 'desligado';
  const id = limpa(meta.id, 80);
  if (!/^[\w-]{8,80}$/.test(id)) return 'sem_id';

  const user_data = {};
  const ip = ipDe(req);
  if (ip !== 'desconhecido') user_data.client_ip_address = ip;
  const ua = limpa(req.headers['user-agent'], 500);
  if (ua) user_data.client_user_agent = ua;
  const fbp = limpa(meta.fbp, 100), fbc = limpa(meta.fbc, 500);
  if (/^fb\.\d\./.test(fbp)) user_data.fbp = fbp;
  if (/^fb\.\d\./.test(fbc)) user_data.fbc = fbc;

  let url = 'https://odontologiaessencia.ia.br/';
  try { const u = new URL(limpa(meta.url, 300)); if (/(^|\.)odontologiaessencia\.ia\.br$/.test(u.hostname)) url = u.origin + u.pathname; } catch {}

  const corpo = { data: [{ event_name: evento, event_time: Math.floor(Date.now() / 1000), event_id: id, action_source: 'website', event_source_url: url, user_data }] };
  if (process.env.META_CAPI_TESTE) corpo.test_event_code = process.env.META_CAPI_TESTE;

  try {
    const r = await fetch(`https://graph.facebook.com/${VERSAO}/${process.env.META_PIXEL_ID || PIXEL_PADRAO}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(2500)
    });
    if (!r.ok) { console.error('meta capi: status', r.status); return 'erro'; }
    return 'enviado';
  } catch (e) {
    console.error('meta capi: falha', e && e.name);
    return 'erro';
  }
}
