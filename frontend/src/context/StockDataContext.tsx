import React, { createContext, useContext, ReactNode } from 'react';
import { useConsolidatedStockData, ConsolidatedStockData } from '@/hooks/useStockAnalysis';

interface StockDataContextType {
  data: ConsolidatedStockData;
  loading: boolean;
  error: string | null;
  symbol: string;
  refetch: () => Promise<void>;
}

const StockDataContext = createContext<StockDataContextType | undefined>(undefined);

interface StockDataProviderProps {
  children: ReactNode;
  symbol: string;
  period?: string;
}

/**
 * StockDataProvider: Provides unified stock data to all child components
 * Ensures all components use the same cached data for consistency
 */
export const StockDataProvider: React.FC<StockDataProviderProps> = ({
  children,
  symbol,
  period = '3mo',
}) => {
  const { data, loading, error, refetch } = useConsolidatedStockData(symbol, period);

  return (
    <StockDataContext.Provider
      value={{
        data,
        loading,
        error,
        symbol,
        refetch,
      }}
    >
      {children}
    </StockDataContext.Provider>
  );
};

/**
 * Hook to access consolidated stock data from any component
 * Ensures data consistency across all pages/components
 */
export const useStockData = (): StockDataContextType => {
  const context = useContext(StockDataContext);
  if (!context) {
    throw new Error(
      'useStockData must be used within a StockDataProvider. Ensure the component is wrapped with <StockDataProvider>.'
    );
  }
  return context;
};

/**
 * Convenience hooks for individual data types
 * Use these when you only need specific data from the consolidated store
 */
export const useStockDataDetails = () => {
  const { data, loading, error } = useStockData();
  return { data: data.details, loading, error };
};

export const useStockDataIndicators = () => {
  const { data, loading, error } = useStockData();
  return { data: data.indicators, loading, error };
};

export const useStockDataSignal = () => {
  const { data, loading, error } = useStockData();
  return { data: data.signal, loading, error };
};

export const useStockDataSentiment = () => {
  const { data, loading, error } = useStockData();
  return { data: data.sentiment, loading, error };
};

export const useStockDataRisk = () => {
  const { data, loading, error } = useStockData();
  return { data: data.risk, loading, error };
};

export const useStockDataHistory = () => {
  const { data, loading, error } = useStockData();
  return { data: data.history, loading, error };
};
