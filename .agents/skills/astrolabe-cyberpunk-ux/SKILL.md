---
name: astrolabe-cyberpunk-ux
description: >-
  Guides Web UX/UI design, Cyberpunk Neon styling, HUD ergonomics over WebGL/3D,
  accessibility, and strict CSP compliance for the Astrolabe frontend. Use when
  creating, refining, or reviewing React/Tailwind HUD components, drawers,
  responsive layouts, or visual tokens in frontend/src/.
---

# Astrolabe Cyberpunk Neon UX/UI Guidelines

Authoritative UX/UI contract for the **Astrolabe // DevSecOps & AIOps** WebGL interface.
The 2D/3D topology canvas is always the protagonist; HUD elements must frame it with clarity,
low visual noise, and zero overlap.

## 1. Visual Identity & Real Design Tokens

All custom properties and glass surfaces live in `frontend/src/index.css`:

| Token / Utility | Value / Role | Semantic Usage |
| :--- | :--- | :--- |
| `--bg-matrix` | `#050914` | Canvas background and deep matrix base |
| `--neon-cyan` | `#00f0ff` | Navigation, primary borders, `2D`/`3D` view toggle, links |
| `--neon-green` | `#4dff9e` | `HEALTHY` status, `SECOPS`, `LIVE OPS` / `REFRESH`, savings |
| `--neon-yellow` | `#ffe866` | `BUILDING` status, `FINOPS` (amber/gold accents), runbook alerts |
| `--neon-magenta` | `#ff1f7a` | `TOUR`, AIOps RCA, destructive/reset accent (`cyber-magenta-btn`) |
| `--neon-red` | `#ff3b6b` | `ERROR` status, `SEV1`, Blast Radius failure origin |
| `.cyber-topbar` | Gradient dark glass + cyan border | Top identity/status bar |
| `.cyber-panel` | `rgba(7, 13, 27, 0.92)` + `backdrop-filter: blur(12px)` | Drawers, `FilterBar`, `SelectionCard`, `ProfileBadge`, `ActionRail` |
| `.cyber-tooltip` | `rgba(5, 10, 22, 0.97)` + strong shadow | 3D hover tooltips (`zIndexRange={[1000, 500]}`) |
| `.cyber-magenta-btn` | Magenta translucent fill + hover glow | Close (`X`) and `RESET` controls |

**Visual Containment Rules:**
- Preserve monospace tech typography (`JetBrains Mono`, `Fira Code`, `ui-monospace`) with uppercase micro-labels (`text-[10px]` / `tracking-wider`).
- Never introduce visual clutter into the center of the WebGL viewport; keep text labels crisp, single-line (`whitespace-nowrap`), and high-contrast against `#050914`.
- Status colors must stay aligned with `frontend/src/utils/statusTheme.ts`.

## 2. HUD Zones & Ergonomics Over WebGL

| Screen Zone | Components | Layer (`z-index`) | Behavior |
| :--- | :--- | :--- | :--- |
| **Top Center** | `TopBar` (identity, `STATIC`/`LIVE OPS` pill, health counters) + `FilterBar` | `z-30` / `z-20` | Single-line, never wraps into 2 rows on desktop (`>= 1280px`) |
| **Right Edge** | `ActionRail` vertical dock (`TOUR`, `SECOPS`, `FINOPS`, `2D/3D`, divider, `RESET`) | `z-30` | Uniform button width on `sm:`; icon-only compact rail on `< 640px` |
| **Bottom Left** | `ProfileBadge` | `z-30` | Compact identity trigger; hidden on `< 640px` when `SelectionCard` is visible |
| **Bottom Center** | Camera hint (`xl:block`), `GuidedTourOverlay`, Blast Radius banner | `z-20` / `z-30` | Stacked cleanly so tour card and blast banner never overlap |
| **Bottom Right** | `SelectionCard` | `z-30` | Hidden while `MarkdownDrawer` or Guided Tour is active |
| **Lateral Drawers & Modals** | `MarkdownDrawer` (right), `SecurityDrawer` (right: `secops`/`finops`), `ProfileDrawer` (left), `CommandPalette` (center) | `z-40` / `z-50` | Backdrop + `Escape` to close |

**Mandatory Collision Rules:**
1. **Single Active Drawer/Modal:** Coordinate exclusivity in `frontend/src/store/useAstrolabeStore.ts` so opening any drawer or `CommandPalette` closes competing drawers.
2. **Action Rail Auto-Retreat:** When any drawer/modal opens (`docDrawerOpen || securityDrawerOpen || profileDrawerOpen || searchOpen`), slide/fade `ActionRail` out of the right edge (`pointer-events-none`, `aria-hidden="true"`, `tabIndex={-1}`).
3. **13"/14" Viewport Protection (MacBook Air M2 `1280×800` / `1440×900`):** When `SelectionCard` is visible at the bottom-right, anchor `ActionRail` below `FilterBar` (`top-[8.25rem]`) instead of vertical center so the rail never overlaps the card.
4. **3D Tooltip Isolation:** Hide `<Html>` hover tooltips in `AstrolabeScene.tsx` whenever any drawer or search modal is open; isolate `<Canvas>` inside a `relative z-0` stacking context.

## 3. Accessibility, Performance & Strict CSP

- **Semantics & Keyboard:** Always use `<button type="button">` for actions, provide `aria-label`, `aria-expanded` or `aria-pressed`, visible focus rings (`focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:outline-none`), and `Escape` dismissal for overlays.
- **Reduced Motion:** Respect `prefers-reduced-motion` (`motion-reduce:transition-none`, `motion-reduce:animate-none`) on sliding rails and pulsing indicators.
- **Memory & WebGL Safety:** Keep HUD changes DOM-only without adding extra Three.js geometries/loops; preserve `SceneErrorBoundary` and `webglcontextlost` recovery for 8 GiB RAM machines.
- **Strict CSP (`frontend/nginx.conf`):** `default-src 'self'`. **Never** load external CDN fonts, icons, scripts, or images. Use local assets under `${import.meta.env.BASE_URL}` or inline `lucide-react` SVGs, and keep `rehype-sanitize` on all Markdown rendering.
- **External Links:** Always include `target="_blank" rel="noopener noreferrer"`.

## 4. UX Delivery Checklist

Before finishing any frontend UX/UI task:
1. Run `just fe-check` (`biome check src`, `tsc --noEmit`, `vitest run`, `vite build`).
2. Verify both **Static Showcase** (`VITE_DATA_MODE=static`) and **Live Control Plane** (`live-api` with `REFRESH`) layouts.
3. Confirm zero collisions across desktop wide (`1920×1080`), 13"/14" laptop (`1280×800`), and mobile (`< 640px`), with and without `SelectionCard`, drawers, and Blast Radius banner open.
4. Never manually edit `frontend/public/data/topology.json`, `frontend/public/docs/*.md`, or lockfiles unless explicitly approved.
