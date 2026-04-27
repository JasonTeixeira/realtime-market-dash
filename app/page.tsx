'use client'

import { useEffect, useState, useCallback } from 'react'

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

interface MarketStats {
  totalMarketCap: number
  totalVolume: number
  btcDominance: number
  ethDominance: number
  activeCryptocurrencies: number
  marketCapChange24h: number
}

function formatUSD(n: number): string {
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`
  if (n >= 1000) return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  return `$${n.toFixed(2)}`
}

function formatPct(n: number): string {
  const sign = n >= 0 ? '+' : ''
  return `${sign}${n.toFixed(2)}%`
}

function MiniSparkline({ data, positive }: { data: number[]; positive: boolean }) {
  if (!data || data.length < 2) return null
  const sampled = data.filter((_, i) => i % Math.ceil(data.length / 40) === 0)
  const min = Math.min(...sampled)
  const max = Math.max(...sampled)
  const range = max - min || 1
  const h = 32
  const w = 120

  const points = sampled
    .map((v, i) => {
      const x = (i / (sampled.length - 1)) * w
      const y = h - ((v - min) / range) * h
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg width={w} height={h} className="inline-block">
      <polyline
        points={points}
        fill="none"
        stroke={positive ? '#10B981' : '#EF4444'}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default function Dashboard() {
  const [coins, setCoins] = useState<CoinData[]>([])
  const [stats, setStats] = useState<MarketStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<string>('')
  const [autoRefresh, setAutoRefresh] = useState(true)

  const fetchData = useCallback(async () => {
    try {
      const [priceRes, statsRes] = await Promise.all([
        fetch('/api/prices'),
        fetch('/api/market-stats'),
      ])
      const priceData = await priceRes.json()
      const statsData = await statsRes.json()

      if (priceData.data) setCoins(priceData.data)
      if (statsData.data) setStats(statsData.data)
      setLastUpdate(new Date().toLocaleTimeString())
      setLoading(false)
    } catch {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    if (!autoRefresh) return
    const interval = setInterval(fetchData, 30_000)
    return () => clearInterval(interval)
  }, [fetchData, autoRefresh])

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8" style={{ background: '#09090B' }}>
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Market Dashboard
            </h1>
            <p className="text-sm mt-1" style={{ color: '#71717A' }}>
              Real-time crypto market data — auto-refreshes every 30 seconds
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-mono" style={{ color: '#71717A' }}>
              {lastUpdate && `Updated ${lastUpdate}`}
            </span>
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              style={{
                background: autoRefresh ? '#06B6D410' : '#27272A',
                color: autoRefresh ? '#06B6D4' : '#71717A',
                border: `1px solid ${autoRefresh ? '#06B6D430' : '#3F3F46'}`,
              }}
            >
              {autoRefresh ? '● Live' : '○ Paused'}
            </button>
            <button
              onClick={fetchData}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              style={{ background: '#18181B', color: '#A1A1AA', border: '1px solid #27272A' }}
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Market Stats */}
      {stats && (
        <div className="max-w-7xl mx-auto mb-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Market Cap', value: formatUSD(stats.totalMarketCap) },
            { label: '24h Volume', value: formatUSD(stats.totalVolume) },
            { label: 'BTC Dom.', value: `${stats.btcDominance.toFixed(1)}%` },
            { label: 'ETH Dom.', value: `${stats.ethDominance.toFixed(1)}%` },
            { label: 'Active Coins', value: stats.activeCryptocurrencies.toLocaleString() },
            {
              label: '24h Change',
              value: formatPct(stats.marketCapChange24h),
              color: stats.marketCapChange24h >= 0 ? '#10B981' : '#EF4444',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 rounded-xl"
              style={{ background: '#18181B', border: '1px solid #27272A' }}
            >
              <p className="text-xs font-mono" style={{ color: '#71717A' }}>{stat.label}</p>
              <p
                className="text-lg font-bold mt-1"
                style={{ color: (stat as { color?: string }).color || '#FAFAFA' }}
              >
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Price Table */}
      <div className="max-w-7xl mx-auto">
        <div className="rounded-2xl overflow-hidden" style={{ background: '#18181B', border: '1px solid #27272A' }}>
          {/* Table Header */}
          <div
            className="grid grid-cols-12 gap-4 px-6 py-3 text-xs font-mono uppercase"
            style={{ color: '#71717A', borderBottom: '1px solid #27272A' }}
          >
            <div className="col-span-3">Asset</div>
            <div className="col-span-2 text-right">Price</div>
            <div className="col-span-1 text-right">24h</div>
            <div className="col-span-2 text-right hidden sm:block">Market Cap</div>
            <div className="col-span-2 text-right hidden md:block">Volume</div>
            <div className="col-span-2 text-right hidden lg:block">7d Trend</div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="px-6 py-12 text-center" style={{ color: '#71717A' }}>
              Loading market data...
            </div>
          )}

          {/* Rows */}
          {coins.map((coin, i) => {
            const positive = coin.price_change_percentage_24h >= 0
            return (
              <div
                key={coin.id}
                className="grid grid-cols-12 gap-4 px-6 py-4 items-center transition-colors hover:bg-white/[0.02]"
                style={{ borderBottom: i < coins.length - 1 ? '1px solid #27272A' : 'none' }}
              >
                {/* Asset */}
                <div className="col-span-3 flex items-center gap-3">
                  <span
                    className="text-xs font-mono font-bold w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: '#27272A', color: '#06B6D4' }}
                  >
                    {coin.symbol.toUpperCase().slice(0, 3)}
                  </span>
                  <div>
                    <p className="font-semibold text-white text-sm">{coin.name}</p>
                    <p className="text-xs" style={{ color: '#71717A' }}>{coin.symbol.toUpperCase()}</p>
                  </div>
                </div>

                {/* Price */}
                <div className="col-span-2 text-right">
                  <p className="font-mono font-semibold text-white text-sm">
                    {formatUSD(coin.current_price)}
                  </p>
                </div>

                {/* 24h Change */}
                <div className="col-span-1 text-right">
                  <span
                    className="text-xs font-mono font-semibold px-2 py-0.5 rounded"
                    style={{
                      color: positive ? '#10B981' : '#EF4444',
                      background: positive ? '#10B98115' : '#EF444415',
                    }}
                  >
                    {formatPct(coin.price_change_percentage_24h)}
                  </span>
                </div>

                {/* Market Cap */}
                <div className="col-span-2 text-right hidden sm:block">
                  <p className="text-sm font-mono" style={{ color: '#A1A1AA' }}>
                    {formatUSD(coin.market_cap)}
                  </p>
                </div>

                {/* Volume */}
                <div className="col-span-2 text-right hidden md:block">
                  <p className="text-sm font-mono" style={{ color: '#A1A1AA' }}>
                    {formatUSD(coin.total_volume)}
                  </p>
                </div>

                {/* Sparkline */}
                <div className="col-span-2 text-right hidden lg:block">
                  <MiniSparkline
                    data={coin.sparkline_in_7d?.price || []}
                    positive={positive}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-7xl mx-auto mt-8 text-center">
        <p className="text-xs" style={{ color: '#71717A' }}>
          Data from CoinGecko API · Auto-refreshes every 30s · Graceful degradation on API failure ·{' '}
          <a href="https://sageideas.dev" className="hover:underline" style={{ color: '#06B6D4' }}>
            Built by Jason Teixeira
          </a>
        </p>
      </div>
    </div>
  )
}
