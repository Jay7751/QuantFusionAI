import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ExternalLink, TrendingUp, TrendingDown, Clock, Search } from 'lucide-react';
import { watchlistAPI, sentimentAPI } from '@/services/api';
import { Input } from '@/components/ui/input';

interface NewsArticle {
  title: string;
  description?: string;
  url?: string;
  published_at?: string;
  source?: string;
  sentiment?: string;
  relevance_score?: number;
}

interface WatchlistItem {
  symbol: string;
  name?: string;
  currentPrice?: number;
}

interface NewsData {
  symbol: string;
  news: NewsArticle[];
}

const AlertsPage = () => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [newsData, setNewsData] = useState<Map<string, NewsArticle[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch watchlist
      const watchlistRes = await watchlistAPI.getWatchlist();
      const items = watchlistRes?.data || [];
      setWatchlist(items);

      // Fetch news for each stock in watchlist
      const newsMap = new Map<string, NewsArticle[]>();

      if (items.length > 0) {
        const newsPromises = items.map((item: WatchlistItem) =>
          sentimentAPI
            .getNews(item.symbol)
            .then((res) => {
              const articles = res?.data?.articles || res?.data?.news || [];
              newsMap.set(item.symbol, articles);
            })
            .catch(() => {
              newsMap.set(item.symbol, []);
            })
        );

        await Promise.all(newsPromises);
      }

      setNewsData(newsMap);

      // Set first symbol as selected
      if (items.length > 0) {
        setSelectedSymbol(items[0].symbol);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load news');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading latest news...</p>
      </div>
    );
  }

  const filteredWatchlist = watchlist.filter((item) =>
    item.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedNews = selectedSymbol ? newsData.get(selectedSymbol) || [] : [];

  const getSentimentColor = (sentiment?: string) => {
    if (!sentiment) return 'bg-gray-500/10 text-gray-700';
    const lower = sentiment.toLowerCase();
    if (lower.includes('positive') || lower.includes('bullish'))
      return 'bg-green-500/10 text-green-700';
    if (lower.includes('negative') || lower.includes('bearish'))
      return 'bg-red-500/10 text-red-700';
    return 'bg-yellow-500/10 text-yellow-700';
  };

  const getSentimentIcon = (sentiment?: string) => {
    if (!sentiment) return null;
    const lower = sentiment.toLowerCase();
    if (lower.includes('positive') || lower.includes('bullish'))
      return <TrendingUp className="h-4 w-4" />;
    if (lower.includes('negative') || lower.includes('bearish'))
      return <TrendingDown className="h-4 w-4" />;
    return null;
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-4xl font-bold">Latest News & Alerts</h1>
        <p className="mt-2 text-muted-foreground">Stay updated with the latest news from your watchlist</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-sm text-red-700">⚠️ {error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Watchlist Sidebar */}
        <div className="space-y-4 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Watchlist</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search stocks..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {filteredWatchlist.length > 0 ? (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {filteredWatchlist.map((item) => (
                    <button
                      key={item.symbol}
                      onClick={() => setSelectedSymbol(item.symbol)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${
                        selectedSymbol === item.symbol
                          ? 'border-blue-500 bg-blue-500/10'
                          : 'border-transparent bg-muted hover:bg-muted/80'
                      }`}
                    >
                      <p className="font-semibold">{item.symbol}</p>
                      <p className="text-sm text-muted-foreground">{item.name || 'Stock'}</p>
                      {newsData.get(item.symbol) && newsData.get(item.symbol)!.length > 0 && (
                        <Badge variant="secondary" className="mt-2">
                          {newsData.get(item.symbol)!.length} news
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-muted-foreground">No stocks in watchlist</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* News Feed */}
        <div className="lg:col-span-3">
          {selectedSymbol ? (
            <Card>
              <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{selectedSymbol}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selectedNews.length} articles found
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {selectedNews.length > 0 ? (
                  <div className="space-y-0 divide-y">
                    {selectedNews.map((article, idx) => (
                      <div key={idx} className="p-6 hover:bg-muted/50 transition-colors">
                        <div className="space-y-3">
                          {/* Article Title */}
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <h3 className="font-semibold leading-tight text-foreground">
                                {article.title}
                              </h3>
                              {article.description && (
                                <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                                  {article.description}
                                </p>
                              )}
                            </div>
                            {article.url && (
                              <a
                                href={article.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 text-blue-500 hover:text-blue-600"
                              >
                                <ExternalLink className="h-5 w-5" />
                              </a>
                            )}
                          </div>

                          {/* Article Metadata */}
                          <div className="flex flex-wrap items-center gap-3">
                            {article.source && (
                              <Badge variant="outline" className="text-xs">
                                {article.source}
                              </Badge>
                            )}

                            {article.sentiment && (
                              <Badge
                                className={`text-xs ${getSentimentColor(article.sentiment)} flex items-center gap-1`}
                              >
                                {getSentimentIcon(article.sentiment)}
                                {article.sentiment}
                              </Badge>
                            )}

                            {article.relevance_score && (
                              <Badge variant="secondary" className="text-xs">
                                Relevance: {(article.relevance_score * 100).toFixed(0)}%
                              </Badge>
                            )}

                            {article.published_at && (
                              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                {new Date(article.published_at).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-64 items-center justify-center">
                    <p className="text-muted-foreground">No news available for {selectedSymbol}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="flex h-64 items-center justify-center">
              <p className="text-muted-foreground">Select a stock to view latest news</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default AlertsPage;
