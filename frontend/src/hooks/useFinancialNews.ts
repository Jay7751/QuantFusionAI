/**
 * useFinancialNews Hook
 * Manages fetching and caching of financial news
 */

import { useQuery } from '@tanstack/react-query';
import { fetchFinancialNews, getFinancialNews, type FinancialNewsArticle } from '@/services/newsService';

interface UseFinancialNewsOptions {
  symbol?: string;
  enabled?: boolean;
  staleTime?: number;
  refetchInterval?: number;
}

/**
 * Hook to fetch financial news
 * Uses React Query for caching and automatic refetching
 */
export function useFinancialNews({
  symbol,
  enabled = true,
  staleTime = 5 * 60 * 1000, // 5 minutes
  refetchInterval = 15 * 60 * 1000, // 15 minutes
}: UseFinancialNewsOptions = {}) {
  return useQuery<FinancialNewsArticle[]>({
    queryKey: ['financial-news', symbol],
    queryFn: () => {
      // Use live fetch (AlphaVantage/NewsAPI/MarketAux) with mock fallback
      return fetchFinancialNews(symbol);
    },
    enabled,
    staleTime,
    refetchInterval,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}

/**
 * Hook to fetch news by category
 */
export function useFinancialNewsByCategory(category: string) {
  return useQuery<FinancialNewsArticle[]>({
    queryKey: ['financial-news-category', category],
    queryFn: async () => {
      const allNews = await fetchFinancialNews();
      return (allNews || []).filter((news) => news.category === category);
    },
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}

/**
 * Hook to search news
 */
export function useSearchNews(searchQuery: string) {
  return useQuery<FinancialNewsArticle[]>({
    queryKey: ['search-news', searchQuery],
    queryFn: async () => {
      const allNews = await fetchFinancialNews();
      if (!searchQuery) return allNews;

      const query = searchQuery.toLowerCase();
      return (allNews || []).filter(
        (news) =>
          (news.title || '').toLowerCase().includes(query) ||
          (news.description || '').toLowerCase().includes(query) ||
          (news.source || '').toLowerCase().includes(query)
      );
    },
    enabled: searchQuery.length > 0,
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
}
