# Trendforce Studio — Design System

A warm, editorial craft-marketplace. Etsy-inspired but more refined and modern — like a
curated maker's market rather than a generic storefront.

## Brand voice
Handcrafted, human, warm, trustworthy. Independent makers front and center.

## Color (light, warm)
- Background: `--cream` #FBF6EF — warm paper base for the whole site
- Surface / cards: #FFFFFF with soft warm border
- Primary (terracotta / clay): #C15234 — CTAs, links, active states
- Primary hover: #A6432A
- Accent (olive/forest): #4A5D3A — secondary emphasis, badges
- Gold highlight: #D99A4E — stars, small accents
- Ink (text): #2A2320 — near-black warm brown
- Muted text: #7A6E63
- Border: #E9DFD2

## Typography
- Display / headings: **Fraunces** (serif, opsz high) — editorial, warm. Weights 500–800.
- Body / UI: **Plus Jakarta Sans** — clean, friendly sans.
- Big hero headlines use Fraunces italic accents on a keyword.
- Generous line-height (1.6 body). Tracking slightly tight on large display.

## Layout
- Max content width ~1200px, generous gutters.
- Sticky header: logo left, search center (pill), account/favorites/cart right. Category strip below on home/browse.
- Product cards: white surface, rounded-2xl, image top (square 1:1), subtle lift on hover, favorite heart top-right, seller + rating under title.
- Masonry-ish/asymmetric hero on home; clean responsive grids elsewhere (2 col mobile → 4 col desktop).
- Warm noise/paper texture feel via cream bg + soft shadows (never harsh).

## Components
- Buttons: rounded-full primary (terracotta), outline secondary. Loading spinner + disabled on pending.
- Badges: pill, olive or gold tints.
- Inputs: rounded-xl, cream-tinted, terracotta focus ring.
- Toasts: sonner, warm styling.

## Motion
- One orchestrated page-load: staggered fade/rise of hero + featured grid (Motion library).
- Card hover: image scale 1.03, shadow lift. Keep subtle.

## Anti-patterns to avoid
- No purple gradients, no cold grays, no cookie-cutter uniform card grid without warmth, no Inter/Roboto.
