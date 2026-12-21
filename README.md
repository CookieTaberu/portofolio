# Tatak Asfarian Kurniadi — Portal, Portfolio & Maigo JLPT

Unified Next.js App Router project serving both the main **Sekaipedia-style Bandori × AoButa Portal** (`/`) & **Portfolio** (`/home`) and the **Maigo JLPT N5/N4 written study app** on the `jp.*` subdomain via `src/middleware.ts`.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

One dev server runs both hosts:
- Portal: [http://localhost:3000](http://localhost:3000)
- Full Portfolio: [http://localhost:3000/home](http://localhost:3000/home)
- Maigo JLPT Subdomain: [http://jp.localhost:3000](http://jp.localhost:3000) (`/n5`, `/n4`, `/n3`–`/n1`)

## Verification

```bash
npm run typecheck
npm run build
```

## Deploy to Vercel (Single Project, Dual Domains)

Use Node.js 24 for Vercel Functions. The JP routes share a large read-only
SQLite database and can be bundled together on Node. Bun is still used for
local development, tests, and ingestion.

After rebuilding the dictionary, run `node scripts/ensure-db.mjs --compress`
and include `data/processed/japanese.sqlite.gz` with the deployment. The build
restores the database when the raw file is absent or is a Git LFS pointer.
Use a source deployment so Vercel builds the project on Linux.

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new) (framework preset: **Next.js**).
3. Add environment variables:
   - `NEXT_PUBLIC_SITE_URL` = `https://yourdomain.com`
   - `NEXT_PUBLIC_JP_STUDY_URL` = `https://jp.yourdomain.com`
4. In **Settings → Domains**, attach **both** `yourdomain.com` and `jp.yourdomain.com` to this same Vercel project.

## Custom Domain DNS

| Type | Name | Value |
| --- | --- | --- |
| `A` | `@` | `76.76.21.21` |
| `CNAME` | `www` | `cname.vercel-dns.com` |
| `CNAME` | `jp` | `cname.vercel-dns.com` |

Wait for DNS propagation and verify HTTPS issuance in Vercel's **Domains** settings.
