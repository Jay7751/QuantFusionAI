import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { useStockSignal } from '@/hooks/useStockAnalysis';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import {
    BarChart3,
    Brain,
    HelpCircle,
    Minus,
    Sparkles,
    TrendingDown,
    TrendingUp,
} from 'lucide-react';
import React from 'react';

interface AISignalPanelProps {
  symbol: string;
}

const AISignalPanel: React.FC<AISignalPanelProps> = ({ symbol }) => {
  const { data: signal, loading, error } = useStockSignal(symbol);

  if (loading) {
    return <Card className="p-6 h-[400px] flex items-center justify-center">Loading AI signal...</Card>;
  }

  if (error || !signal) {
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
    // Fallbacks
    neutral: {
      icon: Minus,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/30',
      glowClass: '',
      label: 'NEUTRAL',
    }
  };

  const config = signalConfig[signal.signal.toLowerCase()] || signalConfig['neutral'];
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

        {/* Confidence Score */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">Confidence Score</span>
            <span className="text-lg font-bold font-mono text-foreground">{signal.confidence}%</span>
          </div>
          <Progress 
            value={signal.confidence} 
            className="h-2"
          />
          <p className="text-xs text-muted-foreground mt-1">
            {signal.confidence >= 75 ? 'High confidence' : 
             signal.confidence >= 50 ? 'Moderate confidence' : 'Low confidence'}
          </p>
        </div>

        {/* Explanation */}
        <div className="mb-6 p-4 rounded-lg bg-secondary/50">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-foreground">Why this signal?</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {signal.explanation}
          </p>
        </div>

        {/* Feature Importance */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Key Factors</span>
          </div>
          <div className="space-y-2">
            {signal.featureImportance.slice(0, 5).map((feature: { feature: string; importance: number; direction: 'positive' | 'negative' }, i: number) => (
              <div key={feature.feature} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-28 truncate">
                  {feature.feature}
                </span>
                <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${feature.importance * 100}%` }}
                    transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
                    className={cn(
                      'h-full rounded-full',
                      feature.direction === 'positive' ? 'bg-bullish' : 'bg-bearish'
                    )}
                  />
                </div>
                <span className="text-xs font-mono text-muted-foreground w-10 text-right">
                  {(feature.importance * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </motion.div>
  );
};

export default AISignalPanel;
