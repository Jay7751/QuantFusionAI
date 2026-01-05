import { motion } from 'framer-motion';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Brain,
  LucideIcon,
  RefreshCw,
  Search,
  Shield,
  TrendingUp,
} from 'lucide-react';
import React, { FormEvent, useState } from 'react';
import { useLocation } from 'react-router-dom';

import AISignalPanel from '@/components/dashboard/AISignalPanel';
import DemoTradingPanel from '@/components/dashboard/DemoTradingPanel';
import RiskPanel from '@/components/dashboard/RiskPanel';
import SentimentPanel from '@/components/dashboard/SentimentPanel';
import StockOverview from '@/components/dashboard/StockOverview';
import TechnicalIndicators from '@/components/dashboard/TechnicalIndicators';
import WatchlistPanel from '@/components/dashboard/WatchlistPanel';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

import { StockData } from '@/data/mockData';
import { useStockDetails } from '@/hooks/useStockAnalysis';
import { cn } from '@/lib/utils';

/* ---------------- Types ---------------- */

interface StatItem {
  label: string;
  value: string;
  change?: string;
  sublabel?: string;
  isPositive?: boolean;
  icon: LucideIcon;
}

/* ---------------- Component ---------------- */

const DashboardPage: React.FC = () => {
  const [selectedStock, setSelectedStock] =
    useState<string>('RELIANCE.NS');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const {
    data: stock,
    loading,
    error,
  }: {
    data: StockData | null;
    loading: boolean;
    error: string | null;
  } = useStockDetails(selectedStock);

  const handleSearch = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    let symbol = searchQuery.toUpperCase().trim();
    if (!symbol.includes('.') && !['BTC', 'ETH'].includes(symbol)) {
      symbol += '.NS';
    }

    setSelectedStock(symbol);
  };

  const stats: StatItem[] = [
    {
      label: 'Portfolio Value',
      value: '₹10,00,000',
      change: '0%',
      isPositive: true,
      icon: TrendingUp,
    },
    {
      label: "Today's P&L",
      value: '₹0',
      change: '0%',
      isPositive: true,
      icon: Activity,
    },
    {
      label: 'Active Signals',
      value: '0',
      sublabel: 'Waiting for signals',
      icon: Brain,
    },
    {
      label: 'Risk Score',
      value: 'Moderate',
      sublabel: 'VIX: 15.8',
      icon: Shield,
    },
  ];

  const location = useLocation();

  const renderContent = () => {
    if (!stock) return null;

    // Default Dashboard View
    if (location.pathname === '/dashboard' || location.pathname === '/dashboard/') {
      return (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="glass-card p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs uppercase text-muted-foreground">
                        {stat.label}
                      </p>
                      <p className="text-2xl font-bold font-mono">
                        {stat.value}
                      </p>

                      {stat.change && (
                        <div
                          className={cn(
                            'flex items-center gap-1 text-sm',
                            stat.isPositive
                              ? 'text-bullish'
                              : 'text-bearish'
                          )}
                        >
                          {stat.isPositive ? (
                            <ArrowUpRight className="w-4 h-4" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4" />
                          )}
                          {stat.change}
                        </div>
                      )}
                    </div>

                    <div
                      className={cn(
                        'w-10 h-10 rounded-lg flex items-center justify-center',
                        stat.isPositive !== undefined
                          ? stat.isPositive
                            ? 'bg-bullish/10'
                            : 'bg-bearish/10'
                          : 'bg-primary/10'
                      )}
                    >
                      <stat.icon className="w-5 h-5" />
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6">
              <StockOverview stock={stock} />
              <TechnicalIndicators symbol={selectedStock} />
            </div>

            <div className="space-y-6">
              <AISignalPanel symbol={selectedStock} />
              <SentimentPanel symbol={selectedStock} />
            </div>
          </div>

          <DemoTradingPanel
            selectedStock={selectedStock}
            onSelectStock={setSelectedStock}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RiskPanel
              symbol={selectedStock}
              currentPrice={stock.price}
            />
            <WatchlistPanel
              onSelectStock={setSelectedStock}
              selectedStock={selectedStock}
            />
          </div>
        </>
      );
    }

    // Specific Views
    return (
      <div className="space-y-6">
        <StockOverview stock={stock} />
        
        {location.pathname === '/dashboard/analysis' && (
          <TechnicalIndicators symbol={selectedStock} />
        )}
        
        {location.pathname === '/dashboard/signals' && (
          <AISignalPanel symbol={selectedStock} />
        )}
        
        {location.pathname === '/dashboard/sentiment' && (
          <SentimentPanel symbol={selectedStock} />
        )}
        
        {location.pathname === '/dashboard/risk' && (
          <RiskPanel
            symbol={selectedStock}
            currentPrice={stock.price}
          />
        )}
        
        {location.pathname === '/dashboard/watchlist' && (
          <WatchlistPanel
            onSelectStock={setSelectedStock}
            selectedStock={selectedStock}
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Trading Dashboard</h1>
          <p className="text-muted-foreground">
            Real-time market insights and AI-powered signals
          </p>
        </div>

        <div className="flex items-center gap-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Symbol (e.g. RELIANCE.NS)"
              className="w-64 pl-10"
            />
          </form>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setSelectedStock(selectedStock)}
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-10">
          Loading analysis for {selectedStock}...
        </div>
      )}

      {error && (
        <div className="text-center py-10 text-red-500">
          Error: {error}
        </div>
      )}

      {!loading && stock && renderContent()}
    </div>
  );
};

export default DashboardPage;
