# Free Subdomain Bot — MVP 0.2 — Modular refactor
Node.js 22+, Discord.js, Neon PostgreSQL, Cloudflare. Copy `.env.example` to `.env`, fill credentials, run `npm install`, `npm run register`, `npm start`. Optional PM2: `pm2 start src/index.js --name subdomain-bot`. Invite bot with bot and applications.commands scopes, View Channel, Send Messages, Send Messages in Threads, Create Public Threads, Manage Threads, Read Message History. Create a forum in a community server. Cloudflare token needs Zone Read and DNS Write scoped to managed zones. Use a Neon pooled URL with SSL. Never commit .env.

Operator must be in OPERATOR_IDS and have Administrator permission. `/subadmin add` creates forum panel. `/subadmin pending` then `/subadmin approve` or `reject`. `/subdomain list`, `quota`, `delete`. Quota global per Discord user, three successful creations per anchored 24h, pending reserves slots. No midnight reset. Manual approval only. Domain deletion requires no outstanding claims and does not delete Cloudflare zone. DNS only.

MVP limitations: no automatic recovery worker, audit log, edit target, abuse report, configurable limits, active allocation cap, expiration, automatic approval, confirmation before delete, or panel repair command. JavaScript and raw parameterized pg instead of TypeScript/Drizzle. Uncertain/provisioning/deleting states require manual operator reconciliation; do not blindly retry or delete records. Domain creation can leave a disabled row if forum creation fails. Not production-ready. Reference PRD contains aspirational features and older quota rules; this README supersedes those for this MVP. Live Discord/Neon/Cloudflare integration not tested. Unit tests cover validation and quota boundary only.

## Architecture
See [architecture](docs/ARCHITECTURE.md).

See docs/BETA.md before deployment. This is a staging beta.
