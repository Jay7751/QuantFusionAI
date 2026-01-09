/**
 * NewsList Component
 * Displays list of financial news articles with filtering and sorting
 */

import { useState, useMemo } from 'react';
import { Search, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { NewsCard } from './NewsCard';
import type { FinancialNewsArticle } from '@/services/newsService';

interface NewsListProps {
  articles: FinancialNewsArticle[];
  symbol?: string;
  isLoading?: boolean;
  maxItems?: number;
}

export function NewsList({
  articles,
  symbol,
  isLoading = false,
  maxItems = 10,
}: NewsListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date' | 'relevance'>('date');

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set(articles.map((a) => a.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [articles]);

  // Filter and sort articles
  const filteredArticles = useMemo(() => {
    let filtered = articles;

    // Filter by symbol if provided
    if (symbol) {
      filtered = filtered.filter(
        (a) => a.symbol === symbol || !a.symbol
      );
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.title.toLowerCase().includes(query) ||
          a.description.toLowerCase().includes(query) ||
          a.source.toLowerCase().includes(query)
      );
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter((a) => a.category === selectedCategory);
    }

    // Sort
    if (sortBy === 'relevance') {
      filtered.sort(
        (a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0)
      );
    } else {
      filtered.sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() -
          new Date(a.publishedAt).getTime()
      );
    }

    // Limit items
    return filtered.slice(0, maxItems);
  }, [articles, symbol, searchQuery, selectedCategory, sortBy, maxItems]);

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and filters */}
      <div className="space-y-3">
        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="text"
            placeholder="Search news..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filter controls */}
        <div className="flex gap-2 flex-wrap">
          {/* Category filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Sort by */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'relevance')}
            className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="date">Latest First</option>
            <option value="relevance">Most Relevant</option>
          </select>

          {/* Result count */}
          <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
            {filteredArticles.length} {filteredArticles.length === 1 ? 'article' : 'articles'}
          </span>
        </div>
      </div>

      {/* News list */}
      <div className="space-y-3">
        {filteredArticles.length > 0 ? (
          filteredArticles.map((article, index) => (
            <NewsCard key={article.id} article={article} index={index} />
          ))
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-slate-600 dark:bg-slate-900">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {searchQuery || selectedCategory !== 'all'
                ? 'No articles match your filters.'
                : 'No news available.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
