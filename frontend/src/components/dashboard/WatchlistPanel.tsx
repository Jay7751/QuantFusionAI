import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { watchlistAPI } from '@/services/api';
import { motion } from 'framer-motion';
import {
    Minus,
    Loader2,
    Star,
    Trash2,
    TrendingDown,
    TrendingUp
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface WatchlistItem {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  signal: 'buy' | 'sell' | 'hold';
}

interface WatchlistPanelProps {
  onSelectStock: (symbol: string) => void;
  selectedStock: string;
}

const WatchlistPanel: React.FC<WatchlistPanelProps> = ({ 
  onSelectStock,
  selectedStock,
}) => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [addingSelected, setAddingSelected] = useState(false);
  const [removing, setRemoving] = useState<Record<string, boolean>>({});

  const fetchWatchlist = async () => {
    try {
      const response = await watchlistAPI.getWatchlist();
      setWatchlist(response.data);
    } catch (error) {
      console.error('Error fetching watchlist:', error);
      toast.error('Failed to load watchlist');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const handleAddSelected = async () => {
    if (!selectedStock) return;
    try {
      setAddingSelected(true);
      await watchlistAPI.addStock(selectedStock.toUpperCase());
      fetchWatchlist();
      toast.success(`${selectedStock.toUpperCase()} added to watchlist`);
    } catch (error) {
      toast.error('Failed to add stock');
    } finally {
      setAddingSelected(false);
    }
  };

  const handleRemoveStock = async (e: React.MouseEvent, symbol: string) => {
    e.stopPropagation();
    try {
      setRemoving((prev) => ({ ...prev, [symbol]: true }));
      await watchlistAPI.removeStock(symbol);
      fetchWatchlist();
      toast.success(`${symbol} removed from watchlist`);
    } catch (error) {
      toast.error('Failed to remove stock');
    } finally {
      setRemoving((prev) => ({ ...prev, [symbol]: false }));
    }
  };

  const signalConfig = {
    buy: { icon: TrendingUp, color: 'text-bullish', label: 'BUY' },
    hold: { icon: Minus, color: 'text-warning', label: 'HOLD' },
    sell: { icon: TrendingDown, color: 'text-bearish', label: 'SELL' },
  };

  const filtered = query
    ? watchlist.filter(
        (item) =>
          item.symbol.toLowerCase().includes(query.toLowerCase()) ||
          item.name.toLowerCase().includes(query.toLowerCase())
      )
    : watchlist;

  const isSelectedInWatchlist = watchlist.some(
    (item) => 
      item.symbol.toUpperCase() === selectedStock?.toUpperCase() || 
      item.symbol.toUpperCase().replace('.NS', '') === selectedStock?.toUpperCase().replace('.NS', '')
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <Card className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Watchlist</h3>
          </div>
          <div className="flex gap-2 w-full justify-end">
            <div className="mr-auto">
              <Input
                placeholder="Search watchlist..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-40 h-8 text-xs"
              />
            </div>
            {!isSelectedInWatchlist && (
            <Button
              size="sm"
              className="gap-1 h-8"
              onClick={handleAddSelected}
              disabled={!selectedStock || addingSelected}
            >
              {addingSelected ? (
                <span className="flex items-center gap-2 text-xs">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Adding...
                </span>
              ) : (
                <span className="text-xs">{selectedStock ? `${selectedStock.split('.')[0]} +` : 'Select a symbol'}</span>
              )}
            </Button>
            )}
          </div>
        </div>

        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {loading ? (
            <div className="text-center py-4 text-muted-foreground">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8">
              <Star className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-muted-foreground">No stocks in watchlist</p>
              <p className="text-xs text-muted-foreground">Add stocks to track them here</p>
            </div>
          ) : (
            filtered.map((item, i) => {
              const signalKey = (item.signal && signalConfig[item.signal]) ? item.signal : 'hold';
              const signal = signalConfig[signalKey];
              const SignalIcon = signal.icon;
              const isPositive = item.change >= 0;
              const isSelected = item.symbol === selectedStock;

              return (
                <motion.div
                  key={item.symbol}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * i }}
                  onClick={() => onSelectStock(item.symbol)}
                  className={cn(
                    'flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all duration-200 group',
                    isSelected
                      ? 'bg-primary/10 border border-primary/30'
                      : 'bg-secondary/30 hover:bg-secondary/60 border border-transparent'
                  )}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={cn(
                      'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                      isPositive ? 'bg-bullish/10' : 'bg-bearish/10'
                    )}>
                      <SignalIcon className={cn('w-5 h-5', signal.color)} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground">{item.symbol}</span>
                        <Badge 
                          variant="outline" 
                          className={cn(
                            'text-xs py-0 px-1.5',
                            signal.color
                          )}
                        >
                          {signal.label}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{item.name}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono font-semibold text-foreground">
                        ₹{item.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                      <p className={cn(
                        'text-xs font-mono',
                        isPositive ? 'text-bullish' : 'text-bearish'
                      )}>
                        {isPositive ? '+' : ''}{item.changePercent.toFixed(2)}%
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => handleRemoveStock(e, item.symbol)}
                      disabled={!!removing[item.symbol]}
                    >
                      {removing[item.symbol] ? (
                        <Loader2 className="w-4 h-4 animate-spin text-destructive" />
                      ) : (
                        <Trash2 className="w-4 h-4 text-destructive" />
                      )}
                    </Button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </Card>
    </motion.div>
  );
};

export default WatchlistPanel;
