/**
 * Financial News Service (live-only)
 * Fetches financial news from multiple providers and normalizes results.
 * Primary sources: AlphaVantage (NEWS_SENTIMENT) for symbol-specific, NewsAPI for general queries,
 * MarketAux as additional fallback.
 *
 * Exports:
 * - fetchFinancialNews(symbol?) -> Promise<FinancialNewsArticle[]>
 * - getFinancialNews(symbol?) -> Promise<FinancialNewsArticle[]> (alias)
 */

export interface FinancialNewsArticle {
  id: string;
  title: string;
  description: string;
  content?: string;
  url: string;
  imageUrl?: string;
  source: string;
  publishedAt: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
  sentimentScore?: number;
  relevanceScore?: number;
  symbol?: string;
  category?: 'market' | 'earnings' | 'regulatory' | 'technology' | 'general';
}

// Read Vite env variables (prefix VITE_)
const NEWSAPI_KEY = (import.meta as any).env?.VITE_NEWSAPI_KEY || '';
const MARKETAUX_KEY = (import.meta as any).env?.VITE_MARKETAUX_KEY || '';
const ALPHAVANTAGE_KEY = (import.meta as any).env?.VITE_ALPHAVANTAGE_KEY || '';

async function fetchAlphaVantageNews(symbol?: string) {
  if (!ALPHAVANTAGE_KEY) return null;
  try {
    const tickers = symbol ? symbol.split(',').join(',') : '';
    const url = `https://www.alphavantage.co/query?function=NEWS_SENTIMENT&tickers=${encodeURIComponent(
      tickers
    )}&limit=50&sort=LATEST&apikey=${ALPHAVANTAGE_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('AlphaVantage fetch failed');
    const data = await res.json();
    const feed = data?.feed || data?.items || [];
    if (!Array.isArray(feed) || feed.length === 0) return null;
    const articles: FinancialNewsArticle[] = feed.map((f: any, i: number) => ({
      id: f.guid || `av-${i}`,
      title: f.title || f.headline || f.summary || '',
      description: f.summary || f['description'] || '',
      content: f.summary || f.content || '',
      url: f.url || f.link || '',
      imageUrl: f.banner_image || f.image || undefined,
      source: f.source || f.provider_name || 'AlphaVantage',
      publishedAt: f.time_published || f.published_at || new Date().toISOString(),
      sentiment: undefined,
      sentimentScore: f.overall_sentiment_score || undefined,
      relevanceScore: f.relevance_score || undefined,
      symbol: symbol,
      category: 'market',
    }));
    return articles;
  } catch (e) {
    return null;
  }
}

async function fetchNewsAPI(query?: string) {
  if (!NEWSAPI_KEY) return null;
  try {
    const q = query || 'India stock market OR Sensex OR Nifty OR market';
    const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(
      q
    )}&language=en&sortBy=publishedAt&pageSize=50&apiKey=${NEWSAPI_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('NewsAPI fetch failed');
    const data = await res.json();
    const articles = (data.articles || []).map((a: any, i: number) => ({
      id: a.url || `na-${i}`,
      title: a.title || '',
      description: a.description || '',
      content: a.content || '',
      url: a.url || '',
      imageUrl: a.urlToImage || undefined,
      source: a.source?.name || 'NewsAPI',
      publishedAt: a.publishedAt || new Date().toISOString(),
      sentiment: undefined,
      relevanceScore: undefined,
      symbol: undefined,
      category: 'market',
    }));
    return articles;
  } catch (e) {
    return null;
  }
}

async function fetchMarketAux(query?: string) {
  if (!MARKETAUX_KEY) return null;
  try {
    const q = query ? `&search=${encodeURIComponent(query)}` : '';
    const url = `https://api.marketaux.com/v1/news/all?language=en${q}&api_token=${MARKETAUX_KEY}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('MarketAux fetch failed');
    const data = await res.json();
    const items = data?.data || data?.news || [];
    if (!Array.isArray(items)) return null;
    const articles: FinancialNewsArticle[] = items.map((it: any, i: number) => ({
      id: it.uuid || it.id || `ma-${i}`,
      title: it.title || it.headline || '',
      description: it.description || it.summary || '',
      content: it.content || it.description || '',
      url: it.url || it.link || '',
      imageUrl: it.image_url || undefined,
      source: it.source || it.source_name || 'MarketAux',
      publishedAt: it.published_at || it.publishedAt || new Date().toISOString(),
      sentiment: undefined,
      relevanceScore: it.relevance_score || undefined,
      symbol: it.symbol || undefined,
      category: 'market',
    }));
    return articles;
  } catch (e) {
    return null;
  }
}

/**
 * Fetch financial news from available live APIs with fallbacks.
 * Returns empty array if no live source returns results.
 */
export async function fetchFinancialNews(symbol?: string): Promise<FinancialNewsArticle[]> {
  // Try AlphaVantage first when symbol provided
  if (symbol) {
    const av = await fetchAlphaVantageNews(symbol);
    if (av && av.length > 0) return av;
  }

  // Try NewsAPI general search
  const na = await fetchNewsAPI(symbol || undefined);
  if (na && na.length > 0) return na;

  // Try MarketAux
  const ma = await fetchMarketAux(symbol || undefined);
  if (ma && ma.length > 0) return ma;

  // If no live results, return empty array (no mock fallback)
  return [];
}

/**
 * Alias for backwards compatibility: returns live news
 */
export async function getFinancialNews(symbol?: string): Promise<FinancialNewsArticle[]> {
  return fetchFinancialNews(symbol);
}

/**
 * Format published date to readable format
 */
export function formatNewsDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (hours < 1) {
    return 'Just now';
  } else if (hours < 24) {
    return `${hours}h ago`;
  } else if (days < 7) {
    return `${days}d ago`;
  } else {
    return date.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  }
}

/**
 * Get sentiment badge color
 */
export function getSentimentColor(sentiment?: string): {
  bg: string;
  text: string;
  border: string;
} {
  switch (sentiment) {
    case 'positive':
      return {
        bg: 'bg-bullish/10',
        text: 'text-bullish',
        border: 'border-bullish/30',
      };
    case 'negative':
      return {
        bg: 'bg-bearish/10',
        text: 'text-bearish',
        border: 'border-bearish/30',
      };
    default:
      return {
        bg: 'bg-warning/10',
        text: 'text-warning',
        border: 'border-warning/30',
      };
  }
}

/**
 * Get category badge color
 */
export function getCategoryColor(category?: string): {
  bg: string;
  text: string;
  border: string;
} {
  const colors: Record<
    string,
    { bg: string; text: string; border: string }
  > = {
    earnings: {
      bg: 'bg-blue-500/10',
      text: 'text-blue-600',
      border: 'border-blue-500/30',
    },
    market: {
      bg: 'bg-purple-500/10',
      text: 'text-purple-600',
      border: 'border-purple-500/30',
    },
    regulatory: {
      bg: 'bg-orange-500/10',
      text: 'text-orange-600',
      border: 'border-orange-500/30',
    },
    technology: {
      bg: 'bg-green-500/10',
      text: 'text-green-600',
      border: 'border-green-500/30',
    },
    general: {
      bg: 'bg-gray-500/10',
      text: 'text-gray-600',
      border: 'border-gray-500/30',
    },
  };
  return colors[category || 'general'] || colors['general'];
}
