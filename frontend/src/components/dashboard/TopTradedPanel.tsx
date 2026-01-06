import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Volume2, RefreshCw } from 'lucide-react';
import { Card } from '@/components/ui/card';

interface Stock {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  volumeFormatted: string;
  signal: 'buy' | 'sell' | 'hold';
  timestamp: string;
}

interface TopTradedPanelProps {
  market?: 'IN' | 'US';
  refreshInterval?: number; // in milliseconds
}

export const TopTradedPanel: React.FC<TopTradedPanelProps> = ({
  market = 'IN',
  refreshInterval = 120000 // 2 minutes default
}) => {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [selectedStock, setSelectedStock] = useState<string | null>(null);

  const fetchTopTraded = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(
        `/api/stocks/top-traded?market=${market}`
      );
      
      if (!response.ok) {
        throw new Error(`Failed to fetch top traded stocks: ${response.statusText}`);
      }
      
      const data = await response.json();
      setStocks(data.stocks || []);
      setLastUpdate(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      console.error('Error fetching top traded:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchTopTraded();
  }, [market]);

  // Auto-refresh
  useEffect(() => {
    const interval = setInterval(fetchTopTraded, refreshInterval);
    return () => clearInterval(interval);
  }, [market, refreshInterval]);

  const getSignalColor = (signal: string) => {
    switch (signal) {
      case 'buy':
        return 'text-green-500 bg-green-50 border-l-4 border-green-500';
      case 'sell':
        return 'text-red-500 bg-red-50 border-l-4 border-red-500';
      default:
        return 'text-gray-500 bg-gray-50 border-l-4 border-gray-500';
    }
  };

  const getSignalIcon = (signal: string) => {
    switch (signal) {
      case 'buy':
        return <TrendingUp className="w-4 h-4" />;
      case 'sell':
        return <TrendingDown className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getSignalLabel = (signal: string) => {
    return signal.toUpperCase();
  };

  const handleStockSelect = (symbol: string) => {
    setSelectedStock(symbol);
    // Emit event or navigate to stock detail view
    window.dispatchEvent(
      new CustomEvent('stock-selected', { detail: { symbol } })
    );
  };

  return (
    <Card className="w-full h-full p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🔥</span>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Top Traded Today
            </h2>
          </div>
          <span className="px-3 py-1 text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 rounded-full">
            {market === 'IN' ? '🇮🇳 India' : '🇺🇸 USA'}
          </span>
        </div>
        
        <button
          onClick={fetchTopTraded}
          disabled={loading}
          className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
          title="Refresh"
        >
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Last Update Info */}
      {lastUpdate && (
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Last updated: {lastUpdate.toLocaleTimeString()}
        </p>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
          <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading && stocks.length === 0 && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin">
            <RefreshCw className="w-6 h-6 text-blue-500" />
          </div>
          <span className="ml-2 text-gray-600 dark:text-gray-400">Loading...</span>
        </div>
      )}

      {/* Stocks Grid */}
      {!loading && stocks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {stocks.map((stock) => (
            <div
              key={stock.symbol}
              onClick={() => handleStockSelect(stock.symbol)}
              className={`${getSignalColor(
                stock.signal
              )} rounded-lg p-4 cursor-pointer hover:shadow-md transition-all transform hover:scale-105`}
            >
              {/* Symbol and Price */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-lg">{stock.symbol}</h3>
                  <p className="text-2xl font-semibold mt-1">
                    ₹{stock.price.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <span className={`inline-flex items-center gap-1 font-semibold text-sm`}>
                    {getSignalIcon(stock.signal)}
                    {getSignalLabel(stock.signal)}
                  </span>
                </div>
              </div>

              {/* Change */}
              <div className={`mb-3 ${stock.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                <p className="text-sm font-medium">
                  {stock.change >= 0 ? '▲' : '▼'} {Math.abs(stock.change).toFixed(2)} (
                  {stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%)
                </p>
              </div>

              {/* Volume */}
              <div className="flex items-center gap-2 text-xs opacity-75">
                <Volume2 className="w-3 h-3" />
                <span>Vol: {stock.volumeFormatted}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && stocks.length === 0 && !error && (
        <div className="flex items-center justify-center py-12">
          <p className="text-gray-500 dark:text-gray-400">
            No data available. Try refreshing.
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
          📊 Data updates every 2 minutes | Click any stock to view details
        </p>
      </div>
    </Card>
  );
};

export default TopTradedPanel;
