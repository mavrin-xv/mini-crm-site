![mini-crm-site](assets/banner.png)

# mini-crm-site

**A website and a CRM for a small service business on one free Cloudflare Worker and one D1 database: the form saves the lead, the operator moves it across a board, and nobody waits two days for a call back.**

Leads from the site land in an inbox nobody checks, a spreadsheet nobody updates, or a paid CRM that is overkill for one person answering the phone.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Works with](https://img.shields.io/badge/works%20with-Claude%20Code%20%7C%20Codex%20%7C%20any%20SKILL.md%20agent-black)
![Python](https://img.shields.io/badge/helpers-Python%203.8%2B%20stdlib-green)
![Cloudflare](https://img.shields.io/badge/runs%20on-Cloudflare%20free%20tier-orange)

```bash
git clone https://github.com/mavrin-xv/mini-crm-site && cd mini-crm-site
./install.sh  # or: ./install.sh --project
```

<!-- install-notes:start -->
Other ways in: as a Claude Code plugin, run `/plugin marketplace add mavrin-xv/mini-crm-site` and then `/plugin install mini-crm-site@mini-crm-site`. For Codex or another agent that reads `SKILL.md`, copy the folders under `skills/` into its skills directory. On Windows, run `install.sh` from Git Bash or WSL and type `py -3` where these docs say `python3`.
<!-- install-notes:end -->

Then open the folder in your agent and say "set up the CRM".

**Needs:** Node 22+ (offline tests and `npx wrangler`), Python 3.8+ (helper scripts, stdlib only), bash for `install.sh` (Git Bash or WSL on Windows). To go live: a free Cloudflare account, logged in with `npx wrangler login` by the owner. Alerts: a Telegram bot token and chat id, or any incoming webhook URL. No paid service. Everything up to the deploy runs offline.

## For agents: start here

You were given this repo and asked to set it up for the user's own business. Work from the root of the clone; the skills' commands assume it.

1. **Install.** Claude Code: run `./install.sh` (or `--project`). Codex or any other agent: no install needed; read `skills/<name>/SKILL.md` straight from the clone. Nothing depends on slash commands or `~/.claude`.
2. **Prove the template works offline:** `cd app && node --no-warnings test/run.mjs` must print `20 passed`.
3. **Read `skills/crm-setup/SKILL.md`, then `skills/crm-customize/SKILL.md`.** Everything visible as shipped (Northwind Cleaning, its services, colours, seven stages, the 15-minute target, English alert text) is a sample, not a default to keep.
4. **Ask the owner, in one message:** business name, currency, IANA timezone, services they sell, language of the page, work hours, how fast they can call back, where alerts go (Telegram or webhook), and whether they already have a Cloudflare account. For stages, colours and wording, ask for their last 20 deals, their site URL and a few reviews, and follow `docs/build-your-own-canon.md`.
5. **Fill the slots:** `app/src/config.js` (business, services, stages, hours, alert wording, report thresholds), the `<option>` list and copy in `app/public/index.html`, the `:root` token blocks in `app/public/index.html` and `app/src/admin.js`. New form fields go through `skills/crm-customize/scripts/add_field.py`.
6. **Prove it:** `python3 skills/crm-customize/scripts/check_config.py app` and the offline tests green, then deploy per `crm-setup` and run `skills/crm-setup/scripts/smoke_test.py` against the live URL (or `npx wrangler dev` before the owner has an account). Without a deploy you can still try the weekly report: `python3 skills/crm-operate/scripts/report.py --dump examples/sample-data.sql --now 2026-11-16T12:00`.

---

## What it solves

| Pain | Fix in this repo |
|---|---|
| Form submissions go to email and get lost | Every lead is a row in D1 before the visitor sees "thanks"; alerts are a copy, not the record |
| Nobody knows which leads are still open | Board with columns new, contacted, quoted, booked, done, lost, spam, plus notes and a change log |
| Leads wait hours for a first call | Alert on arrival, a second alert if nobody touched it within the SLA, daily digest |
| Double taps create duplicate leads | Dedup by phone and service inside 30 minutes |
| Bots fill the form | Honeypot, per-IP rate limit (hashed), optional Turnstile |
| "Where do our leads come from?" | UTM fields captured from the URL; weekly report by source, speed to first contact, stale leads |
| Hand-rolled Workers leak customer data | Static audit and a live probe that flags public read endpoints, default passwords, tokens in HTML |
| Same crew booked twice | Bookings add-on with holds, a 409 on overlap and an overlap checker |

## What's inside

| Skill | What it does | Say |
|---|---|---|
| `crm-setup` | Deploys the template to a live URL and proves it with an 18-check smoke test | "set up the CRM", "deploy it to Cloudflare" |
| `crm-customize` | Changes services, statuses, fields and landing copy without breaking the database, form and board sync | "add a field for square meters", "rename the services" |
| `crm-operate` | Daily routine, weekly pipeline report, speed-to-lead and stale-lead rules | "weekly lead report", "which leads are stuck" |
| `crm-hardening` | Security and QA audit of this or any lead Worker, static scan plus live probe | "is my CRM secure", "audit before launch" |
| `crm-bookings` | Adds time-slot bookings with expiring holds and finds double bookings | "add bookings", "we got double-booked" |

Also: `app/` (the working template, 20 offline tests), `templates/` (bookings add-on), `examples/` (sample data, a deliberately broken Worker for the audit), `docs/architecture.md`.

## Quick start

```bash
cd app
node --no-warnings test/run.mjs                  # 20 passed, no account needed
npx wrangler d1 create crm                       # paste the id into wrangler.toml (from wrangler.toml.example)
npx wrangler d1 migrations apply crm --remote
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler secret put TG_BOT_TOKEN && npx wrangler secret put TG_CHAT_ID
npx wrangler deploy
python3 ../skills/crm-setup/scripts/smoke_test.py https://<your-worker>.workers.dev --password '<ADMIN_PASSWORD>'
```

Try it without deploying: `npx wrangler dev`, then open `http://localhost:8787` and `/admin`.

## How it works

```text
visitor ─ form ─► POST /api/lead ─► checks (honeypot, Turnstile, validate, rate limit)
                                     │
                                     ├─► D1: contact (by phone) + lead + 'created' event
                                     ├─► 200 to visitor
                                     └─► waitUntil: Telegram / webhook ─► notify_ok | notify_fail

operator ─ /admin ─► signed cookie ─► board: status, value, follow-up, notes, history

cron every 15 min ─► lead untouched past SLA in work hours ─► one reminder
                  └► DIGEST_HOUR local ─► yesterday's leads, open count, overdue follow-ups

weekly ─► wrangler d1 export ─► report.py ─► by source, speed to lead, stale, win rate
```

Two rules carry the design. The database is the record and alerts are best effort, so a broken bot never loses a lead. Every list (services, statuses) lives in `config.js`, is enforced by a CHECK in the database, and `check_config.py` fails if the two drift.

## Make it yours

The cleaning company, its colours, the seven stages, the follow-up rhythm and the 15-minute target are a shipped example. The look sits in one `:root` token block per page, and stages, follow-up days, lost reasons, alert wording and report thresholds sit in `app/src/config.js`. [docs/build-your-own-canon.md](docs/build-your-own-canon.md) has the recipes: design from a screenshot of your own site, stages from your last 20 deals, voice from your site and reviews, and a B2B variant.

## Configure

| Setting | Where | Default |
|---|---|---|
| Business name, currency, timezone | `app/src/config.js` `BUSINESS` | Northwind Cleaning (invented), USD, America/Chicago |
| Services on the form | `config.js` `SERVICES` + `public/index.html` | regular, deep, move-out, office |
| Statuses | `config.js` `STATUSES` + migration CHECK | new, contacted, quoted, booked, done, lost, spam |
| Work hours, SLA, digest hour | `config.js` | 8 to 20, 15 minutes, 8:00 |
| Follow-up hints, lost reasons, alert wording | `config.js` `FOLLOW_UP_DAYS`, `LOST_REASONS`, `ALERT` | 1 and 2 days, 7 reasons, English labels |
| Report thresholds | `config.js` `REPORT`, read by `report.py --config app/src/config.js` (or `templates/report.example.json`) | 8 weeks, stale after 3 days, small sample under 20 |
| Look of the landing and the board | `:root` token block in `public/index.html` and in `src/admin.js` | light and dark, system font |
| Login | secrets `ADMIN_PASSWORD`, `SESSION_SECRET` | none (admin returns 503 until set) |
| Alerts | secrets `TG_BOT_TOKEN` + `TG_CHAT_ID`, and/or `NOTIFY_WEBHOOK_URL` | none |
| Bot check | secret `TURNSTILE_SECRET` + site key in the page | off |
| Board link in alerts | `[vars] PUBLIC_URL` | empty |

## Honest limits

- One shared operator password. Several named users need a `users` table (sketched in `docs/architecture.md`).
- No email sending, no SMS, no calendar sync. The webhook hands off to a tool that does those.
- The free tier is plenty for a small business (Cloudflare's published D1 and Workers limits are in `skills/crm-setup/references/deploy-steps.md`), but check the current numbers before you rely on them.
- D1 has no row locks. The bookings add-on re-checks after insert; very busy public booking needs a Durable Object.
- Tested: 20 offline tests and 8 bookings tests on Node's built-in SQLite, the 18-check smoke test and the UI against `wrangler dev` locally. Not tested by us: a real deploy to a Cloudflare account, real Telegram delivery, Turnstile, the cron on Cloudflare's scheduler.
- Tested with Claude Code. Other agents that read SKILL.md files should work; not tested.

## Credits

- Cloudflare's agent skills https://github.com/cloudflare/skills (Apache-2.0): Workers and D1 conventions, wrangler command order. Idea only, no text copied.
- https://github.com/crmkit/crmkit (MIT): append-only activity log per record, reminders as data. Idea only.
- https://github.com/cloudflare/d1-northwind (MIT): one-database layout with schema and seed scripts as separate files.
- Form pipeline order (honeypot, bot check, validate, save, then notify) follows common Workers form handlers such as the Astro forms examples on npm; no code copied.
- Speed-to-lead background: Oldroyd, McElheran, Elkington, "The Short Life of Online Sales Leads", Harvard Business Review, March 2011, https://hbr.org/2011/03/the-short-life-of-online-sales-leads.

## Contributing

See `CONTRIBUTING.md`. Coding agents should read `AGENTS.md` first.

<!-- author:start -->
## Author

Built and maintained by [Artem Mavrin](https://github.com/mavrin-xv). This repo is one of a set of agent skill packs for marketing and operations work. Each one installs on its own; the full list is in [agent-skill-packs](https://github.com/mavrin-xv/agent-skill-packs). If a pack saved you an afternoon, a star helps other people find it.
<!-- author:end -->

## License

MIT, see `LICENSE`.
