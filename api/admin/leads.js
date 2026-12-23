// GET  /api/admin/leads?status=&q=   lista os leads (mais novos primeiro)
// PATCH /api/admin/leads {id, status?, anotacao?}
// DELETE /api/admin/leads?id=        apaga um lead (pedido do titular, LGPD)
import { getSql, garantirTabelas, json, corpoJson, origemPermitida, sessaoValida, limpa } from '../_lib.js';

const STATUS = ['novo', 'contatado', 'agendado', 'descartado'];

export default async function handler(req, res) {
  if (!sessaoValida(req)) return json(res, 401, { ok: false, erro: 'login' });
  if (req.method !== 'GET' && !origemPermitida(req)) return json(res, 403, { ok: false });

  try {
    await garantirTabelas();
    const sql = getSql();

    if (req.method === 'GET') {
      const url = new URL(req.url, 'http://x');
      const status = limpa(url.searchParams.get('status'), 20);
      const q = limpa(url.searchParams.get('q'), 80);
      const filtroStatus = STATUS.includes(status) ? status : null;
      const busca = q ? '%' + q.replace(/[%_\\]/g, m => '\\' + m) + '%' : null;
      const linhas = await sql`
        SELECT id, created_at, nome, telefone, email, mensagem, status, anotacao, origem, utm_medium, utm_campaign, pagina
        FROM leads
        WHERE (${filtroStatus}::text IS NULL OR status = ${filtroStatus})
          AND (${busca}::text IS NULL OR nome ILIKE ${busca} OR telefone ILIKE ${busca} OR email ILIKE ${busca})
        ORDER BY created_at DESC
        LIMIT 500`;
      const resumo = await sql`SELECT status, count(*)::int AS n FROM leads GROUP BY status`;
      return json(res, 200, { ok: true, leads: linhas, resumo });
    }

    if (req.method === 'PATCH') {
      const b = corpoJson(req);
      const id = Number(b.id);
      if (!Number.isInteger(id) || id <= 0) return json(res, 400, { ok: false });
      if (b.status !== undefined) {
        if (!STATUS.includes(b.status)) return json(res, 400, { ok: false, erro: 'status' });
        await sql`UPDATE leads SET status = ${b.status} WHERE id = ${id}`;
      }
      if (b.anotacao !== undefined) {
        await sql`UPDATE leads SET anotacao = ${limpa(b.anotacao, 1000) || null} WHERE id = ${id}`;
      }
      return json(res, 200, { ok: true });
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://x');
      const id = Number(url.searchParams.get('id'));
      if (!Number.isInteger(id) || id <= 0) return json(res, 400, { ok: false });
      await sql`DELETE FROM leads WHERE id = ${id}`;
      return json(res, 200, { ok: true });
    }

    res.setHeader('Allow', 'GET, PATCH, DELETE');
    return json(res, 405, { ok: false });
  } catch (e) {
    console.error('leads: falha', e && e.message);
    return json(res, 500, { ok: false });
  }
}
