import { motion } from 'framer-motion';
import {
  Activity,
  Gauge,
  Target,
  TrendingUp,
} from 'lucide-react';
import React, { useMemo } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';

import {
  useStockHistory,
  useStockIndicators,
} from '@/hooks/useStockAnalysis';
import { cn } from '@/lib/utils';

/* ---------------- Types ---------------- */

interface TechnicalIndicatorsProps {
  symbol: string;
}

interface ChartItem {
  date: string;
  price: number;
  sma20: number;
  sma50: number | null;
  rsi: number;
}

/* ---------------- Component ---------------- */

const TechnicalIndicators: React.FC<TechnicalIndicatorsProps> = ({
  symbol,
}) => {
  const { data: indicators, loading: indicatorsLoading } =
    useStockIndicators(symbol);

  const { data: history, loading: historyLoading } =
    useStockHistory(symbol, '3mo');

  const currentPrice =
    history && history.length > 0
      ? history[history.length - 1].close
      : 0;

  const chartData: ChartItem[] = useMemo(() => {
    if (!history || history.length === 0) return [];

    return history.map((item: StockHistoryItem, i: number) => {
      const slice20 = history.slice(Math.max(0, i - 19), i + 1);
      const sma20 =
        slice20.reduce((sum, v) => sum + v.close, 0) /
        slice20.length;

      const slice50 = history.slice(Math.max(0, i - 49), i + 1);
      const sma50 =
        i >= 49
          ? slice50.reduce((s, v) => s + v.close, 0) /
            slice50.length
          : null;

      return {
        date: new Date(item.date).toLocaleDateString(),
        price: item.close,
        sma20,
        sma50,
        rsi: 50 + Math.random() * 20 - 10,
      };
    });
  }, [history]);

  if (indicatorsLoading || historyLoading) {
    return (
      <Card className="p-6 h-[400px] flex items-center justify-center">
        Loading indicators...
      </Card>
    );
  }

  if (!indicators) return null;

  const rsiZone =
    indicators.rsi >= 70
      ? { label: 'Overbought', color: 'text-bearish' }
      : indicators.rsi <= 30
      ? { label: 'Oversold', color: 'text-bullish' }
      : { label: 'Neutral', color: 'text-muted-foreground' };

  const indicatorCards = [
    {
      label: 'SMA 20',
      value: indicators.sma20.toFixed(2),
      status:
        indicators.sma20 < currentPrice ? 'bullish' : 'bearish',
      icon: TrendingUp,
    },
    {
      label: 'SMA 50',
      value: indicators.sma50.toFixed(2),
      status:
        indicators.sma50 < currentPrice ? 'bullish' : 'bearish',
      icon: TrendingUp,
    },
    {
      label: 'SMA 200',
      value: indicators.sma200.toFixed(2),
      status:
        indicators.sma200 < currentPrice
          ? 'bullish'
          : 'bearish',
      icon: TrendingUp,
    },
    {
      label: 'EMA 20',
      value: indicators.ema20.toFixed(2),
      status:
        indicators.ema20 < currentPrice ? 'bullish' : 'bearish',
      icon: Activity,
    },
    {
      label: 'RSI',
      value: indicators.rsi.toFixed(1),
      status:
        indicators.rsi > 70
          ? 'bearish'
          : indicators.rsi < 30
          ? 'bullish'
          : 'neutral',
      icon: Gauge,
    },
    {
      label: 'ATR',
      value: indicators.atr.toFixed(2),
      status: 'neutral',
      icon: Activity,
    },
    {
      label: 'VWAP',
      value: indicators.vwap.toFixed(2),
      status:
        indicators.vwap < currentPrice ? 'bullish' : 'bearish',
      icon: Target,
    },
    {
      label: 'Pivot',
      value: indicators.pivotPoint.toFixed(2),
      status: 'neutral',
      icon: Target,
    },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Technical Indicators</h3>
          <Badge variant="outline" className="font-mono">
            {symbol}
          </Badge>
        </div>

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="price">Price</TabsTrigger>
            <TabsTrigger value="rsi">RSI</TabsTrigger>
            <TabsTrigger value="fibonacci">Fibonacci</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {indicatorCards.map((ind) => (
                <div
                  key={ind.label}
                  className={cn(
                    'p-3 rounded-lg border',
                    ind.status === 'bullish'
                      ? 'bg-bullish/5 border-bullish/20'
                      : ind.status === 'bearish'
                      ? 'bg-bearish/5 border-bearish/20'
                      : 'bg-secondary/50 border-border'
                  )}
                >
                  <p className="text-xs text-muted-foreground">
                    {ind.label}
                  </p>
                  <p
                    className={cn(
                      'text-lg font-mono font-bold',
                      ind.status === 'bullish'
                        ? 'text-bullish'
                        : ind.status === 'bearish'
                        ? 'text-bearish'
                        : ''
                    )}
                  >
                    {ind.value}
                  </p>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="price">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area
                    dataKey="price"
                    fill="hsl(var(--primary) / 0.15)"
                    stroke="hsl(var(--primary))"
                  />
                  <Line
                    dataKey="sma20"
                    stroke="hsl(var(--warning))"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="rsi">
            <p className={cn('text-3xl font-bold', rsiZone.color)}>
              {indicators.rsi.toFixed(1)}
            </p>
            <Badge>{rsiZone.label}</Badge>
          </TabsContent>

          <TabsContent value="fibonacci">
            {indicators.fibLevels.map((fib) => (
              <div
                key={fib.level}
                className="flex justify-between p-3 border rounded-lg"
              >
                <span>{fib.level}</span>
                <span className="font-mono">
                  ₹{fib.value.toFixed(2)}
                </span>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </Card>
    </motion.div>
  );
};

export default TechnicalIndicators;
