# realtime-market-dash

Live cryptocurrency market dashboard with real-time prices, 7-day sparklines, and global market statistics. Auto-refreshes every 30 seconds with graceful degradation on API failure.

## Features

- **Real-time prices** for 8 major cryptocurrencies (BTC, ETH, SOL, ADA, AVAX, DOT, LINK, MATIC)
- **7-day sparkline charts** — inline SVGs, zero charting library dependency
- **Global market stats** — total market cap, 24h volume, BTC/ETH dominance, active coins
- **Auto-refresh** every 30 seconds with Live/Paused toggle
- **Graceful degradation** — serves cached data when API is unavailable
- **Server-side caching** — 30s TTL prevents rate limiting
- **Dark theme** matching the Sage Ideas portfolio aesthetic
- **Responsive** — mobile, tablet, desktop

## Architecture

```
Client (polling every 30s)
  │
  ├── /api/prices         → CoinGecko markets API (30s cache)
  │                         Returns: price, 24h change, market cap, volume, sparkline
  │                         Fallback: cached data on API failure
  │
  ├── /api/market-stats   → CoinGecko global API (60s cache)
  │                         Returns: total market cap, volume, dominance
  │
  └── Dashboard page
      ├── Market stats bar (6 KPI cards)
      ├── Price table (8 coins with sparklines)
      ├── Live/Paused toggle
      └── SVG sparkline renderer (25 lines, no deps)
```

## Design Decisions

**Server-side API proxy:** CoinGecko rate limits direct client calls. Proxying through API routes with caching controls request rate.

**Inline SVG sparklines:** Zero bundle impact. 25 lines of code converts price arrays to SVG polyline points.

**Graceful degradation:** 429 errors return last successful response. Users see stale data, not error screens.

## Quick Start

```bash
git clone https://github.com/JasonTeixeira/realtime-market-dash.git
cd realtime-market-dash
npm install
npm run dev
```

No API keys. No env variables. Clone and run.

## Tech Stack

Next.js 16 · TypeScript · Tailwind CSS · CoinGecko API (free) · Vercel

## Author

**Jason Teixeira** — [sageideas.dev](https://sageideas.dev)
