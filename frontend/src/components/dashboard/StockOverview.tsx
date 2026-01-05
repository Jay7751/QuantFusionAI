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
              <p className="font-semibold text-foreground">{stock.marketCap}</p>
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
      </Card>
    </motion.div>
  );
};

export default StockOverview;
