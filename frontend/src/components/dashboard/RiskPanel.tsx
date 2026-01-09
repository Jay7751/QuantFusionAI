import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  BarChart3,
  Shield,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

interface RiskPanelProps {
  symbol: string;
  currentPrice: number;
}

interface RiskMetrics {
  max_daily_loss: number;
  today_losses: number;
  circuit_breaker: {
    trading_enabled: boolean;
    loss_pct: number;
    remaining_loss: number;
    message: string;
  };
  portfolio_concentration: {
    total_exposed: number;
    total_exposed_pct: number;
    max_single_position_pct: number;
    within_limits: boolean;
  };
  active_trades: number;
  positions: Array<{
    symbol: string;
    value: number;
    pct_of_portfolio: number;
  }>;
}

const RiskPanel: React.FC<RiskPanelProps> = ({ symbol, currentPrice }) => {
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRiskMetrics = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch('http://localhost:5000/api/risk/daily-status');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: Failed to fetch risk metrics`);
        }
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
          throw new Error('Invalid response format - expected JSON');
        }
        const data = await response.json();
        setRiskMetrics(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        console.error('Failed to fetch risk metrics:', err);
      } finally {
        setLoading(false);
      }
    };

    // Fetch on mount and every 15 seconds
    fetchRiskMetrics();
    const interval = setInterval(fetchRiskMetrics, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <Card className="glass-card p-6">
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="animate-spin mb-2">⏳</div>
            <p className="text-sm text-muted-foreground">Loading risk metrics...</p>
          </div>
        </div>
      </Card>
    );
  }

  if (error || !riskMetrics) {
    return (
      <Card className="glass-card p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {error || 'Failed to load risk metrics'}
          </AlertDescription>
        </Alert>
      </Card>
    );
  }

  const dailyLossLimit = riskMetrics.max_daily_loss;
  const todayLosses = Math.abs(riskMetrics.today_losses);
  const remainingLimit = dailyLossLimit - todayLosses;
  const lossPercentage = (todayLosses / dailyLossLimit) * 100;
  const isTradeDisabled = !riskMetrics.circuit_breaker.trading_enabled;
  const concentration = riskMetrics.portfolio_concentration;

return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      <Card className={cn(
        'glass-card p-6 space-y-6',
        isTradeDisabled && 'border-red-500/50 bg-red-50/5 dark:bg-red-950/10'
      )}>
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Risk Management
          </h3>
          <Badge
            variant={riskMetrics.circuit_breaker.trading_enabled ? 'outline' : 'destructive'}
            className={cn(
              'flex items-center gap-1',
              riskMetrics.circuit_breaker.trading_enabled
                ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-400'
                : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-400'
            )}
          >
            {riskMetrics.circuit_breaker.trading_enabled ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                Active
              </>
            ) : (
              <>
                <AlertCircle className="w-3 h-3" />
                Disabled
              </>
            )}
          </Badge>
        </div>

        {/* Daily Loss Tracking */}
        <div className="space-y-3">
          <div className="flex justify-between items-baseline">
            <p className="text-sm text-muted-foreground">Daily Loss Limit</p>
            <p className="text-2xl font-bold font-mono">
              ₹{dailyLossLimit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Today's Loss</span>
              <span className={cn(
                'font-semibold',
                todayLosses > 0 ? 'text-red-600' : 'text-green-600'
              )}>
                {todayLosses > 0 ? '-' : '+'}₹{todayLosses.toLocaleString('en-IN', {
                  maximumFractionDigits: 0,
                })}
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
              <motion.div
                className={cn(
                  'h-full rounded-full transition-colors',
                  lossPercentage < 50 ? 'bg-green-500' :
                  lossPercentage < 80 ? 'bg-yellow-500' :
                  'bg-red-500'
                )}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(lossPercentage, 100)}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>

            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">
                {lossPercentage.toFixed(1)}% used
              </span>
              <span className="text-muted-foreground">
                ₹{remainingLimit.toLocaleString('en-IN', {
                  maximumFractionDigits: 0,
                })} remaining
              </span>
            </div>
          </div>
        </div>

        {/* Portfolio Concentration */}
        <div className="pt-3 border-t border-border">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Portfolio Concentration
            </h4>
            <Badge
              variant={concentration.within_limits ? 'outline' : 'destructive'}
              className="text-xs"
            >
              {concentration.total_exposed_pct.toFixed(1)}%
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="p-2 rounded-lg bg-secondary">
              <p className="text-xs text-muted-foreground">Total Exposed</p>
              <p className="font-mono font-semibold">
                ₹{concentration.total_exposed.toLocaleString('en-IN', {
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div className="p-2 rounded-lg bg-secondary">
              <p className="text-xs text-muted-foreground">Max Position</p>
              <p className="font-mono font-semibold">
                {concentration.max_single_position_pct.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        {/* Active Trades */}
        <div className="pt-3 border-t border-border">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Active Trades</p>
            <Badge variant="secondary" className="font-mono text-lg px-3">
              {riskMetrics.active_trades}
            </Badge>
          </div>
        </div>

        {/* Warning Messages */}
        {isTradeDisabled && riskMetrics.circuit_breaker.message && (
          <Alert variant="destructive" className="bg-red-50/50 dark:bg-red-950/50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-sm">
              {riskMetrics.circuit_breaker.message}
            </AlertDescription>
          </Alert>
        )}

        {lossPercentage >= 50 && lossPercentage < 100 && (
          <Alert className="bg-amber-50/50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-sm text-amber-900 dark:text-amber-200">
              Caution: {lossPercentage.toFixed(1)}% of daily loss limit used. Consider reducing position sizes.
            </AlertDescription>
          </Alert>
        )}

        {!concentration.within_limits && (
          <Alert className="bg-blue-50/50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800">
            <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <AlertDescription className="text-sm text-blue-900 dark:text-blue-200">
              Portfolio concentration exceeds limits. Review position sizing.
            </AlertDescription>
          </Alert>
        )}

        {/* Positions List */}
        {riskMetrics.positions.length > 0 && (
          <div className="pt-3 border-t border-border">
            <h4 className="text-sm font-semibold mb-2">Positions</h4>
            <div className="space-y-2">
              {riskMetrics.positions.slice(0, 5).map((pos) => (
                <div key={pos.symbol} className="flex justify-between text-xs p-2 rounded-lg bg-secondary">
                  <span className="font-mono font-semibold">{pos.symbol}</span>
                  <span className="text-muted-foreground">
                    {pos.pct_of_portfolio.toFixed(1)}%
                  </span>
                </div>
              ))}
              {riskMetrics.positions.length > 5 && (
                <p className="text-xs text-muted-foreground text-center py-1">
                  +{riskMetrics.positions.length - 5} more positions
                </p>
              )}
            </div>
          </div>
        )}
      </Card>
    </motion.div>
  );
};

export default RiskPanel;
