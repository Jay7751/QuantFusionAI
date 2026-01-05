import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useStockRisk } from '@/hooks/useStockAnalysis';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Gauge,
  Shield,
  Target,
  TrendingDown,
} from 'lucide-react';
import React from 'react';

interface RiskPanelProps {
  symbol: string;
  currentPrice?: number;
}

const RiskPanel: React.FC<RiskPanelProps> = ({ symbol, currentPrice = 0 }) => {
  const { data: risk, loading, error } = useStockRisk(symbol);

  if (loading) {
    return <Card className="p-6 h-[400px] flex items-center justify-center">Loading risk metrics...</Card>;
  }

  if (error || !risk) {
    return <Card className="p-6 h-[400px] flex items-center justify-center text-red-500">Risk metrics unavailable</Card>;
  }

  const getRiskLevel = (volatility: number) => {
    if (volatility < 15) return { label: 'Low', color: 'text-bullish', bg: 'bg-bullish/10' };
    if (volatility < 25) return { label: 'Moderate', color: 'text-warning', bg: 'bg-warning/10' };
    return { label: 'High', color: 'text-bearish', bg: 'bg-bearish/10' };
  };

  const riskLevel = getRiskLevel(risk.volatilityIndex);

  const metrics = [
    {
      label: 'Position Size',
      value: `${risk.positionSize}%`,
      sublabel: 'of portfolio',
      icon: Target,
    },
    {
      label: 'Stop Loss',
      value: `₹${risk.stopLoss.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
      sublabel: currentPrice ? `${((currentPrice - risk.stopLoss) / currentPrice * 100).toFixed(1)}% below` : '-',
      icon: TrendingDown,
      color: 'text-bearish',
    },
    {
      label: 'Target Price',
      value: `₹${risk.targetPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
      sublabel: currentPrice ? `${((risk.targetPrice - currentPrice) / currentPrice * 100).toFixed(1)}% above` : '-',
      icon: ArrowUpRight,
      color: 'text-bullish',
    },
    {
      label: 'Risk:Reward',
      value: `1:${risk.riskRewardRatio.toFixed(1)}`,
      sublabel: risk.riskRewardRatio >= 2 ? 'Favorable' : 'Acceptable',
      icon: Activity,
      color: risk.riskRewardRatio >= 2 ? 'text-bullish' : 'text-warning',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
    >
      <Card className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Risk Management</h3>
          </div>
          <Badge className={cn(
            'font-medium',
            riskLevel.label === 'Low' ? 'badge-bullish' :
            riskLevel.label === 'Moderate' ? 'badge-neutral' : 'badge-bearish'
          )}>
            {riskLevel.label} Risk
          </Badge>
        </div>

        {/* Volatility Index */}
        <div className="mb-6 p-4 rounded-lg bg-secondary/50">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">Volatility (ATR)</span>
            </div>
            <span className={cn('text-lg font-bold font-mono', riskLevel.color)}>
              {risk.volatilityIndex.toFixed(1)}
            </span>
          </div>
          <div className="relative h-3 bg-secondary rounded-full overflow-hidden">
            <div className="absolute inset-0 flex">
              <div className="flex-1 bg-bullish/30" />
              <div className="flex-1 bg-warning/30" />
              <div className="flex-1 bg-bearish/30" />
            </div>
            <motion.div
              initial={{ left: 0 }}
              animate={{ left: `${Math.min(risk.volatilityIndex / 40 * 100, 100)}%` }}
              transition={{ duration: 0.5 }}
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-foreground rounded-full border-2 border-background shadow-lg"
              style={{ marginLeft: '-8px' }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            <span>Low</span>
            <span>Moderate</span>
            <span>High</span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {metrics.map((metric, i) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              className="p-4 rounded-lg border border-border bg-secondary/30"
            >
              <div className="flex items-center gap-2 mb-2">
                <metric.icon className={cn('w-4 h-4', metric.color || 'text-muted-foreground')} />
                <span className="text-xs text-muted-foreground">{metric.label}</span>
              </div>
              <p className={cn('text-xl font-bold font-mono', metric.color || 'text-foreground')}>
                {metric.value}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{metric.sublabel}</p>
            </motion.div>
          ))}
        </div>

        {/* Additional Metrics */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Max Drawdown</span>
              <span className="text-sm font-mono text-bearish">{risk.maxDrawdown.toFixed(1)}%</span>
            </div>
            <Progress value={risk.maxDrawdown} className="h-1.5" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Sharpe Ratio</span>
              <span className={cn(
                'text-sm font-mono',
                risk.sharpeRatio >= 1.5 ? 'text-bullish' : 
                risk.sharpeRatio >= 1 ? 'text-warning' : 'text-bearish'
              )}>
                {risk.sharpeRatio.toFixed(2)}
              </span>
            </div>
            <Progress value={Math.min(risk.sharpeRatio / 3 * 100, 100)} className="h-1.5" />
          </div>
        </div>

        {/* Warning */}
        {risk.volatilityIndex > 20 && (
          <div className="mt-4 p-3 rounded-lg bg-warning/10 border border-warning/20 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
            <p className="text-xs text-warning">
              High market volatility detected. Consider reducing position sizes and tightening stop losses.
            </p>
          </div>
        )}
      </Card>
    </motion.div>
  );
};

export default RiskPanel;
