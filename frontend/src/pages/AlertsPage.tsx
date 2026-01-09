import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, TrendingUp, TrendingDown, Clock, Search } from 'lucide-react';
import { watchlistAPI, sentimentAPI } from '@/services/api';
import { Input } from '@/components/ui/input';
import { NewsList } from '@/components/news/NewsList';
import { fetchFinancialNews, type FinancialNewsArticle } from '@/services/newsService';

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
  const [allNews, setAllNews] = useState<FinancialNewsArticle[]>([]);
  const [selectedNews, setSelectedNews] = useState<FinancialNewsArticle[]>([]);
  const [selectedNewsLoading, setSelectedNewsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSymbolClick = useCallback(async (symbol: string, name?: string) => {
    setSelectedSymbol(symbol);
    setSelectedNewsLoading(true);
    try {
      console.log('Fetching news for symbol:', symbol);
      
      // Primary: Try backend sentiment API (works with NSE/BSE symbols)
      try {
        const sentimentRes = await sentimentAPI.getSentiment(symbol);
        console.log('Sentiment API response:', sentimentRes?.data);
        if (sentimentRes?.data?.recentNews && sentimentRes.data.recentNews.length > 0) {
          const backendNews = sentimentRes.data.recentNews.map((article: any, idx: number) => ({
            id: `${symbol}-${idx}`,
            title: article.title || article.headline || '',
            description: article.summary || article.text || '',
            content: article.summary || article.text || '',
            url: article.url || article.link || '',
            source: article.source || article.publisher || 'Market Update',
            publishedAt: article.publishedAt || article.published_at || new Date().toISOString(),
            sentiment: article.sentiment,
            sentimentScore: article.sentimentScore || article.sentiment_score || 0,
            relevanceScore: article.relevanceScore || article.relevance_score || 75,
            symbol: symbol,
            category: 'market' as const,
          }));
          console.log('✓ Backend sentiment API news:', backendNews.length, 'articles');
          setSelectedNews(backendNews);
          return;
        }
      } catch (sentimentErr) {
        console.warn('Sentiment API error:', sentimentErr);
      }
      
      // Fallback: Try live APIs (AlphaVantage, NewsAPI, MarketAux)
      console.log('Trying live APIs...');
      const news = await fetchFinancialNews(symbol);
      console.log('Live API news fetched:', news?.length || 0, 'articles');
      setSelectedNews(news || []);
      
    } catch (e) {
      console.error('Error fetching news for symbol:', e);
      setSelectedNews([]);
    } finally {
      setSelectedNewsLoading(false);
    }
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch watchlist
      const watchlistRes = await watchlistAPI.getWatchlist();
      const items = watchlistRes?.data || [];
      setWatchlist(items);

      // Set first symbol as selected and fetch its news
      if (items.length > 0) {
        const first = items[0];
        handleSymbolClick(first.symbol, first.name);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load news');
    } finally {
      setLoading(false);
    }
  }, [handleSymbolClick]);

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

  // Filter news for selected symbol
  // Use per-symbol fetched news when a symbol is selected, otherwise use global
  const filteredNews = selectedSymbol ? selectedNews : allNews;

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
                      onClick={() => handleSymbolClick(item.symbol, item.name)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${
                        selectedSymbol === item.symbol
                          ? 'border-blue-500 bg-blue-500/10'
                          : 'border-transparent bg-muted hover:bg-muted/80'
                      }`}
                    >
                      <p className="font-semibold">{item.symbol}</p>
                      <p className="text-sm text-muted-foreground">{item.name || 'Stock'}</p>
                      {item.currentPrice && (
                        <p className="mt-1 text-xs font-medium">${item.currentPrice.toFixed(2)}</p>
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
                      Financial News & Market Updates
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                {selectedNewsLoading && (
                  <div className="text-sm text-muted-foreground text-center py-8">
                    Fetching latest news for {selectedSymbol}...
                  </div>
                )}
                <NewsList
                  articles={filteredNews}
                  symbol={selectedSymbol}
                  isLoading={selectedNewsLoading}
                  maxItems={15}
                />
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
