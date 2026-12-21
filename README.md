# Tatak Asfarian Kurniadi — Portal, Portfolio & Maigo JLPT

Unified Next.js App Router project serving both the main **Sekaipedia-style Bandori × AoButa Portal** (`/`) & **Portfolio** (`/home`) and the **Maigo JLPT N5/N4 written study app** on the `jp.*` subdomain via `src/middleware.ts`.

## Local Development

```bash
bun install
cp .env.example .env.local
bun run dev
```

One dev server runs both hosts:
- Portal: [http://localhost:3000](http://localhost:3000)
- Full Portfolio: [http://localhost:3000/home](http://localhost:3000/home)
- Maigo JLPT Subdomain: [http://jp.localhost:3000](http://jp.localhost:3000) (`/n5`, `/n4`, `/n3`–`/n1`)

## Verification

```bash
bun run typecheck
bun run test:jp
bun run build
```

## Deploy to Vercel (Single Project, Dual Domains)

Vercel Functions use Bun 1.x. The JP API bundle includes only
`data/processed/japanese.sqlite.gz` for the dictionary. The first query on
each instance decompresses it into a read-only in-memory SQLite database.
Later queries reuse that connection. Local development uses the raw SQLite file.

After rebuilding the dictionary, run `bun scripts/ensure-db.mjs --compress`
and include the updated archive in the deployment. Use a source deployment
so Vercel builds the project on Linux.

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
