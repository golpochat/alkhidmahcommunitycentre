# Hosting notes — VPS only (future reference)

Decision deferred: implement only when the project owner is ready.

## Goal

Keep production cost to **one VPS bill** by running:

- Next.js app (Al Khidmah Community Centre)
- PostgreSQL
- reverse proxy (Nginx or Caddy)

on the **same VPS**, with **no Neon / managed DB subscription**.

## Chosen VPS target (example: OVH VPS-1)

| Spec | Value |
|------|--------|
| Plan | VPS-1 |
| CPU | 2 vCores |
| RAM | 4 GB |
| Storage | 40 GB SSD NVMe |
| Bandwidth | 500 Mbps public, unlimited traffic |
| Backup | Daily backup of previous 24 hours |
| Price (listed) | **From €3.81 / month excl. VAT** |

### Cost estimate (VPS only)

| Item | Monthly | Yearly |
|------|---------|--------|
| VPS-1 (excl. VAT) | **€3.81** | **~€46** |
| VPS-1 (incl. ~23% Irish VAT) | **~€4.70** | **~€56** |
| Neon / managed Postgres | **€0** | **€0** |
| **Total** | **~€3.81–€4.70** | **~€46–€56** |

Prices can change; confirm on the provider’s site before ordering.

## Why VPS-only is enough for this project

This app is a mosque community platform (public site, admin, prayer TV display, occasional PDF generation). Expected load is modest.

| Workload | Fit on VPS-1 |
|----------|----------------|
| Next.js production (`next start`) | Yes |
| Postgres on same box | Yes, for this scale |
| TV display API polling | Yes (light HTTP) |
| Occasional Ramadan / monthly PDF | Yes (bursty, not continuous) |
| Heavy multi-tenant SaaS / huge media | Not the goal |

**Important:** share 4 GB RAM between app + Postgres. Do not also run heavy extras (mail server, CI, large Docker stacks) on the same box.

## Neon Free — why not rely on it long-term

Neon Free is a **real permanent free tier** (not a 12-month trial), but it has limits that clash with a live mosque + TV display:

| Free limit | Why it matters |
|------------|----------------|
| Scale to zero after ~5 min idle | Cold starts / wake delays for visitors and TV |
| 100 CU-hours / project / month | Display + site keep waking the DB → hours burn fast |
| 0.5 GB storage / project | Content, donations, messages, gallery metadata grow |
| 5 GB egress / month | Can be tight for a public site |

If Free limits are hit, Neon can **suspend compute until next billing cycle**.

### Neon cost if used instead (reference only)

| Plan | Typical spend | Role |
|------|---------------|------|
| Free | $0 | Dev / soft launch only |
| Launch | ~$10–20 / month (page example ~$15 intermittent, 1 GB) | Real production managed DB |
| Scale | Hundreds / month | Not needed for this project |

**Preferred for budget:** skip Neon in production and use Postgres on the VPS.

## Recommended future architecture (when ready)

```
Internet
   │
   ▼
Nginx / Caddy (HTTPS, reverse proxy)
   │
   ▼
Node.js 20+  →  Next.js (`npm run start`)
   │
   ▼
PostgreSQL (localhost, not public)
```

Also keep:

- Domain DNS → VPS IP
- TLS certificate (Let’s Encrypt)
- Env vars from `DEPLOYMENT.md` (`DATABASE_URL` pointing to local Postgres, `JWT_SECRET`, etc.)
- Daily VPS backup **plus** a Postgres dump schedule (do not rely on disk backup alone)

## Suggested `DATABASE_URL` shape (local Postgres)

```env
DATABASE_URL="postgresql://USER:PASSWORD@127.0.0.1:5432/alkhidmah?schema=public"
```

Do not expose Postgres port `5432` to the public internet.

## High-level setup checklist (do when owner says “ready”)

1. Order / provision VPS-1 (or equivalent).
2. Install Node.js 20+, Postgres, Nginx/Caddy.
3. Create DB user + database; set `DATABASE_URL`.
4. Clone repo, `npm install`, set production env.
5. `npm run db:deploy` (or `db:push` on empty DB) + `db:seed` as needed.
6. `npm run build` && process manager (`pm2` / systemd) for `npm run start`.
7. Configure HTTPS reverse proxy to the Next.js port.
8. Schedule `pg_dump` backups (and test restore once).
9. Point domain DNS to the VPS.
10. Run post-deploy checklist in `DEPLOYMENT.md`.

## What not to do

- Do not put Free Neon under a 24/7 prayer TV display and expect zero risk of suspension.
- Do not run Postgres publicly without firewall + strong passwords.
- Do not treat “daily VPS backup” as a complete database disaster-recovery plan without tested dumps.
- Do not assume 40 GB lasts forever if large gallery originals are stored on disk without cleanup.

## Related docs

- `DEPLOYMENT.md` — env vars, migrations, seed, post-deploy checklist
- This file — hosting cost decision and VPS-only ops outline

## Status

- **Decision:** Prefer VPS-only cost (app + Postgres on one VPS).
- **Implementation:** Not started — wait for explicit go-ahead from the project owner.
