import {
    riskAPI,
    sentimentAPI,
    signalAPI,
    stockAPI,
} from '@/services/api';
import { useQuery } from '@tanstack/react-query';

/* Configuration: Shared cache settings for data consistency */
const STOCK_CACHE_CONFIG = {
  staleTime: 10000, // 10 seconds - data is fresh for 10s
  refetchInterval: 15000, // Refetch every 15 seconds for real-time updates
  refetchOnWindowFocus: false, // Don't refetch when window regains focus
  refetchOnMount: false, // Don't refetch on component mount if data exists
};

/* ---------------- Hooks ---------------- */

export const useStockDetails = (symbol: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stock', 'details', symbol],
    queryFn: () => stockAPI.getDetails(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  return {
    data: data || null,
    loading: isLoading,
    error: error ? (error as any).message || 'An error occurred' : null,
  };
};

export const useStockIndicators = (symbol: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stock', 'indicators', symbol],
    queryFn: () => stockAPI.getIndicators(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  return {
    data: data || null,
    loading: isLoading,
    error: error ? (error as any).message || 'An error occurred' : null,
  };
};

export const useStockSignal = (symbol: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stock', 'signal', symbol],
    queryFn: () => signalAPI.getSignal(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  return {
    data: data || null,
    loading: isLoading,
    error: error ? (error as any).message || 'An error occurred' : null,
  };
};

export const useStockSentiment = (symbol: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stock', 'sentiment', symbol],
    queryFn: () => sentimentAPI.getSentiment(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  return {
    data: data || null,
    loading: isLoading,
    error: error ? (error as any).message || 'An error occurred' : null,
  };
};

export const useStockRisk = (symbol: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stock', 'risk', symbol],
    queryFn: () => riskAPI.getRiskMetrics(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  return {
    data: data || null,
    loading: isLoading,
    error: error ? (error as any).message || 'An error occurred' : null,
  };
};

export const useStockHistory = (
  symbol: string,
  period: string = '1mo'
) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stock', 'history', symbol, period],
    queryFn: () => stockAPI.getHistory(symbol, period).then((res) => res.data),
    enabled: !!symbol,
    staleTime: 20000, // History is stable longer
    refetchInterval: 30000, // Refetch every 30 seconds for history
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  return {
    data: data || [],
    loading: isLoading,
    error: error ? (error as any).message || 'An error occurred' : null,
  };
};

/**
 * Consolidated Hook for All Stock Data
 * Fetches all data at once to ensure consistency across all pages/components
 * All child components use this hook to access the unified data source
 */
export interface ConsolidatedStockData {
  details: any | null;
  indicators: any | null;
  signal: any | null;
  sentiment: any | null;
  risk: any | null;
  history: any[] | null;
}

export const useConsolidatedStockData = (
  symbol: string,
  period: string = '3mo'
) => {
  const { data: details } = useStockDetails(symbol);
  const { data: indicators } = useStockIndicators(symbol);
  const { data: signal } = useStockSignal(symbol);
  const { data: sentiment } = useStockSentiment(symbol);
  const { data: risk } = useStockRisk(symbol);
  const { data: history } = useStockHistory(symbol, period);

  // All loading states
  const details_hook = useQuery({
    queryKey: ['stock', 'details', symbol],
    queryFn: () => stockAPI.getDetails(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  const indicators_hook = useQuery({
    queryKey: ['stock', 'indicators', symbol],
    queryFn: () => stockAPI.getIndicators(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  const signal_hook = useQuery({
    queryKey: ['stock', 'signal', symbol],
    queryFn: () => signalAPI.getSignal(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  const sentiment_hook = useQuery({
    queryKey: ['stock', 'sentiment', symbol],
    queryFn: () => sentimentAPI.getSentiment(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  const risk_hook = useQuery({
    queryKey: ['stock', 'risk', symbol],
    queryFn: () => riskAPI.getRiskMetrics(symbol).then((res) => res.data),
    enabled: !!symbol,
    ...STOCK_CACHE_CONFIG,
  });

  const history_hook = useQuery({
    queryKey: ['stock', 'history', symbol, period],
    queryFn: () => stockAPI.getHistory(symbol, period).then((res) => res.data),
    enabled: !!symbol,
    staleTime: 20000,
    refetchInterval: 30000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });

  const isLoading =
    details_hook.isLoading ||
    indicators_hook.isLoading ||
    signal_hook.isLoading ||
    sentiment_hook.isLoading ||
    risk_hook.isLoading ||
    history_hook.isLoading;

  const hasError =
    details_hook.error ||
    indicators_hook.error ||
    signal_hook.error ||
    sentiment_hook.error ||
    risk_hook.error ||
    history_hook.error;

  return {
    data: {
      details: details_hook.data || null,
      indicators: indicators_hook.data || null,
      signal: signal_hook.data || null,
      sentiment: sentiment_hook.data || null,
      risk: risk_hook.data || null,
      history: history_hook.data || [],
    } as ConsolidatedStockData,
    loading: isLoading,
    error: hasError ? 'Failed to load stock data' : null,
    refetch: async () => {
      await Promise.all([
        details_hook.refetch(),
        indicators_hook.refetch(),
        signal_hook.refetch(),
        sentiment_hook.refetch(),
        risk_hook.refetch(),
        history_hook.refetch(),
      ]);
    },
  };
};
