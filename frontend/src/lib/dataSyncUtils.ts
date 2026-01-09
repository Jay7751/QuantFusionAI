/**
 * Data Synchronization & Consistency Utilities
 * Ensures all calculations and computations are consistent across all pages/components
 */

/**
 * Compute metrics based on indicators - used consistently across all components
 * Any calculation based on indicators should use these functions
 */
export interface IndicatorMetrics {
  priceVsSma20: 'above' | 'below';
  priceVsSma50: 'above' | 'below';
  priceVsSma200: 'above' | 'below';
  rsiZone: 'oversold' | 'bearish' | 'neutral' | 'bullish' | 'overbought';
  trendStrength: number; // 0-3, number of MAs above price
  volatilityLevel: 'low' | 'normal' | 'high';
  bias: 'bullish' | 'neutral' | 'bearish';
}

export function computeIndicatorMetrics(indicators: {
  price: number;
  rsi: number;
  sma20: number;
  sma50: number;
  sma200: number;
  atr: number;
  vwap?: number;
}): IndicatorMetrics {
  const priceVsSma20 = indicators.price > indicators.sma20 ? 'above' : 'below';
  const priceVsSma50 = indicators.price > indicators.sma50 ? 'above' : 'below';
  const priceVsSma200 = indicators.price > indicators.sma200 ? 'above' : 'below';

  const getRsiZone = (rsi: number): 'oversold' | 'bearish' | 'neutral' | 'bullish' | 'overbought' => {
    if (rsi < 30) return 'oversold';
    if (rsi < 45) return 'bearish';
    if (rsi <= 55) return 'neutral';
    if (rsi <= 70) return 'bullish';
    return 'overbought';
  };

  const trendStrength = [
    priceVsSma20 === 'above',
    priceVsSma50 === 'above',
    priceVsSma200 === 'above',
  ].filter(Boolean).length;

  const atrPercent = (indicators.atr / indicators.price) * 100;
  const volatilityLevel =
    atrPercent > 3 ? 'high' : atrPercent > 1.5 ? 'normal' : 'low';

  // Determine bias
  let bullishCount = 0;
  let bearishCount = 0;

  if (priceVsSma20 === 'above') bullishCount++;
  else bearishCount++;
  if (priceVsSma50 === 'above') bullishCount++;
  else bearishCount++;
  if (priceVsSma200 === 'above') bullishCount++;
  else bearishCount++;
  if (indicators.rsi > 50) bullishCount++;
  else bearishCount++;
  if (indicators.vwap && indicators.price > indicators.vwap) bullishCount++;
  else bearishCount++;

  const bias =
    bullishCount > bearishCount
      ? 'bullish'
      : bearishCount > bullishCount
      ? 'bearish'
      : 'neutral';

  return {
    priceVsSma20,
    priceVsSma50,
    priceVsSma200,
    rsiZone: getRsiZone(indicators.rsi),
    trendStrength,
    volatilityLevel,
    bias,
  };
}

/**
 * Generate signal confidence score based on metrics
 * All components use this for consistent confidence calculation
 */
export function calculateConfidenceScore(metrics: IndicatorMetrics, rsi: number): number {
  let score = 50; // Base score

  // Trend alignment bonus
  if (metrics.trendStrength === 3) score += 25;
  else if (metrics.trendStrength === 2) score += 15;
  else if (metrics.trendStrength === 1) score += 5;

  // RSI condition
  if (metrics.rsiZone === 'neutral') score += 10;
  else if (metrics.rsiZone === 'bullish' || metrics.rsiZone === 'bearish') score += 15;
  else if (metrics.rsiZone === 'oversold' || metrics.rsiZone === 'overbought') score += 5; // Reversal play

  // Volatility consideration
  if (metrics.volatilityLevel === 'low') score += 10;
  else if (metrics.volatilityLevel === 'high') score -= 10;

  // Clamp between 0-100
  return Math.min(Math.max(score, 0), 100);
}

/**
 * Generate consistent signal recommendation based on metrics
 */
export function generateSignalRecommendation(
  metrics: IndicatorMetrics,
  rsi: number
): 'buy' | 'hold' | 'sell' {
  // Strong signals
  if (metrics.trendStrength === 3 && metrics.bias === 'bullish' && rsi < 70) {
    return 'buy';
  }
  if (metrics.trendStrength === 3 && metrics.bias === 'bearish' && rsi > 30) {
    return 'sell';
  }

  // Reversal signals
  if (rsi < 30 && metrics.trendStrength >= 1) {
    return 'buy';
  }
  if (rsi > 70 && metrics.trendStrength <= 1) {
    return 'sell';
  }

  // Default to hold
  return 'hold';
}

/**
 * Format price with appropriate decimals
 * Consistent formatting across all components
 */
export function formatPrice(price: number, decimals: number = 2): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(price);
}

/**
 * Format percentage change
 * Consistent formatting across all components
 */
export function formatPercentage(value: number, decimals: number = 2): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}%`;
}

/**
 * Format volume
 * Consistent formatting across all components
 */
export function formatVolume(volume: number): string {
  if (volume >= 1000000) {
    return `${(volume / 1000000).toFixed(2)}M`;
  }
  if (volume >= 1000) {
    return `${(volume / 1000).toFixed(2)}K`;
  }
  return volume.toString();
}

/**
 * Get consistent color class for bias/signal
 */
export function getBiasColor(bias: 'bullish' | 'neutral' | 'bearish'): {
  bg: string;
  text: string;
  border: string;
} {
  const colors = {
    bullish: {
      bg: 'bg-bullish/10',
      text: 'text-bullish',
      border: 'border-bullish/30',
    },
    bearish: {
      bg: 'bg-bearish/10',
      text: 'text-bearish',
      border: 'border-bearish/30',
    },
    neutral: {
      bg: 'bg-warning/10',
      text: 'text-warning',
      border: 'border-warning/30',
    },
  };
  return colors[bias];
}

/**
 * Validation utilities for indicator data
 */
export function isValidIndicatorData(indicators: any): boolean {
  return (
    indicators &&
    typeof indicators.price === 'number' &&
    typeof indicators.rsi === 'number' &&
    typeof indicators.sma20 === 'number' &&
    typeof indicators.sma50 === 'number' &&
    typeof indicators.sma200 === 'number' &&
    typeof indicators.atr === 'number'
  );
}
