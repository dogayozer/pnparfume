# Katalog Başvurusu Implementation Plan

> Executed natively in the authoring session; steps use checkboxes.

**Goal:** Public price-free catalogue download, application form that mails the priced catalogue with an activation link, immediate dealer access on activation, password reset.

**Architecture:** Pure rules and the flows live in `src/lib/catalogRequest.ts` with injected `db`/`mail`, tested with in-memory fakes. Route handlers only wire Prisma, SMTP and Vercel Blob. Tokens reuse `signToken`/`verifyToken`.

**Spec:** docs/superpowers/specs/2026-12-08-fiyatli-katalog-basvurusu-design.md

## Global Constraints
- Priced PDFs never enter git (public repo); they live in a private Vercel Blob store: `kataloglar/fiyatli-tr.pdf`, `kataloglar/fiyatli-en.pdf`.
- Schema changes: additive `IF NOT EXISTS` SQL only, never `prisma db push`.
- Country `TR` → Turkish mail + TR priced PDF, anything else → English.
- Activation link 7 days, single use; reset link 1 hour, single use; password >= 6.
- At most 3 mails per address per 24 h; no minimum order rule.
- Links are built from a fixed site URL, never from request headers.

## Review Focus
1. Mail scanner opens the link: GET must not activate.
2. Same address, different letter case, already a member: no duplicate account, password unchanged.
3. Activation link used twice or expired: refused.
4. HTML in form text: escaped in the notification mail.
5. SMTP/Blob failure: visitor sees an error, can retry.

### Task 1: Rules and flows (TDD)
- Create `src/lib/catalogRequest.ts`, `src/lib/catalogRequest.test.ts`
- Produces: `parseApplication(body) -> {ok,data}|{ok:false,error}`, `mailLang(country)`, `submitApplication(deps, data)`, `activationInfo(deps, token)`, `activate(deps, token, password?)`, `requestReset(deps, email, lang)`, `resetPassword(deps, token, password)`
- [ ] failing tests, run `npm run test:unit`, implement, pass, commit

### Task 2: Storage and routes
- `prisma/schema.prisma` model `DealerApplication`; `prisma/sql/2026-12-08-dealer-application.sql`
- `src/lib/catalogDeps.ts` (Prisma, nodemailer, Blob, n8n)
- `src/app/api/catalog-request/route.ts`, `.../activate/route.ts`, `src/app/api/auth/reset/route.ts`
- [ ] `npx tsc --noEmit` clean, commit

### Task 3: Pages
- `src/components/b2b/CatalogContent.tsx` (lang tr|en), `/kurumsal/bayi-katalogu`, `/en/catalogue`
- `/hesap/aktivasyon`, `/hesap/sifre`; fix "forgot password" link; menus, `pagePairs`, sitemap
- Public PDFs in `public/kataloglar/`
- [ ] `npm run build`, check pages in browser, commit

### Task 4: Release
- [ ] Blob store, upload priced PDFs, run SQL on pnparfume-db, push to main, verify live
