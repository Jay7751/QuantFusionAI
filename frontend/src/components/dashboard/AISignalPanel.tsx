import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { useStockSignal, useStockIndicators } from '@/hooks/useStockAnalysis';
import { cn } from '@/lib/utils';
import { generateUnifiedSignal } from '@/lib/unifiedSignalGeneration';
import { motion } from 'framer-motion';
import {
    BarChart3,
    Brain,
    HelpCircle,
    Minus,
    Sparkles,
    TrendingDown,
    TrendingUp,
    Clock,
    LogOut,
} from 'lucide-react';
import React, { useMemo } from 'react';

interface AISignalPanelProps {
  symbol: string;
}

const AISignalPanel: React.FC<AISignalPanelProps> = ({ symbol }) => {
  const { data: signal, loading, error } = useStockSignal(symbol);
  const { data: indicators } = useStockIndicators(symbol);

  // Generate unified, consistent signal from indicators
  const unifiedSignal = useMemo(() => {
    if (!indicators) return null;
    return generateUnifiedSignal({
      rsi: indicators.rsi,
      atr: indicators.atr,
      price: indicators.price,
      sma20: indicators.sma20,
      sma50: indicators.sma50,
      sma200: indicators.sma200,
      vwap: indicators.vwap,
    });
  }, [indicators]);

  if (loading) {
    return <Card className="p-6 h-[400px] flex items-center justify-center">Loading AI signal...</Card>;
  }

  if (!unifiedSignal) {
    return <Card className="p-6 h-[400px] flex items-center justify-center text-red-500">Signal unavailable</Card>;
  }

  const signalConfig: Record<string, {
    icon: React.ElementType;
    color: string;
    bgColor: string;
    borderColor: string;
    glowClass: string;
    label: string;
  }> = {
    buy: {
      icon: TrendingUp,
      color: 'text-bullish',
      bgColor: 'bg-bullish/10',
      borderColor: 'border-bullish/30',
      glowClass: 'glow-bullish',
      label: 'BUY',
    },
    hold: {
      icon: Minus,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/30',
      glowClass: '',
      label: 'HOLD',
    },
    sell: {
      icon: TrendingDown,
      color: 'text-bearish',
      bgColor: 'bg-bearish/10',
      borderColor: 'border-bearish/30',
      glowClass: 'glow-bearish',
      label: 'SELL',
    },
  };

  const config = signalConfig[unifiedSignal.signal];
  const SignalIcon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <Card className={cn('glass-card p-6', config.glowClass)}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">AI Signal</h3>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="w-8 h-8">
                <HelpCircle className="w-4 h-4 text-muted-foreground" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="text-sm">AI signals are generated using ensemble machine learning models analyzing price action, technical indicators, and sentiment data.</p>
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Signal Display */}
        <div className={cn(
          'flex items-center justify-center gap-4 p-6 rounded-xl border mb-4',
          config.bgColor,
          config.borderColor
        )}>
          <div className={cn(
            'w-16 h-16 rounded-full flex items-center justify-center',
            config.bgColor
          )}>
            <SignalIcon className={cn('w-8 h-8', config.color)} />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Recommended Action</p>
            <p className={cn('text-3xl font-bold', config.color)}>
              {config.label}
            </p>
          </div>
        </div>

        {/* Holding Timeframe / Exit Strategy */}
        {unifiedSignal.holdingDuration && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mb-6 p-4 rounded-lg border border-border bg-gradient-to-br from-primary/5 to-primary/10"
          >
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-5 h-5 text-primary" />
              <span className="text-sm font-semibold text-foreground">Holding Duration</span>
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-primary">
                  {unifiedSignal.holdingDuration.text}
                </p>
                <p className="text-sm text-muted-foreground">
                  to expect profit potential
                </p>
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1">Confidence</p>
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      'px-2 py-1 rounded text-xs font-medium',
                      unifiedSignal.confidence === 'High' ? 'bg-bullish/20 text-bullish' :
                      unifiedSignal.confidence === 'Medium' ? 'bg-warning/20 text-warning' :
                      'bg-muted text-muted-foreground'
                    )}>
                      {unifiedSignal.confidence}
                    </div>
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1">Risk Level</p>
                  <div className={cn(
                    'px-2 py-1 rounded text-xs font-medium w-fit',
                    unifiedSignal.riskLevel === 'Low' ? 'bg-bullish/20 text-bullish' :
                    unifiedSignal.riskLevel === 'Medium' ? 'bg-warning/20 text-warning' :
                    'bg-bearish/20 text-bearish'
                  )}>
                    {unifiedSignal.riskLevel}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-background/60 border border-border">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {unifiedSignal.reasoning}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Exit Strategy for SELL signals */}
        {unifiedSignal.exitStrategy && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mb-6 p-4 rounded-lg border border-border bg-gradient-to-br from-bearish/5 to-bearish/10"
          >
            <div className="flex items-center gap-2 mb-3">
              <LogOut className="w-5 h-5 text-bearish" />
              <span className="text-sm font-semibold text-foreground">Exit Strategy</span>
            </div>

            <div className="space-y-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1">Confidence</p>
                  <div className={cn(
                    'px-2 py-1 rounded text-xs font-medium w-fit',
                    unifiedSignal.confidence === 'High' ? 'bg-bearish/20 text-bearish' :
                    unifiedSignal.confidence === 'Medium' ? 'bg-warning/20 text-warning' :
                    'bg-muted text-muted-foreground'
                  )}>
                    {unifiedSignal.confidence}
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1">Risk Level</p>
                  <div className={cn(
                    'px-2 py-1 rounded text-xs font-medium w-fit',
                    unifiedSignal.riskLevel === 'Low' ? 'bg-bullish/20 text-bullish' :
                    unifiedSignal.riskLevel === 'Medium' ? 'bg-warning/20 text-warning' :
                    'bg-bearish/20 text-bearish'
                  )}>
                    {unifiedSignal.riskLevel}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-background/60 border border-border">
                <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                  {unifiedSignal.reasoning}
                </p>
                <p className="text-xs text-bearish font-medium">
                  📌 {unifiedSignal.exitStrategy}
                </p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Confidence Score */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">Signal Confidence</span>
            <span className="text-lg font-bold font-mono text-foreground">
              {unifiedSignal.confidence === 'High' ? '90%' :
               unifiedSignal.confidence === 'Medium' ? '60%' :
               '30%'}
            </span>
          </div>
          <Progress 
            value={unifiedSignal.confidence === 'High' ? 90 :
                   unifiedSignal.confidence === 'Medium' ? 60 : 30}
            className="h-2"
          />
          <p className="text-xs text-muted-foreground mt-1">
            {unifiedSignal.confidence === 'High' ? 'High confidence signal' : 
             unifiedSignal.confidence === 'Medium' ? 'Moderate confidence signal' : 
             'Low confidence - use caution'}
          </p>
        </div>

        {/* Explanation */}
        <div className="mb-6 p-4 rounded-lg bg-secondary/50">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Signal Analysis</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {unifiedSignal.reasoning}
          </p>
        </div>

        {/* Key Factors */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Key Factors</span>
          </div>
          <div className="space-y-2">
            {unifiedSignal.keyFactors.map((factor, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded bg-secondary/30">
                <div className={cn(
                  'w-2 h-2 rounded-full',
                  unifiedSignal.signal === 'buy' ? 'bg-bullish' :
                  unifiedSignal.signal === 'sell' ? 'bg-bearish' :
                  'bg-warning'
                )} />
                <span className="text-xs text-muted-foreground">{factor}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </motion.div>
  );
};

export default AISignalPanel;
