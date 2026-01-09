# Financial News System Documentation

## Overview

The QuantFusion AI financial news system provides comprehensive market news and alerts integrated throughout the platform. It includes multiple components for displaying financial news with sentiment analysis, categorization, and smart filtering.

## Components

### 1. NewsCard
**Location:** `/src/components/news/NewsCard.tsx`

Displays a single news article in a card format with:
- Article title (clickable to view details)
- Source and publication date
- Sentiment indicator (positive/negative/neutral)
- Category badge (earnings, market, regulatory, technology)
- Symbol badge (for stock-specific news)
- Relevance score
- Smooth animations on hover

**Usage:**
```tsx
import { NewsCard } from '@/components/news';

<NewsCard 
  article={financialNewsArticle}
  index={0}
/>
```

### 2. NewsList
**Location:** `/src/components/news/NewsList.tsx`

Displays multiple news articles with filtering and sorting capabilities:
- Search by keywords, title, source
- Filter by category (all categories, earnings, market, regulatory, technology)
- Sort by date (latest first) or relevance
- Configurable item limit
- Loading skeleton while fetching
- Empty state when no articles match filters

**Features:**
- Search functionality with real-time filtering
- Category-based filtering
- Sort options (date/relevance)
- Result count display
- Animated list rendering

**Usage:**
```tsx
import { NewsList } from '@/components/news';

<NewsList 
  articles={newsArticles}
  symbol="RELIANCE.NS"
  isLoading={loading}
  maxItems={10}
/>
```

### 3. NewsDetailModal
**Location:** `/src/components/news/NewsDetailModal.tsx`

Modal dialog showing detailed information about a news article:
- Full article title
- All metadata (source, date, category, symbol, sentiment)
- Summary and full content
- External link to original article
- Sentiment and relevance indicators
- Professional layout with proper typography

**Usage:**
```tsx
import { NewsDetailModal } from '@/components/news';

const [selectedArticle, setSelectedArticle] = useState(null);
const [showDetail, setShowDetail] = useState(false);

<NewsDetailModal 
  article={selectedArticle}
  open={showDetail}
  onOpenChange={setShowDetail}
/>
```

### 4. NewsWidget
**Location:** `/src/components/news/NewsWidget.tsx`

Compact news widget for embedding in dashboards:
- Shows limited number of latest articles (default: 3)
- "View All" button to navigate to full news page
- Loading skeleton support
- Responsive design

**Usage:**
```tsx
import { NewsWidget } from '@/components/news';

<NewsWidget 
  symbol="RELIANCE.NS"
  maxItems={3}
  showViewAll={true}
/>
```

## Services

### News Service
**Location:** `/src/services/newsService.ts`

Core service for managing financial news data with:

**Interfaces:**
```tsx
interface FinancialNewsArticle {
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
```

**Functions:**
- `getFinancialNews(symbol?)` - Get news articles, optionally filtered by symbol
- `getNewsByCategory(category)` - Get news filtered by category
- `formatNewsDate(dateString)` - Format publication date (e.g., "2h ago", "3d ago")
- `getSentimentColor(sentiment)` - Get color styling for sentiment badges
- `getCategoryColor(category)` - Get color styling for category badges

**Mock Data:**
Currently includes 7 mock financial news articles covering:
- Reliance Industries Q3 earnings
- Market performance updates
- RBI interest rate decisions
- EV industry developments
- IT sector performance
- Banking sector trends
- Market corrections

## Hooks

### useFinancialNews
**Location:** `/src/hooks/useFinancialNews.ts`

React Query hook for fetching and caching news:

```tsx
import { useFinancialNews } from '@/hooks/useFinancialNews';

const { data: articles, isLoading, error } = useFinancialNews({
  symbol: 'RELIANCE.NS',
  enabled: true,
  staleTime: 5 * 60 * 1000,      // 5 minutes
  refetchInterval: 15 * 60 * 1000  // 15 minutes
});
```

**Additional Hooks:**
- `useFinancialNewsByCategory(category)` - Fetch news for specific category
- `useSearchNews(searchQuery)` - Search news with query string

## Pages

### Alerts Page
**Location:** `/src/pages/AlertsPage.tsx`

Main page for viewing financial news and alerts:
- Watchlist sidebar with stock selection
- News feed with NewsList component
- Search functionality across watchlist
- Symbol-specific news filtering
- Responsive layout (sidebar + main content)

**Features:**
- View latest news for each stock in watchlist
- Search stocks in watchlist
- Filter news by category and relevance
- Click articles to view full details
- External links to original sources

## Data Models

### Sentiment Categories
- **Positive:** Bullish news (green indicator with up arrow)
- **Negative:** Bearish news (red indicator with down arrow)
- **Neutral:** Mixed or informational news (yellow indicator)

