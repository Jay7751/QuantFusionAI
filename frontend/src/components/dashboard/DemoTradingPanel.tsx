import {
    BarChart2,
    History,
    Minus,
    PieChart,
  Plus,
  Wallet
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from 'recharts';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { Trade } from '@/data/mockData';
import { cn } from '@/lib/utils';
import { tradingAPI } from '@/services/api';

/* ---------------- Types ---------------- */

interface Position {
  symbol: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  pnl: number;
  pnlPercent: number;
}

interface DemoTradingPanelProps {
  selectedStock: string;
  onSelectStock: (symbol: string) => void;
  onTrade?: () => void;
}

/* ---------------- Mock Data ---------------- */

const mockStocks: Record<string, { price: number }> = {
  'RELIANCE.NS': { price: 2450.75 },
  'TCS.NS': { price: 3890.2 },
  'INFY.NS': { price: 1625.4 },
  'HDFCBANK.NS': { price: 1520.1 },
  'ICICIBANK.NS': { price: 1098.6 },
};

const COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--bullish))',
  'hsl(var(--bearish))',
  'hsl(var(--warning))',
  'hsl(var(--accent))',
];

/* ---------------- Component ---------------- */

const DemoTradingPanel: React.FC<DemoTradingPanelProps> = ({
  selectedStock,
  onSelectStock,
  onTrade,
}) => {
  const [balance, setBalance] = useState<number>(0);
  const [positions, setPositions] = useState<Position[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [pnlHistory, setPnlHistory] = useState<Array<{ date: string; pnl: number }>>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [isTradeDialogOpen, setIsTradeDialogOpen] = useState(false);
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [tradeSymbol, setTradeSymbol] = useState<string>(selectedStock);
  const [tradeQuantity, setTradeQuantity] = useState<string>('1');
  const [placingTrade, setPlacingTrade] = useState<boolean>(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [portfolioRes, tradesRes] = await Promise.all([
        tradingAPI.getPortfolio(),
        tradingAPI.getTrades(),
      ]);
      setBalance(portfolioRes.data.cash || 0);
      setPositions(portfolioRes.data.positions || []);
      setTrades(tradesRes.data || []);
      
      // Generate P&L history from trades
      const pnlByDate: Record<string, number> = {};
      tradesRes.data?.forEach((t: Trade) => {
        const date = new Date(t.timestamp).toLocaleDateString('en-IN', { weekday: 'short' });
        const tradeValue = t.type === 'buy' ? -t.total : t.total;
        pnlByDate[date] = (pnlByDate[date] || 0) + tradeValue;
      });
      
      const history = Object.entries(pnlByDate)
        .map(([date, pnl]) => ({ date, pnl }))
        .slice(-7); // Last 7 days
      
      setPnlHistory(history.length > 0 ? history : [{ date: 'Today', pnl: 0 }]);
    } catch {
      toast.error('Failed to load trading data');
      setPnlHistory([{ date: 'Today', pnl: 0 }]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setTradeSymbol(selectedStock);
  }, [selectedStock]);

  const totalInvested = positions.reduce(
    (sum, p) => sum + p.quantity * p.avgPrice,
    0
  );
  const totalCurrentValue = positions.reduce(
    (sum, p) => sum + p.quantity * p.currentPrice,
    0
  );
  const totalPnL = totalCurrentValue - totalInvested;
  const totalPnLPercent =
    totalInvested > 0 ? (totalPnL / totalInvested) * 100 : 0;

  const tradeDistribution = positions.map((p) => ({
    name: p.symbol,
    value: p.quantity * p.currentPrice,
  }));

  const executeTrade = async () => {
    const qty = parseInt(tradeQuantity);
    if (!qty || qty <= 0) {
      toast.error('Invalid quantity');
      return;
    }

    try {
      setPlacingTrade(true);
      await tradingAPI.placeTrade({
        symbol: tradeSymbol,
        type: tradeType,
        quantity: qty,
      });

      toast.success(`${tradeType.toUpperCase()} ${tradeSymbol} executed`);
      setIsTradeDialogOpen(false);
      fetchData();
      if (onTrade) onTrade();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        toast.error((err as any)?.response?.data?.error || 'Trade failed');
      } else if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error('Trade failed');
      }
    } finally {
      setPlacingTrade(false);
    }
  };

  if (loading && positions.length === 0) {
    return (
      <Card className="p-6 h-[400px] flex items-center justify-center">
        Loading trading data...
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="glass-card p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold">Demo Trading</h3>
              <p className="text-xs text-muted-foreground">
                Paper trading simulation
              </p>
            </div>
          </div>

          <Dialog
            open={isTradeDialogOpen}
            onOpenChange={setIsTradeDialogOpen}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                New Trade
              </Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>Execute Trade</DialogTitle>
                <DialogDescription>
                  Place a simulated trade
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    className={cn(
                      'flex-1',
                      tradeType === 'buy' && 'bg-bullish'
                    )}
                    onClick={() => setTradeType('buy')}
                  >
                    Buy
                  </Button>
                  <Button
                    className={cn(
                      'flex-1',
                      tradeType === 'sell' && 'bg-bearish'
                    )}
                    onClick={() => setTradeType('sell')}
                  >
                    Sell
                  </Button>
                </div>

                <Select value={tradeSymbol} onValueChange={setTradeSymbol}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(mockStocks).map((symbol) => (
                      <SelectItem key={symbol} value={symbol}>
                        {symbol} – ₹{mockStocks[symbol].price.toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex gap-2 items-center">
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() =>
                      setTradeQuantity(
                        String(Math.max(1, +tradeQuantity - 1))
                      )
                    }
                  >
                    <Minus />
                  </Button>
                  <Input
                    type="number"
                    value={tradeQuantity}
                    onChange={(e) => setTradeQuantity(e.target.value)}
                    className="text-center"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() =>
                      setTradeQuantity(String(+tradeQuantity + 1))
                    }
                  >
                    <Plus />
                  </Button>
                </div>

                <Button
                  className={cn(
                    'w-full',
                    tradeType === 'buy'
                      ? 'bg-bullish'
                      : 'bg-bearish'
                  )}
                  disabled={placingTrade}
                  onClick={executeTrade}
                >
                  {placingTrade ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" className="opacity-25" />
                        <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" className="opacity-75" />
                      </svg>
                      Processing...
                    </span>
                  ) : (
                    'Confirm Trade'
                  )}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="portfolio">
          <TabsList className="grid grid-cols-3">
            <TabsTrigger value="portfolio">
              <PieChart className="w-4 h-4 mr-2" />
              Portfolio
            </TabsTrigger>
            <TabsTrigger value="history">
              <History className="w-4 h-4 mr-2" />
              History
            </TabsTrigger>
            <TabsTrigger value="pnl">
              <BarChart2 className="w-4 h-4 mr-2" />
              P&L
            </TabsTrigger>
          </TabsList>

          {/* Portfolio */}
          <TabsContent value="portfolio" className="space-y-4">
            {positions.map((p) => (
              <div
                key={p.symbol}
                className="p-3 rounded-lg bg-muted/30 flex justify-between cursor-pointer"
                onClick={() => onSelectStock(p.symbol)}
              >
                <div>
                  <p className="font-medium">{p.symbol}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.quantity} @ ₹{p.avgPrice.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p>
                    ₹
                    {(p.quantity * p.currentPrice).toLocaleString(
                      'en-IN'
                    )}
                  </p>
                  <p
                    className={cn(
                      p.pnl >= 0 ? 'text-bullish' : 'text-bearish'
                    )}
                  >
                    {p.pnl >= 0 ? '+' : ''}
                    ₹{p.pnl.toFixed(0)}
                  </p>
                </div>
              </div>
            ))}
          </TabsContent>

          {/* History */}
          <TabsContent value="history">
            {trades.map((t) => (
              <div
                key={t.id}
                className="p-3 rounded-lg bg-muted/30 flex justify-between"
              >
                <span>{t.symbol}</span>
                <span>₹{t.total}</span>
              </div>
            ))}
          </TabsContent>

          {/* PnL */}
          <TabsContent value="pnl">
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pnlHistory}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="pnl">
                    {pnlHistory.map((e, i) => (
                      <Cell
                        key={i}
                        fill={
                          e.pnl >= 0
                            ? 'hsl(var(--bullish))'
                            : 'hsl(var(--bearish))'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};

export default DemoTradingPanel;
