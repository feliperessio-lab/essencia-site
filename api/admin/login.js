// POST /api/admin/login { senha } -> cookie de sessao (HttpOnly). Senha vem da variavel ADMIN_PASSWORD na Vercel.
import { getSql, garantirTabelas, ipDe, hashIp, json, corpoJson, origemPermitida, criarSessao, cookieSessao, senhaConfere } from '../_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false });
  }
  if (!origemPermitida(req)) return json(res, 403, { ok: false });
  if (!process.env.ADMIN_PASSWORD) return json(res, 503, { ok: false, erro: 'sem_senha_configurada' });

  try {
    await garantirTabelas();
    const sql = getSql();
    const ip = hashIp(ipDe(req));
    const r = await sql`SELECT count(*)::int AS n FROM login_falhas WHERE ip_hash = ${ip} AND created_at > now() - interval '15 minutes'`;
    if (r[0].n >= 8) return json(res, 429, { ok: false, erro: 'muitas_tentativas' });

    const { senha } = corpoJson(req);
    if (!senhaConfere(senha || '')) {
      await sql`INSERT INTO login_falhas (ip_hash) VALUES (${ip})`;
      return json(res, 401, { ok: false });
    }
    res.setHeader('Set-Cookie', cookieSessao(criarSessao()));
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error('login: falha', e && e.message);
    return json(res, 500, { ok: false });
  }
}
