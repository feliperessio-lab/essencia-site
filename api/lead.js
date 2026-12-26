// POST /api/lead : recebe o formulario do site e grava o lead no Postgres (Neon).
import { getSql, garantirTabelas, ipDe, hashIp, json, corpoJson, origemPermitida, limpa } from './_lib.js';
import { enviarMeta } from './_meta.js';

const LIMITE_POR_HORA = 5;

function normalizaTelefone(bruto) {
  let d = String(bruto || '').replace(/\D/g, '');
  if (d.startsWith('55') && d.length >= 12) return d;       // ja com DDI
  if (d.length === 10 || d.length === 11) return '55' + d;  // DDD + numero
  return '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false, erro: 'metodo' });
  }
  if (!origemPermitida(req)) return json(res, 403, { ok: false, erro: 'origem' });

  const b = corpoJson(req);

  // Honeypot: campo escondido que gente de verdade nao preenche. Responde "ok" para o robo nao insistir.
  if (limpa(b.campo_extra, 50)) return json(res, 200, { ok: true });

  const nome = limpa(b.nome, 120);
  const telefone = normalizaTelefone(b.telefone);
  const email = limpa(b.email, 160);
  const mensagem = limpa(b.mensagem, 2000);

  if (nome.length < 2) return json(res, 400, { ok: false, erro: 'nome' });
  if (!telefone) return json(res, 400, { ok: false, erro: 'telefone' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json(res, 400, { ok: false, erro: 'email' });

  try {
    await garantirTabelas();
    const sql = getSql();
    const ip = hashIp(ipDe(req));

    const r = await sql`SELECT count(*)::int AS n FROM leads WHERE ip_hash = ${ip} AND created_at > now() - interval '1 hour'`;
    if (r[0].n >= LIMITE_POR_HORA) return json(res, 429, { ok: false, erro: 'limite' });

    await sql`INSERT INTO leads (nome, telefone, email, mensagem, origem, utm_medium, utm_campaign, utm_content, utm_term, pagina, ip_hash)
      VALUES (${nome}, ${telefone}, ${email || null}, ${mensagem || null},
              ${limpa(b.origem, 200) || null}, ${limpa(b.utm_medium, 200) || null}, ${limpa(b.utm_campaign, 200) || null},
              ${limpa(b.utm_content, 200) || null}, ${limpa(b.utm_term, 200) || null}, ${limpa(b.pagina, 300) || null}, ${ip})`;
    await enviarMeta(req, 'Lead', b.meta); // nunca lanca erro: o lead ja esta gravado
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error('lead: falha ao gravar', e && e.message);
    return json(res, 500, { ok: false, erro: 'servidor' });
  }
}
