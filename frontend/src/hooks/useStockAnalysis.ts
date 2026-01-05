import {
    riskAPI,
    sentimentAPI,
    signalAPI,
    stockAPI,
} from '@/services/api';
import { useQuery } from '@tanstack/react-query';

/* ---------------- Hooks ---------------- */

export const useStockDetails = (symbol: string) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['stock', 'details', symbol],
    queryFn: () => stockAPI.getDetails(symbol).then((res) => res.data),
    enabled: !!symbol,
    refetchInterval: 5000,
    staleTime: 0,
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
    refetchInterval: 5000,
    staleTime: 0,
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
    refetchInterval: 5000,
    staleTime: 0,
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
    refetchInterval: 5000,
    staleTime: 0,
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
    refetchInterval: 5000,
    staleTime: 0,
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
    refetchInterval: 60000, // History doesn't change as often
    staleTime: 0,
  });

  return {
    data: data || [],
    loading: isLoading,
    error: error ? (error as any).message || 'An error occurred' : null,
  };
};
