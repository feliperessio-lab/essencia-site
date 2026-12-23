# Formulário, "Como chegar" e painel de leads

Para quem publica o site na Vercel (Felipe). O que muda no site e o que precisa ser ligado uma vez.

## O que entrou

- **Formulário que envia de verdade.** Ao enviar, o site grava o lead no banco (`/api/lead`), avisa o Google Tag Manager (evento `lead_form`) e abre o WhatsApp da clínica com a mensagem pronta. Se o banco estiver fora do ar, a pessoa vai ao WhatsApp do mesmo jeito (nada trava).
- **Botão "Como chegar"** (seção de localização e bloco de endereço), com evento `como_chegar` no GTM.
- **Painel de leads em `/admin`.** Login por senha, lista de leads, botão que chama a pessoa no WhatsApp, status (novo, contatado, agendado, descartado), anotação e botão de apagar (pedido do titular, LGPD).
- Proteções: campo escondido anti-robô, no máximo 5 envios por hora por IP, só 8 tentativas de senha a cada 15 minutos, cookie de sessão HttpOnly. O IP não é guardado, só um hash dele.
- `/admin` e `/api` já estão com noindex e bloqueados no `robots.txt`.

## O que ligar na Vercel (uma vez)

1. No projeto da Vercel, aba **Storage** (ou Marketplace), conectar o **Neon** (Postgres) no plano gratuito. A integração cria sozinha a variável `DATABASE_URL`.
2. Em **Settings > Environment Variables**, criar `ADMIN_PASSWORD` (Production e Preview) com a senha de entrada do painel. Quem escolhe a senha é o Felipe ou o Marco, e ela não vai em chat, e-mail nem no repositório.
3. Fazer um **redeploy**. As variáveis só valem para deploys novos.

As tabelas são criadas sozinhas no primeiro envio (`db/schema.sql` é só referência).

## Conferir depois do deploy

1. Abrir `/admin`, entrar com a senha.
2. Preencher o formulário do site com um nome de teste e ver o lead aparecer no painel.
3. Apagar o lead de teste pelo botão "Apagar".

## Arquivos novos

`api/lead.js`, `api/_lib.js`, `api/admin/login.js`, `api/admin/logout.js`, `api/admin/leads.js`, `admin/index.html`, `db/schema.sql`, `package.json`, `vercel.json`, `.gitignore`.
