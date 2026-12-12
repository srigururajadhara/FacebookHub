# Deploying FeedbackHub to a Hostinger VPS

Result: `https://<your-domain>` with automatic HTTPS. Only ports 80/443 are public; the API and
database are not reachable from the internet.

## 1. DNS (Hostinger hPanel -> Domains -> DNS / Nameservers)
Create A records pointing at the VPS IPv4 address:

| Type | Name | Value |
|------|------|-------|
| A | `@` | `<VPS IP>` |
| A | `www` | `<VPS IP>` (optional) |

Remove any old `@` A/AAAA records that point elsewhere. Wait for DNS to propagate (minutes to an hour).
Caddy cannot get a certificate until the domain resolves to the VPS.

## 2. Prepare the VPS (Ubuntu with Docker)
Pick the "Ubuntu + Docker" template when creating or rebuilding the VPS, or install Docker yourself.
```bash
ssh root@<VPS IP>
docker --version && docker compose version
ufw allow 22 && ufw allow 80 && ufw allow 443 && ufw --force enable   # firewall
```
Hostinger's firewall (hPanel -> VPS -> Security) must also allow 80 and 443.

## 3. Get the code on the server
```bash
git clone https://github.com/<you>/<repo>.git /opt/feedbackhub && cd /opt/feedbackhub
git checkout <branch>
```
(For a private repo use a read-only deploy key or token. Never paste tokens into chat or commit them.)

## 4. Create `/opt/feedbackhub/.env`
```env
DOMAIN=feedback.example.com
DB_PASSWORD=<long random value>
SECRET_KEY=<output of: openssl rand -hex 32>
OPENAI_API_KEY=<your key>
OPENAI_MODEL=gpt-4o-mini
```
Then `chmod 600 .env`. This file is gitignored; it is the only place the secrets live on the server.

## 5. Start
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
curl -I https://<your-domain>/        # expect 200
```
The backend applies database migrations on every start.

## 6. Operate
- Update: `git pull && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`
- Logs: `docker compose -f docker-compose.yml -f docker-compose.prod.yml logs -f backend`
- Backup: `docker compose exec -T db pg_dump -U postgres feedbackhub | gzip > backup-$(date +%F).sql.gz`
  (copy it off the server; also enable Hostinger VPS snapshots/backups)
- QR codes use the address you browse. After go-live, log in at `https://<your-domain>` and download new QR codes; codes made on localhost or a tunnel will not work.

## Google sign-in (optional)
Add `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` to `.env` and register
`https://<your-domain>/auth/google/callback` as an authorized redirect URI in Google Cloud.
