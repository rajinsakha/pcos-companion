# PCOS Companion

A private, mobile-first Progressive Web App (PWA) for tracking menstrual cycles, PCOS symptoms, supportive lifestyle habits, and clinical records—and generating concise, factual PDF reports for healthcare appointments.

> **Positioning:** PCOS Companion is a personal management and tracking companion. It is **not** a cure, diagnostic device, treatment plan, or replacement for a qualified clinician.

## Tech Stack

- **Framework:** Next.js 16 (App Router) + strict TypeScript
- **UI & Accessibility:** Tailwind CSS v4, Radix UI primitives, Lucide React icons, WCAG 2.1 AA contrast-verified wellness palette
- **Validation:** Zod + strict calendar-date (`YYYY-MM-DD`) utilities
- **Local Persistence:** Dexie.js + IndexedDB (100% local-first, zero external tracking or AI sharing)
- **Visualizations:** Recharts (explicitly preserves data gaps with `connectNulls={false}`)
- **PDF Reports:** Lazy-loaded client-side `@react-pdf/renderer` (offline-capable, zero server upload)
- **Testing:** Vitest + `fake-indexeddb`

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification Scripts

```bash
npm test            # Unit + IndexedDB persistence/backup/restore integration tests
npx tsc --noEmit    # Strict TypeScript type-check
npm run lint        # ESLint
npm run build       # Production build
npm start           # Serve production build (recommended when testing PWA / offline mode)
```

## Architecture & Privacy Model

- **Local-first storage:** All user health records live exclusively in IndexedDB (`pcos-companion-db`) via Dexie.js.
- **No false encryption claims:** IndexedDB is browser persistence, not app-level encryption. Protect your device with a passcode/biometrics and export backups regularly.
- **Service Worker separation (`public/sw.js`):** Caches only the public app shell, static bundles (`/_next/static/*`), icons, and `offline.html`. Private health records and `/api/*` paths are **never** stored in the browser Cache API.
- **Centralized branding (`src/config/brand.ts`):** Brand strings, metadata, and PDF attribution live in one module so a future rebrand requires no feature rewrites.
- **Centralized clinical copy (`src/constants/clinical-copy.ts`):** All safety escalation prompts and clinical references `[1]`–`[5]` are centralized and dated for clinical review.

## Database Migrations (`src/lib/db/schema.ts`)

- Schema version is currently `v1` (`CURRENT_SCHEMA_VERSION = 1`), using UUID v4 primary keys and ISO `createdAt`/`updatedAt` timestamps to prepare for an optional future cloud-sync tier.
- When evolving the schema in future releases:
  1. Increment `CURRENT_SCHEMA_VERSION` and add a new `this.version(N).stores(...).upgrade(...)` block in `src/lib/db/schema.ts`.
  2. Update `backupEnvelopeSchema` in `src/lib/validation/schemas.ts` to handle older backup `schemaVersion` payloads gracefully.
  3. Add migration unit tests under `tests/integration/`.

## Backup, Restore & Deletion

- **Export:** Settings → **Export JSON backup** downloads a versioned, validated JSON archive (with an optional toggle to include local ultrasound/PDF attachments, capped at 5 MB per file).
- **Restore:** Settings → **Restore from backup** validates the file with Zod, previews exact record counts, and replaces local tables inside an atomic Dexie transaction so malformed files never corrupt existing data.
- **Permanent Delete:** Settings → **Permanently delete all local data** wipes all 17 IndexedDB tables plus `localStorage`/`sessionStorage` after explicit confirmation.

## PWA Installation & Deployment (Vercel / HTTPS)

Production must be served over **HTTPS** for Service Workers and Home Screen installation.

1. Deploy to Vercel (`vercel` or Git integration) with default Next.js build settings (`npm run build`).
2. Security headers for `/sw.js` (`Cache-Control: no-cache, no-store, must-revalidate`) and global routes (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) are preconfigured in `next.config.ts`.
3. **iPhone QA checklist (real device):**
   - Open the HTTPS URL in iPhone Safari.
   - Tap **Share → Add to Home Screen** and launch from the Home Screen icon.
   - Enable Airplane Mode, log a period/symptom, force-close the app, and reopen to verify offline reload persistence.
   - Test Doctor Visit PDF preview + **Share / Save to Files** and JSON backup/restore.