### Article Categories
- **Earnings:** Quarterly results and earnings announcements
- **Market:** General market movements and indices
- **Regulatory:** Regulatory changes and policy updates
- **Technology:** Tech innovations and developments
- **General:** Other financial news

## Integration Points

### 1. With Watchlist
AlertsPage integrates with watchlist API to:
- Load user's watchlist stocks
- Show news relevant to watched symbols
- Update news count badges for each stock

### 2. With Sentiment Analysis
Uses sentiment API integration for:
- Fetching news from backend sentiment service
- Classifying articles as positive/negative/neutral
- Calculating sentiment scores

### 3. With Dashboard
Can embed NewsWidget on main dashboard to show:
- Latest market news
- Quick access to detailed articles
- Market sentiment overview

## Styling

### Color Scheme
**Sentiment:**
- Positive: Green (#22c55e) - bg-bullish/10, text-bullish
- Negative: Red (#ef4444) - bg-bearish/10, text-bearish
- Neutral: Yellow/Orange - bg-warning/10, text-warning

**Categories:**
- Earnings: Blue (#3b82f6)
- Market: Purple (#a855f7)
- Regulatory: Orange (#f97316)
- Technology: Green (#22c55e)
- General: Gray (#6b7280)

### Responsive Design
- Mobile: Single column layout
- Tablet: Adjustable grid
- Desktop: Sidebar + main content layout
- All components work on small screens

## Performance Optimization

### Caching Strategy
- React Query with 5-minute stale time
- 15-minute auto-refetch interval
- No refetch on window focus
- No refetch on mount (respects cache)

### Lazy Loading
- NewsCard images lazy loaded when available
- Modal opens on demand
- List items animated in sequence

### Pagination
NewsList supports `maxItems` prop for limiting displayed articles to avoid performance issues with large datasets.

## Future Enhancements

### Potential Features
1. Real news API integration (NewsAPI, Financial APIs)
2. User-specific alert rules and notifications
3. Custom sentiment analysis per user
4. News analytics and trends
5. Email/SMS alert configuration
6. News archival and historical search
7. Multi-language support
8. AI-powered news summarization
9. Related articles suggestions
10. News impact analysis on stock prices

### API Integration Readiness
The service layer is designed to easily replace mock data with real API calls:
```tsx
// Current (mock)
export function getFinancialNews(symbol?: string) {
  return mockFinancialNews;
}

// Future (real API)
export async function getFinancialNews(symbol?: string) {
  const response = await fetch('/api/news', { params: { symbol } });
  return response.json();
}
```

## Testing

### Component Testing
```tsx
import { render, screen } from '@testing-library/react';
import { NewsCard } from '@/components/news';

test('renders news card with title', () => {
  render(<NewsCard article={mockArticle} />);
  expect(screen.getByText(mockArticle.title)).toBeInTheDocument();
});
```

### Hook Testing
```tsx
import { renderHook } from '@testing-library/react';
import { useFinancialNews } from '@/hooks/useFinancialNews';

test('fetches news on mount', () => {
  const { result } = renderHook(() => useFinancialNews());
  expect(result.current.isLoading).toBe(true);
});
```

## Troubleshooting

### News not showing
1. Check if `getFinancialNews()` is returning data
2. Verify symbol filter matches article symbols
3. Check React Query cache in DevTools

### Modal not opening
1. Ensure `open` and `onOpenChange` props are properly connected
2. Check if `Dialog` component is properly imported from UI library

### Performance issues
1. Reduce `maxItems` in NewsList
2. Implement pagination for large datasets
3. Check React Query DevTools for cache size

## Code Examples

### Basic Usage
```tsx
import { NewsList, useFinancialNews } from '@/components/news';

function NewsPage() {
  const { data: articles, isLoading } = useFinancialNews({
    symbol: 'RELIANCE.NS'
  });

  return (
    <NewsList 
      articles={articles || []}
      isLoading={isLoading}
    />
  );
}
```

### With Filtering
```tsx
function FilteredNews({ selectedSymbol }) {
  const { data: allNews } = useFinancialNews();
  
  const filtered = allNews?.filter(a => 
    a.symbol === selectedSymbol || !a.symbol
  ) || [];

  return <NewsList articles={filtered} />;
}
```

### Dashboard Integration
```tsx
import { NewsWidget } from '@/components/news';

function Dashboard() {
  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Other widgets */}
      <NewsWidget symbol="RELIANCE.NS" maxItems={3} />
    </div>
  );
}
```

## Related Documentation
- [Sentiment Analysis](./sentiment-analysis.md)
- [API Integration](./api-integration.md)
- [Component Library](./components.md)
- [Watchlist Management](./watchlist.md)
