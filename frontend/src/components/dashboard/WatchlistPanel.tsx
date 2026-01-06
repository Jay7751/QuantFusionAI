import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { watchlistAPI, stockAPI } from '@/services/api';
import { motion } from 'framer-motion';
import {
  Loader2,
  Star,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface WatchlistItem {
  symbol: string;
  name?: string;
  price: number;
  change?: number;
  changePercent: number;
  signal?: 'buy' | 'sell' | 'hold';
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
      setLoading(true);
      const response = await watchlistAPI.getWatchlist();
      const items = response.data || [];

      // Fetch price data for each stock in parallel
      const enrichedItems = await Promise.all(
        items.map(async (item: any) => {
          try {
            // Prefer full details which include change and changePercent
            let detailsRes;
            try {
              detailsRes = await stockAPI.getDetails(item.symbol);
            } catch (e) {
              detailsRes = null;
            }

            const priceRes = await stockAPI.getPrice(item.symbol);
            const details = detailsRes?.data || null;
            const priceData = priceRes?.data || {};

            const parseNum = (v: any) => {
              if (v === null || v === undefined) return NaN;
              if (typeof v === 'number') return v;
              try {
                return Number(String(v).replace(/[, %]/g, ''));
              } catch (e) {
                return NaN;
              }
            };

            // Use details fields if available, otherwise fall back to priceData
            const current = parseNum(
              details?.price ?? priceData.currentPrice ?? priceData.price ?? priceData.lastPrice ?? priceData.ltp ?? 0
            ) || 0;

            const prev = parseNum(
              details?.previousClose ?? details?.prevClose ?? details?.close ?? priceData.previousClose ?? priceData.prevClose ?? priceData.close ?? null
            );

            // Prefer change and changePercent from details, then from priceData
            const rawChange = details?.change ?? priceData.change ?? details?.delta ?? null;
            const rawCp = details?.changePercent ?? details?.change_percent ?? priceData.changePercent ?? priceData.change_percent ?? priceData.change_pct ?? null;

            let computedChangePercent = NaN;
            if (rawCp !== undefined && rawCp !== null) {
              computedChangePercent = parseNum(rawCp);
            } else if (!Number.isNaN(current) && !Number.isNaN(prev) && prev !== 0) {
              computedChangePercent = ((current - prev) / Math.abs(prev)) * 100;
            } else if (rawChange !== undefined && rawChange !== null) {
              const ch = parseNum(rawChange);
              const prevFromChange = !Number.isNaN(current) ? current - ch : NaN;
              computedChangePercent = !Number.isNaN(prevFromChange) && prevFromChange !== 0 ? (ch / prevFromChange) * 100 : 0;
            } else {
              computedChangePercent = 0;
            }

            const changeVal = rawChange !== undefined && rawChange !== null ? parseNum(rawChange) : (!Number.isNaN(current) && !Number.isNaN(prev) ? current - prev : 0);

            return {
              symbol: item.symbol,
              name: item.name || details?.name || priceData.name || '',
              price: current,
              changePercent: Number.isNaN(computedChangePercent) ? 0 : Number(computedChangePercent),
              change: Number.isNaN(changeVal) ? 0 : Number(changeVal),
            };
          } catch (err) {
            console.error(`Error fetching price for ${item.symbol}:`, err);
            return {
              symbol: item.symbol,
              name: item.name || '',
              price: 0,
              changePercent: 0,
              change: 0,
            };
          }
        })
      );

      setWatchlist(enrichedItems);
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
    buy: { label: 'BUY' },
    hold: { label: 'HOLD' },
    sell: { label: 'SELL' },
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
            <Button
              size="sm"
              variant="ghost"
              className="gap-1 h-8"
              onClick={fetchWatchlist}
              disabled={loading}
              title="Refresh watchlist"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            </Button>

            <Button
              size="sm"
              className="gap-1 h-8"
              onClick={handleAddSelected}
              disabled={!selectedStock || addingSelected || isSelectedInWatchlist}
            >
              {addingSelected ? (
                <span className="flex items-center gap-2 text-xs">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Adding...
                </span>
              ) : isSelectedInWatchlist ? (
                <span className="text-xs">Already added ✓</span>
              ) : (
                <span className="text-xs">{selectedStock ? `${selectedStock.split('.')[0]} +` : 'Select symbol'}</span>
              )}
            </Button>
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
              const isPositive = (item.changePercent || 0) >= 0;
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
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="font-semibold text-foreground">{item.symbol}</span>
                    <span className="font-mono text-sm text-muted-foreground">
                      ₹{(item.price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <p className={cn(
                      'text-xs font-mono font-semibold',
                      isPositive ? 'text-bullish' : 'text-bearish'
                    )}>
                      {isPositive ? '+' : ''}{(item.changePercent || 0).toFixed(2)}%
                    </p>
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
