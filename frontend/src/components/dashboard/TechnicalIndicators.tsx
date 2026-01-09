import { motion } from 'framer-motion';
import {
  Activity,
  Gauge,
  Target,
  TrendingUp,
} from 'lucide-react';
import React, { useMemo, useState, useEffect } from 'react';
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
import { fetchRegimeSummary, RegimeSummary, getBiasBadgeVariant } from '@/lib/indicatorSummary';
import { StockHistoryItem } from '@/data/mockData';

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

  const [regimeSummary, setRegimeSummary] = useState<RegimeSummary | null>(null);
  const [regimeLoading, setRegimeLoading] = useState(false);

  const currentPrice =
    history && history.length > 0
      ? history[history.length - 1].close
      : 0;

  // Fetch regime summary
  useEffect(() => {
    if (!indicators) return;

    const fetchRegime = async () => {
      setRegimeLoading(true);
      try {
        const summary = await fetchRegimeSummary(symbol);
        setRegimeSummary(summary);
      } catch (err) {
        console.error('Failed to fetch regime summary for', symbol, ':', err);
        // Set a fallback regime summary so UI still displays something
        setRegimeSummary(null);
      } finally {
        setRegimeLoading(false);
      }
    };

    fetchRegime();
  }, [symbol, indicators]);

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

  // Generate technical analysis summary text
  const generateSummary = () => {
    const lines: string[] = [];
    
    // Price vs Moving Averages
    const priceVsSma20 = currentPrice > indicators.sma20 ? 'above' : 'below';
    const priceVsSma50 = currentPrice > indicators.sma50 ? 'above' : 'below';
    const priceVsSma200 = currentPrice > indicators.sma200 ? 'above' : 'below';
    
    lines.push(`📊 PRICE ANALYSIS:`);
    lines.push(`  Current Price: ₹${currentPrice.toFixed(2)}`);
    lines.push(`  • Price is ${priceVsSma20} SMA20 (${indicators.sma20.toFixed(2)})`);
    lines.push(`  • Price is ${priceVsSma50} SMA50 (${indicators.sma50.toFixed(2)})`);
    lines.push(`  • Price is ${priceVsSma200} SMA200 (${indicators.sma200.toFixed(2)})`);
    
    // Trend Analysis
    lines.push(``);
    lines.push(`📈 TREND ANALYSIS:`);
    const allAbove = priceVsSma20 === 'above' && priceVsSma50 === 'above' && priceVsSma200 === 'above';
    const allBelow = priceVsSma20 === 'below' && priceVsSma50 === 'below' && priceVsSma200 === 'below';
    
    if (allAbove) {
      lines.push(`  Strong BULLISH trend (all MAs aligned)`);
    } else if (allBelow) {
      lines.push(`  Strong BEARISH trend (all MAs aligned)`);
    } else if (priceVsSma50 === 'above' && priceVsSma200 === 'above') {
      lines.push(`  BULLISH trend (price above major MAs)`);
    } else if (priceVsSma50 === 'below' && priceVsSma200 === 'below') {
      lines.push(`  BEARISH trend (price below major MAs)`);
    } else {
      lines.push(`  MIXED trend (MAs not aligned)`);
    }
    
    // RSI Analysis
    lines.push(``);
    lines.push(`🎯 MOMENTUM (RSI):`);
    lines.push(`  RSI(14): ${indicators.rsi.toFixed(1)} - ${rsiZone.label}`);
    if (indicators.rsi >= 70) {
      lines.push(`  • Overbought territory - possible reversal or consolidation`);
    } else if (indicators.rsi <= 30) {
      lines.push(`  • Oversold territory - potential bounce or reversal`);
    } else if (indicators.rsi >= 50) {
      lines.push(`  • Positive momentum with room to move higher`);
    } else {
      lines.push(`  • Weakening momentum, approaching oversold`);
    }
    
    // Volatility Analysis
    lines.push(``);
    lines.push(`📌 VOLATILITY (ATR):`);
    lines.push(`  ATR(14): ${indicators.atr.toFixed(2)}`);
    const atrPercent = ((indicators.atr / currentPrice) * 100).toFixed(2);
    lines.push(`  • Average daily swing: ${atrPercent}% of price`);
    
    // VWAP Analysis
    lines.push(``);
    lines.push(`💰 VOLUME-WEIGHTED PRICE (VWAP):`);
    const vwapStatus = currentPrice > indicators.vwap ? 'above' : 'below';
    lines.push(`  Price is ${vwapStatus} VWAP (${indicators.vwap.toFixed(2)})`);
    if (currentPrice > indicators.vwap) {
      lines.push(`  • Institutional buying dominance`);
    } else {
      lines.push(`  • Institutional selling dominance`);
    }
    
    // Overall Signal
    lines.push(``);
    lines.push(`🔔 SIGNAL:`);
    let bullishCount = 0;
    let bearishCount = 0;
    
    if (priceVsSma20 === 'above') bullishCount++;
    else bearishCount++;
    if (priceVsSma50 === 'above') bullishCount++;
    else bearishCount++;
    if (priceVsSma200 === 'above') bullishCount++;
    else bearishCount++;
    if (indicators.rsi < 50) bearishCount++;
    else bullishCount++;
    if (currentPrice > indicators.vwap) bullishCount++;
    else bearishCount++;
    
    if (bullishCount > bearishCount) {
      lines.push(`  ✅ BULLISH bias (${bullishCount}/${bullishCount + bearishCount} factors positive)`);
    } else if (bearishCount > bullishCount) {
      lines.push(`  ❌ BEARISH bias (${bearishCount}/${bullishCount + bearishCount} factors negative)`);
    } else {
      lines.push(`  ⚠️ NEUTRAL bias (${bullishCount}/${bullishCount + bearishCount} balanced)`);
    }
    
    return lines.join('\n');
  };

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

        {/* Regime Summary Card */}
        {regimeSummary && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-lg border border-border bg-secondary/30"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="text-sm font-semibold text-foreground mb-1">
                  Technical Regime
                </h4>
                <p className="text-base font-bold text-foreground">
                  {regimeSummary.regime}
                </p>
              </div>
              <Badge variant={getBiasBadgeVariant(regimeSummary.bias)}>
                {regimeSummary.bias === 'Bullish'
                  ? '📈'
                  : regimeSummary.bias === 'Bearish'
                  ? '📉'
                  : '➡️'}{' '}
                {regimeSummary.bias}
              </Badge>
            </div>

            <p className="text-sm text-foreground mb-3">
              {regimeSummary.summary}
            </p>

            <div className="space-y-2 text-xs text-muted-foreground">
              <p>{regimeSummary.trendText}</p>
              <p>{regimeSummary.momentumText}</p>
              {regimeSummary.volatilityText && <p>{regimeSummary.volatilityText}</p>}
            </div>

            <div className="mt-3 p-3 rounded-lg bg-primary/5 border border-primary/20">
              <p className="text-xs text-foreground italic">
                💡 {regimeSummary.actionNote}
              </p>
            </div>
          </motion.div>
        )}

        {/* Technical Analysis Summary Text Box */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 p-4 rounded-lg border border-border bg-muted/50"
        >
          <h4 className="text-sm font-semibold text-foreground mb-3">Technical Analysis Summary</h4>
          <div className="bg-background/60 p-4 rounded border border-border font-mono text-xs text-muted-foreground whitespace-pre-wrap leading-relaxed overflow-auto max-h-64">
            {generateSummary()}
          </div>
        </motion.div>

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
