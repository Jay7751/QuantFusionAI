import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, Target, Award, DollarSign, Activity } from 'lucide-react';
import { tradingAPI } from '@/services/api';
import { Badge } from '@/components/ui/badge';

interface PortfolioData {
  cash: number;
  positions: Array<{
    symbol: string;
    quantity: number;
    avgPrice: number;
    currentPrice: number;
    pnl: number;
    pnlPercent: number;
  }>;
}

interface TradeData {
  id: string;
  symbol: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  total: number;
  timestamp: string;
  status: string;
}

interface DailyPnL {
  date: string;
  value: number;
  pnl: number;
  trades: number;
}

const StatsPage = () => {
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [trades, setTrades] = useState<TradeData[]>([]);
  const [pnlHistory, setPnlHistory] = useState<DailyPnL[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTab, setSelectedTab] = useState('overview');

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const [portfolioRes, tradesRes] = await Promise.all([
        tradingAPI.getPortfolio(),
        tradingAPI.getTrades(),
      ]);

      // Set default portfolio if needed
      const portfolioData = portfolioRes?.data || {
        cash: 1000000,
        positions: [],
      };
      setPortfolio(portfolioData);

      // Set default trades if needed
      const tradesData = tradesRes?.data || [];
      const sortedTrades = [...tradesData].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setTrades(sortedTrades);

      // Generate P&L history
      const pnlByDate: { [key: string]: DailyPnL } = {};
      sortedTrades.forEach((trade) => {
        const date = new Date(trade.timestamp).toLocaleDateString('en-IN');
        if (!pnlByDate[date]) {
          pnlByDate[date] = { date, value: 0, pnl: 0, trades: 0 };
        }
        pnlByDate[date].trades += 1;
      });

      const sorted = Object.values(pnlByDate)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        .slice(-30); // Last 30 days

      setPnlHistory(sorted);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to load statistics');
      // Set default values on error
      setPortfolio({
        cash: 1000000,
        positions: [],
      });
      setTrades([]);
      setPnlHistory([]);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading && !portfolio) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading account statistics...</p>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-muted-foreground">Unable to load portfolio data</p>
      </div>
    );
  }

  const totalValue =
    portfolio.cash + (portfolio.positions || []).reduce((sum, pos) => sum + pos.currentPrice * pos.quantity, 0);
  const totalPnL = (portfolio.positions || []).reduce((sum, pos) => sum + pos.pnl, 0);
  const totalPnLPercent = totalValue > 0 ? (totalPnL / (totalValue - totalPnL)) * 100 : 0;

  const openPositions = portfolio.positions.filter((p) => p.quantity > 0).length;
  const closedTrades = trades.filter((t) => t.status === 'closed').length;
  const winningTrades = trades.filter((t) => t.status === 'closed' && t.type === 'sell').length;
  const losingTrades = closedTrades - winningTrades;
  const winRate = closedTrades > 0 ? (winningTrades / closedTrades) * 100 : 0;

  const positionPnLData = portfolio.positions
    .filter((p) => p.quantity > 0)
    .map((p) => ({
      symbol: p.symbol,
      pnl: Math.round(p.pnl),
      profit: p.pnl > 0,
    }));

  const COLORS = ['#10b981', '#ef4444', '#f59e0b'];

  return (
    <div className="space-y-6 p-6">
      {error && (
        <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 p-4">
          <p className="text-sm text-yellow-700">⚠️ {error} - Showing default account data</p>
        </div>
      )}
      <div>
        <h1 className="text-4xl font-bold">Account Statistics</h1>
        <p className="mt-2 text-muted-foreground">Professional demo trading account performance overview</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Portfolio Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
            <p className="mt-2 text-xs text-muted-foreground">Cash: ₹{portfolio.cash.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total P&L</CardTitle>
            {totalPnL >= 0 ? <TrendingUp className="h-4 w-4 text-green-500" /> : <TrendingDown className="h-4 w-4 text-red-500" />}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {totalPnL >= 0 ? '+' : ''}₹{totalPnL.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
            <p className={`mt-2 text-xs ${totalPnL >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {totalPnL >= 0 ? '+' : ''}{totalPnLPercent.toFixed(2)}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{winRate.toFixed(1)}%</div>
            <p className="mt-2 text-xs text-muted-foreground">
              {winningTrades}W / {closedTrades}T
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Positions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{openPositions}</div>
            <p className="mt-2 text-xs text-muted-foreground">{trades.filter((t) => t.status === 'open').length} open trades</p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="positions">Positions</TabsTrigger>
          <TabsTrigger value="trades">Trades</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>P&L Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {positionPnLData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={positionPnLData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="symbol" />
                      <YAxis />
                      <Tooltip
                        formatter={(value) => `₹${value.toLocaleString('en-IN')}`}
                        labelFormatter={(label) => `${label}`}
                      />
                      <Bar dataKey="pnl" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-center text-muted-foreground">No open positions</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Trading Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">Total Trades</span>
                  <span className="text-2xl font-bold">{trades.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">Closed Trades</span>
                  <span className="text-2xl font-bold">{closedTrades}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">Winning Trades</span>
                  <span className="text-2xl font-bold text-green-500">{winningTrades}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg border p-3">
                  <span className="text-sm font-medium">Losing Trades</span>
                  <span className="text-2xl font-bold text-red-500">{losingTrades}</span>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Trading Activity (Last 30 Days)</CardTitle>
            </CardHeader>
            <CardContent>
              {pnlHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={pnlHistory}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) => `${value} trades`}
                      labelFormatter={(label) => `${label}`}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="trades" stroke="#3b82f6" strokeWidth={2} name="Trades" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-muted-foreground">No trading history</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Positions Tab */}
        <TabsContent value="positions">
          <Card>
            <CardHeader>
              <CardTitle>Open Positions</CardTitle>
            </CardHeader>
            <CardContent>
              {portfolio.positions.filter((p) => p.quantity > 0).length > 0 ? (
                <div className="space-y-3">
                  {portfolio.positions
                    .filter((p) => p.quantity > 0)
                    .map((position) => (
                      <div key={position.symbol} className="flex items-center justify-between rounded-lg border p-4">
                        <div className="flex-1">
                          <p className="font-semibold">{position.symbol}</p>
                          <p className="text-sm text-muted-foreground">
                            {position.quantity} @ ₹{position.currentPrice.toFixed(2)} (Avg: ₹{position.avgPrice.toFixed(2)})
                          </p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${position.pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {position.pnl >= 0 ? '+' : ''}₹{position.pnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </p>
                          <p className={`text-sm ${position.pnlPercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {position.pnlPercent >= 0 ? '+' : ''}{position.pnlPercent.toFixed(2)}%
                          </p>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground">No open positions</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trades Tab */}
        <TabsContent value="trades">
          <Card>
            <CardHeader>
              <CardTitle>Trade History</CardTitle>
            </CardHeader>
            <CardContent>
              {trades.length > 0 ? (
                <div className="space-y-2 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b">
                      <tr className="text-muted-foreground">
                        <th className="py-2 px-4 text-left">Date</th>
                        <th className="py-2 px-4 text-left">Symbol</th>
                        <th className="py-2 px-4 text-left">Type</th>
                        <th className="py-2 px-4 text-right">Qty</th>
                        <th className="py-2 px-4 text-right">Price</th>
                        <th className="py-2 px-4 text-right">Total</th>
                        <th className="py-2 px-4 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trades.map((trade) => (
                        <tr key={trade.id} className="border-b hover:bg-muted/50">
                          <td className="py-3 px-4">{trade.timestamp ? new Date(trade.timestamp).toLocaleDateString('en-IN') : 'N/A'}</td>
                          <td className="py-3 px-4 font-medium">{trade.symbol || 'N/A'}</td>
                          <td className="py-3 px-4">
                            <Badge variant={trade.type === 'buy' ? 'default' : 'secondary'}>
                              {(trade.type || 'unknown').toUpperCase()}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-right">{trade.quantity || 0}</td>
                          <td className="py-3 px-4 text-right">₹{(trade.price || 0).toFixed(2)}</td>
                          <td className="py-3 px-4 text-right">₹{(trade.total || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                          <td className="py-3 px-4">
                            <Badge variant={(trade.status || 'pending') === 'open' ? 'default' : 'outline'}>
                              {trade.status ? trade.status.charAt(0).toUpperCase() + trade.status.slice(1) : 'Pending'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-center text-muted-foreground">No trades yet</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analysis Tab */}
        <TabsContent value="analysis">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Return on Investment</p>
                  <p className="text-3xl font-bold">{totalPnLPercent.toFixed(2)}%</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Win Rate</p>
                  <p className="text-3xl font-bold">{winRate.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Trades</p>
                  <p className="text-3xl font-bold">{trades.length}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Average Trade Value</p>
                  <p className="text-3xl font-bold">
                    ₹{trades.length > 0 ? (trades.reduce((sum, t) => sum + t.total, 0) / trades.length).toLocaleString('en-IN', { maximumFractionDigits: 0 }) : 0}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account Health</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-medium">Portfolio Utilization</p>
                    <span className="text-sm font-semibold">
                      {((totalValue - portfolio.cash) / totalValue * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-blue-500"
                      style={{ width: `${Math.min(((totalValue - portfolio.cash) / totalValue * 100), 100)}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-medium">Cash Reserve</p>
                    <span className="text-sm font-semibold">{((portfolio.cash / totalValue) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-green-500"
                      style={{ width: `${(portfolio.cash / totalValue) * 100}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Status: <span className="font-semibold text-green-500">Healthy</span></p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default StatsPage;
