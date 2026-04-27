/**
 * Market statistics API.
 *
 * Fetches global crypto market stats:
 * - Total market cap
 * - 24h volume
 * - BTC dominance
 * - Number of active coins
 * - Market cap change 24h
 */

import { NextResponse } from 'next/server'

let cache: { data: unknown; timestamp: number } = { data: null, timestamp: 0 }
const CACHE_TTL = 60_000 // 60 seconds

export async function GET() {
  const now = Date.now()

  if (cache.data && now - cache.timestamp < CACHE_TTL) {
    return NextResponse.json({ data: cache.data, cached: true })
  }

  try {
    const res = await fetch('https://api.coingecko.com/api/v3/global', {
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 60 },
    })

    if (!res.ok) {
      if (cache.data) {
        return NextResponse.json({ data: cache.data, cached: true, stale: true })
      }
      throw new Error(`API error: ${res.status}`)
    }

    const json = await res.json()
    const data = {
      totalMarketCap: json.data.total_market_cap?.usd || 0,
      totalVolume: json.data.total_volume?.usd || 0,
      btcDominance: json.data.market_cap_percentage?.btc || 0,
      ethDominance: json.data.market_cap_percentage?.eth || 0,
      activeCryptocurrencies: json.data.active_cryptocurrencies || 0,
      marketCapChange24h: json.data.market_cap_change_percentage_24h_usd || 0,
    }

    cache = { data, timestamp: now }
    return NextResponse.json({ data, cached: false })
  } catch {
    if (cache.data) {
      return NextResponse.json({ data: cache.data, cached: true, stale: true })
    }
    return NextResponse.json({ error: 'Failed to fetch market stats' }, { status: 502 })
  }
}
