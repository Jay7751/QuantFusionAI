/**
 * Indicator Summary Helper Functions
 * Client-side computation and API integration for regime detection
 */

export type RsiState = 'oversold' | 'bearish' | 'neutral' | 'bullish' | 'overbought';
export type TrendState = 'up' | 'down' | 'flat';
export type VolState = 'low' | 'normal' | 'high';

export interface IndicatorState {
  rsiState: RsiState;
  shortTrend: TrendState;
  midTrend: TrendState;
  longTrend: TrendState;
  volState: VolState;
}

export interface RegimeSummary {
  symbol: string;
  regime: string;
  bias: 'Bullish' | 'Bearish' | 'Neutral';
  summary: string;
  trendText: string;
  momentumText: string;
  volatilityText?: string;
  actionNote: string;
  indicators?: {
    price: number;
    rsi: number;
    sma20: number;
    sma50: number;
    sma200: number;
    atr: number;
  };
}

/**
 * Categorize RSI value into discrete state
 */
export function getRsiState(rsi: number): RsiState {
  if (rsi < 30) return 'oversold';
  if (rsi < 45) return 'bearish';
  if (rsi <= 55) return 'neutral';
  if (rsi <= 70) return 'bullish';
  return 'overbought';
}

/**
 * Compare price to moving average
 */
export function getTrendState(price: number, ma: number, bandPct = 1.5): TrendState {
  if (ma <= 0) return 'flat';
  const diffPct = ((price - ma) / ma) * 100;
  if (Math.abs(diffPct) <= bandPct) return 'flat';
  return diffPct > 0 ? 'up' : 'down';
}

/**
 * Volatility classification from ATR
 */
export function getVolState(atr: number, price: number): VolState {
  if (price <= 0) return 'normal';
  const atrPct = (atr / price) * 100;
  if (atrPct < 1.0) return 'low';
  if (atrPct < 3.0) return 'normal';
  return 'high';
}

/**
 * Convert raw indicators to discrete states
 */
export function computeIndicatorState(indicators: {
  rsi: number;
  sma20: number;
  sma50: number;
  sma200: number;
  atr: number;
  lastPrice: number;
}): IndicatorState {
  return {
    rsiState: getRsiState(indicators.rsi),
    shortTrend: getTrendState(indicators.lastPrice, indicators.sma20),
    midTrend: getTrendState(indicators.lastPrice, indicators.sma50),
    longTrend: getTrendState(indicators.lastPrice, indicators.sma200),
    volState: getVolState(indicators.atr, indicators.lastPrice),
  };
}

/**
 * Fetch regime summary from backend API
 */
export async function fetchRegimeSummary(symbol: string): Promise<RegimeSummary> {
  try {
    const response = await fetch(`http://localhost:5000/api/indicators/summary/${symbol}`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('Invalid response format - expected JSON');
    }
    return response.json();
  } catch (error) {
    console.error('Failed to fetch regime summary:', error);
    throw error;
  }
}

/**
 * Get bias badge color based on regime bias
 */
export function getBiasBadgeVariant(bias: string): 'success' | 'destructive' | 'outline' {
  switch (bias) {
    case 'Bullish':
      return 'success';
    case 'Bearish':
      return 'destructive';
    default:
      return 'outline';
  }
}

/**
 * Get bias emoji based on bias type
 */
export function getBiasEmoji(bias: string): string {
  switch (bias) {
    case 'Bullish':
      return '📈';
    case 'Bearish':
      return '📉';
    default:
      return '➡️';
  }
}

/**
 * Format regime summary for display
 */
export function formatRegimeSummary(summary: RegimeSummary): {
  title: string;
  badge: string;
  description: string;
  details: string[];
  suggestion: string;
} {
  return {
    title: summary.regime,
    badge: `${getBiasEmoji(summary.bias)} ${summary.bias}`,
    description: summary.summary,
    details: [
      summary.trendText,
      summary.momentumText,
      summary.volatilityText || '',
    ].filter(Boolean),
    suggestion: summary.actionNote,
  };
}

/**
 * Calculate recommended holding timeframe based on technical indicators
 * Uses unified risk calculations for consistency
 */
