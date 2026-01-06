import React from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  BarChart3,
  Volume2,
  Target,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { StockData } from '@/data/mockData';

interface StockOverviewProps {
  stock: StockData;
}

function formatMarketCap(cap: string | number | undefined) {
  if (cap === undefined || cap === null) return 'N/A';

  // Helper to format a numeric crores value
  const fmt = (croresNum: number) =>
    `₹${croresNum.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;

  // If already a number, assume it's rupees -> convert to crores
  if (typeof cap === 'number') {
    return fmt(cap / 1e7);
  }

  // Normalize string
  const s = cap.trim();

  // If string explicitly contains 'Cr' (crore), extract numeric and format
  if (/\bcr\b/i.test(s) || /crore/i.test(s)) {
    const numMatch = s.replace(/,/g, '').match(/[-+]?\d*\.?\d+/);
    if (numMatch) {
      return fmt(parseFloat(numMatch[0]));
    }
    return s; // fallback
  }

  // If string contains 'L' or 'lakh' (lakhs), convert to crores: 1 Lakh = 0.01 Cr
  if (/\b(l|lakh|lac)\b/i.test(s)) {
    const numMatch = s.replace(/,/g, '').match(/[-+]?\d*\.?\d+/);
    if (numMatch) {
      const lakhs = parseFloat(numMatch[0]);
      return fmt((lakhs * 1) / 100); // lakhs -> crores
    }
    return s;
  }

  // If string looks like a plain number (assume rupees), parse and convert
  const numeric = Number(s.replace(/[^0-9.-]/g, ''));
  if (!isNaN(numeric) && numeric > 0) {
    return fmt(numeric / 1e7);
  }

  // Otherwise return original string
  return s;
}

function parseMarketCapToCrores(cap: string | number | undefined): number | null {
  if (cap === undefined || cap === null) return null;
  if (typeof cap === 'number') return cap / 1e7;
  const s = String(cap).trim();
  // If already 'Cr' format
  if (/\bcr\b/i.test(s) || /crore/i.test(s)) {
    const m = s.replace(/,/g, '').match(/[-+]?\d*\.?\d+/);
    return m ? parseFloat(m[0]) : null;
  }
  // If lakhs/lacs
  if (/\b(l|lakh|lac)\b/i.test(s)) {
    const m = s.replace(/,/g, '').match(/[-+]?\d*\.?\d+/);
    return m ? parseFloat(m[0]) / 100 : null; // lakh -> crores
  }
  // Plain number assumed rupees
  const numeric = Number(s.replace(/[^0-9.-]/g, ''));
  if (!isNaN(numeric) && numeric > 0) return numeric / 1e7;
  return null;
}

function generateStockSummary(stock: StockData) {
  const lines: string[] = [];

  // Market cap classification
  const capCr = parseMarketCapToCrores(stock.marketCap);
  if (capCr === null) {
    lines.push(`Market cap: ${stock.marketCap ?? 'N/A'}`);
  } else {
    let size = 'Mid-cap';
    if (capCr >= 5000) size = 'Large-cap';
    else if (capCr < 500) size = 'Small-cap';
    lines.push(`Market cap: ₹${capCr.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr — ${size}`);
  }

  // Trend summary
  if (stock.trend === 'uptrend') {
    lines.push('Trend: Uptrend — price showing upward momentum.');
  } else if (stock.trend === 'downtrend') {
    lines.push('Trend: Downtrend — price showing downward pressure.');
  } else {
    lines.push('Trend: Sideways — price consolidating.');
  }

  // Market bias / sentiment
  if (stock.marketBias === 'bullish') {
    lines.push('Market bias: Bullish — AI signals and news sentiment favor buying.');
  } else if (stock.marketBias === 'bearish') {
    lines.push('Market bias: Bearish — caution advised; consider risk controls.');
  } else {
    lines.push('Market bias: Neutral — mixed signals; watch for confirmation.');
  }

  // Volume note
  if (stock.volume && stock.volume > 0) {
    const volM = (stock.volume / 1_000_000).toFixed(2);
    lines.push(`Volume: ${volM}M — liquidity appears ${stock.volume > 200000 ? 'healthy' : 'low'}.`);
  }

  return lines;
}

const StockOverview: React.FC<StockOverviewProps> = ({ stock }) => {
  const isPositive = stock.change >= 0;
  const TrendIcon = stock.trend === 'uptrend' 
    ? TrendingUp 
    : stock.trend === 'downtrend' 
      ? TrendingDown 
      : Minus;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="glass-card-glow p-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          {/* Stock Info */}
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-2xl font-bold text-foreground">{stock.symbol}</h2>
                <Badge 
                  className={cn(
                    'font-medium',
                    stock.marketBias === 'bullish' ? 'badge-bullish' :
                    stock.marketBias === 'bearish' ? 'badge-bearish' : 'badge-neutral'
                  )}
                >
                  {stock.marketBias.toUpperCase()}
                </Badge>
              </div>
              <p className="text-muted-foreground">{stock.name}</p>
            </div>

            <div className="flex items-baseline gap-4">
              <span className="text-4xl font-bold font-mono text-foreground">
                ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <div className={cn(
                'flex items-center gap-1 text-lg font-semibold',
                isPositive ? 'text-bullish text-glow-bullish' : 'text-bearish text-glow-bearish'
              )}>
                {isPositive ? (
                  <ArrowUpRight className="w-5 h-5" />
                ) : (
                  <ArrowDownRight className="w-5 h-5" />
                )}
                <span>
                  {isPositive ? '+' : ''}{stock.change.toFixed(2)} ({isPositive ? '+' : ''}{stock.changePercent.toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-2 mb-1">
                <Activity className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Trend</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendIcon className={cn(
                  'w-5 h-5',
                  stock.trend === 'uptrend' ? 'text-bullish' :
                  stock.trend === 'downtrend' ? 'text-bearish' : 'text-neutral'
                )} />
                <span className="font-semibold capitalize text-foreground">{stock.trend}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-2 mb-1">
                <Volume2 className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Volume</span>
              </div>
              <p className="font-semibold font-mono text-foreground">
                {(stock.volume / 1000000).toFixed(2)}M
              </p>
            </div>

            <div className="p-3 rounded-lg bg-secondary/50">
                <div className="flex items-center gap-2 mb-1">
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Market Cap</span>
                </div>
                <p className="font-semibold text-foreground">{formatMarketCap(stock.marketCap)}</p>
              </div>

            <div className="p-3 rounded-lg bg-secondary/50">
              <div className="flex items-center gap-2 mb-1">
                <Target className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">52W Range</span>
              </div>
              <p className="font-semibold font-mono text-sm text-foreground">
                ₹{stock.low52w.toLocaleString()} - ₹{stock.high52w.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Price Position Indicator */}
        <div className="mt-6 pt-4 border-t border-border">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>52W Low: ₹{stock.low52w.toLocaleString()}</span>
            <span>52W High: ₹{stock.high52w.toLocaleString()}</span>
          </div>
          <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
            <div 
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-bearish via-warning to-bullish opacity-30"
              style={{ width: '100%' }}
            />
            <motion.div
              initial={{ left: 0 }}
              animate={{ 
                left: `${((stock.price - stock.low52w) / (stock.high52w - stock.low52w)) * 100}%` 
              }}
              transition={{ duration: 0.5 }}
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full shadow-glow-sm border-2 border-background"
              style={{ marginLeft: '-6px' }}
            />
          </div>
        </div>
        
        {/* Generated textual summary */}
        <div className="mt-4">
          <div className="text-sm text-muted-foreground mb-2">Summary</div>
          <div className="text-sm text-foreground space-y-1">
            {generateStockSummary(stock).map((line, idx) => (
              <div key={idx}>{line}</div>
            ))}
          </div>
        </div>
      </Card>
    </motion.div>
  );
};

export default StockOverview;
