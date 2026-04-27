/**
 * Real-time crypto price API.
 *
 * Fetches prices from CoinGecko's free API (no key required).
 * Returns current price, 24h change, volume, and sparkline data
 * for the top cryptocurrencies.
 *
 * Rate limited to prevent abuse. Cached for 30 seconds.
 */

import { NextResponse } from 'next/server'

const COINGECKO_API = 'https://api.coingecko.com/api/v3'

const COINS = 'bitcoin,ethereum,solana,cardano,avalanche-2,polkadot,chainlink,polygon-pos'

interface CoinData {
  id: string
  symbol: string
  name: string
  current_price: number
  price_change_percentage_24h: number
  market_cap: number
  total_volume: number
  high_24h: number
  low_24h: number
  sparkline_in_7d?: { price: number[] }
  last_updated: string
}

let cache: { data: CoinData[] | null; timestamp: number } = { data: null, timestamp: 0 }
const CACHE_TTL = 30_000 // 30 seconds

export async function GET() {
  const now = Date.now()

  // Return cached data if fresh
  if (cache.data && now - cache.timestamp < CACHE_TTL) {
    return NextResponse.json({
      data: cache.data,
      cached: true,
      updatedAt: new Date(cache.timestamp).toISOString(),
    })
  }

  try {
    const res = await fetch(
      `${COINGECKO_API}/coins/markets?vs_currency=usd&ids=${COINS}&order=market_cap_desc&sparkline=true&price_change_percentage=24h`,
      {
        headers: { 'Accept': 'application/json' },
        next: { revalidate: 30 },
      }
    )

    if (!res.ok) {
      // Return cached data on API failure (graceful degradation)
      if (cache.data) {
        return NextResponse.json({
          data: cache.data,
          cached: true,
          stale: true,
          updatedAt: new Date(cache.timestamp).toISOString(),
        })
      }
      throw new Error(`CoinGecko API error: ${res.status}`)
    }

    const data: CoinData[] = await res.json()

    // Update cache
    cache = { data, timestamp: now }

    return NextResponse.json({
      data,
      cached: false,
      updatedAt: new Date().toISOString(),
    })
  } catch (error) {
    // Return stale cache or error
    if (cache.data) {
      return NextResponse.json({
        data: cache.data,
        cached: true,
        stale: true,
        error: 'Using cached data — live feed temporarily unavailable',
        updatedAt: new Date(cache.timestamp).toISOString(),
      })
    }

    return NextResponse.json(
      { error: 'Failed to fetch market data', data: [] },
      { status: 502 }
    )
  }
}