import { calculateUnifiedRisk } from './riskCalculations';

export interface HoldingTimeframe {
  duration: string;
  durationValue: number;
  unit: 'days' | 'weeks' | 'months';
  confidence: 'Low' | 'Medium' | 'High';
  reasoning: string;
  riskLevel: 'Low' | 'Medium' | 'High';
}

export function calculateHoldingTimeframe(indicators: {
  rsi: number;
  atr: number;
  price: number;
  sma20: number;
  sma50: number;
  sma200: number;
}): HoldingTimeframe {
  // Get unified risk assessment
  const riskMetrics = calculateUnifiedRisk(indicators);
  let riskLevel = riskMetrics.riskLevel;

  let durationValue = 0;
  let unit: 'days' | 'weeks' | 'months' = 'days';
  let confidence: 'Low' | 'Medium' | 'High' = 'Medium';
  let reasoning = '';

  // Analyze trend strength
  const aboveSMA20 = indicators.price > indicators.sma20;
  const aboveSMA50 = indicators.price > indicators.sma50;
  const aboveSMA200 = indicators.price > indicators.sma200;

  const trendStrength = [aboveSMA20, aboveSMA50, aboveSMA200].filter(Boolean).length;

  // Analyze momentum (RSI)
  const isOverbought = indicators.rsi > 70;
  const isOversold = indicators.rsi < 30;
  const isBullish = indicators.rsi > 50;

  // Analyze volatility (ATR)
  const atrPercent = (indicators.atr / indicators.price) * 100;
  const isHighVolatility = atrPercent > 3;

  // Decision Logic based on trend strength and momentum
  if (trendStrength === 3 && !isOverbought && isBullish) {
    // Strong uptrend, good momentum, not overbought
    durationValue = 4;
    unit = 'weeks';
    confidence = 'High';
    reasoning = 'Strong bullish alignment (price above all major MAs) with positive momentum and no overbought warning. Extended rally likely.';
  } else if (trendStrength === 3 && isOverbought) {
    // Strong uptrend but overbought
    durationValue = 1;
    unit = 'weeks';
    confidence = 'Medium';
    reasoning = 'Strong trend but overbought RSI suggests pullback or consolidation risk. Take partial profits.';
  } else if (trendStrength === 2) {
    // Mixed trend
    if (isBullish && !isHighVolatility) {
      durationValue = 2;
      unit = 'weeks';
      confidence = 'Medium';
      reasoning = 'Partial bullish alignment with positive momentum. Moderate upside potential, watch for breakdown.';
    } else if (!isBullish && !isHighVolatility) {
      durationValue = 5;
      unit = 'days';
      confidence = 'Low';
      reasoning = 'Mixed signals with weakening momentum. Short-term hold or await clearer direction.';
    } else {
      durationValue = 3;
      unit = 'days';
      confidence = 'Low';
      reasoning = 'Mixed trend with high volatility. Risky short-term play. Consider tight stops.';
    }
  } else if (trendStrength <= 1) {
    // Weak or no trend
    if (isOversold) {
      durationValue = 2;
      unit = 'weeks';
      confidence = 'Medium';
      reasoning = 'Oversold conditions suggest bounce potential. Reversal play - watch support levels.';
    } else if (isOverbought) {
      durationValue = 2;
      unit = 'days';
      confidence = 'Low';
      reasoning = 'Overbought in weak trend = high correction risk. Avoid or use tight stops.';
    } else {
      durationValue = 1;
      unit = 'weeks';
      confidence = 'Low';
      reasoning = 'Weak trend formation. Consolidation likely. Wait for trend confirmation.';
    }
  }

  // Note: Risk level now comes from unified risk calculation, not recalculated here
  const duration =
    unit === 'days'
      ? `${durationValue} day${durationValue > 1 ? 's' : ''}`
      : unit === 'weeks'
      ? `${durationValue} week${durationValue > 1 ? 's' : ''}`
      : `${durationValue} month${durationValue > 1 ? 's' : ''}`;

  return {
    duration,
    durationValue,
    unit,
    confidence,
    reasoning,
    riskLevel,
  };
}
