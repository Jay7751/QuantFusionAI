/**
 * Unified Signal Generation System
 * Ensures consistency between: Signal Recommendation, Holding Timeframe, Risk Level, and Confidence
 */

import { calculateUnifiedRisk } from './riskCalculations';

export type SignalType = 'buy' | 'hold' | 'sell';

export interface UnifiedSignal {
  signal: SignalType;
  confidence: 'Low' | 'Medium' | 'High';
  riskLevel: 'Low' | 'Medium' | 'High';
  holdingDuration?: {
    value: number;
    unit: 'days' | 'weeks' | 'months';
    text: string;
  };
  exitStrategy?: string; // For SELL signals
  reasoning: string;
  keyFactors: string[];
}

/**
 * Generate unified, consistent signal based on technical indicators
 * Ensures signal, confidence, risk, and timeframe are all aligned
 */
export function generateUnifiedSignal(indicators: {
  rsi: number;
  atr: number;
  price: number;
  sma20: number;
  sma50: number;
  sma200: number;
  vwap?: number;
}): UnifiedSignal {
  // Get unified risk metrics first
  const riskMetrics = calculateUnifiedRisk(indicators);
  const riskLevel = riskMetrics.riskLevel;

  // Analyze price positions
  const aboveSMA20 = indicators.price > indicators.sma20;
  const aboveSMA50 = indicators.price > indicators.sma50;
  const aboveSMA200 = indicators.price > indicators.sma200;
  const trendStrength = [aboveSMA20, aboveSMA50, aboveSMA200].filter(Boolean).length;

  // Analyze momentum
  const isOverbought = indicators.rsi > 70;
  const isOversold = indicators.rsi < 30;
  const isBullish = indicators.rsi > 50;
  const isNeutral = indicators.rsi >= 45 && indicators.rsi <= 55;

  // Analyze volatility
  const atrPercent = (indicators.atr / indicators.price) * 100;
  const isHighVolatility = atrPercent > 3;

  let signal: SignalType = 'hold';
  let confidence: 'Low' | 'Medium' | 'High' = 'Medium';
  let holdingDuration: { value: number; unit: 'days' | 'weeks' | 'months'; text: string } | undefined = undefined;
  let exitStrategy: string | undefined = undefined;
  let reasoning = '';
  const keyFactors: string[] = [];

  // ===== STRONG BUY SIGNALS =====
  if (
    trendStrength === 3 &&
    isOversold &&
    !isHighVolatility
  ) {
    // All MAs aligned, oversold, low volatility = strong reversal buy
    signal = 'buy';
    confidence = 'High';
    holdingDuration = { value: 3, unit: 'weeks', text: '3 weeks' };
    reasoning = 'Strong uptrend setup with oversold conditions. Reversal and continuation play. Low volatility confirms stability.';
    keyFactors.push('All MAs aligned (bullish)');
    keyFactors.push('Oversold RSI (reversal potential)');
    keyFactors.push('Low volatility (stable entry)');
  } else if (
    trendStrength === 3 &&
    isBullish &&
    !isOverbought &&
    !isHighVolatility
  ) {
    // Strong uptrend, good momentum, not overbought = strong buy
    signal = 'buy';
    confidence = 'High';
    holdingDuration = { value: 4, unit: 'weeks', text: '4 weeks' };
    reasoning = 'Strong bullish alignment with positive momentum. Extended rally likely with room to move higher.';
    keyFactors.push('All MAs aligned (strong uptrend)');
    keyFactors.push('Bullish momentum (RSI 50-70)');
    keyFactors.push('No overbought warning');
  }
  // ===== MODERATE BUY SIGNALS =====
  else if (
    trendStrength === 2 &&
    isBullish &&
    !isHighVolatility &&
    (aboveSMA20 || aboveSMA50)
  ) {
    // Partial uptrend, bullish, low volatility = moderate buy
    signal = 'buy';
    confidence = 'Medium';
    holdingDuration = { value: 2, unit: 'weeks', text: '2 weeks' };
    reasoning = 'Partial bullish alignment with positive momentum. Moderate upside potential with reasonable risk.';
    keyFactors.push('2/3 MAs bullish');
    keyFactors.push('Bullish momentum');
    keyFactors.push('Manageable volatility');
  } else if (
    trendStrength >= 1 &&
    isOversold &&
    !isHighVolatility
  ) {
    // Any uptrend with oversold = moderate buy (reversal)
    signal = 'buy';
    confidence = 'Medium';
    holdingDuration = { value: 2, unit: 'weeks', text: '2 weeks' };
    reasoning = 'Oversold conditions with uptrend setup suggest bounce potential. Reversal play with measured risk.';
    keyFactors.push('Oversold RSI');
    keyFactors.push('Some bullish alignment');
    keyFactors.push('Low volatility');
  }
  // ===== STRONG HOLD SIGNALS =====
  else if (
    trendStrength === 3 &&
    isNeutral &&
    !isHighVolatility
  ) {
    // Strong uptrend but neutral momentum = hold
    signal = 'hold';
    confidence = 'High';
    holdingDuration = { value: 2, unit: 'weeks', text: '2 weeks' };
    reasoning = 'Strong trend alignment but neutral momentum. Hold for trend continuation or trend shift confirmation.';
    keyFactors.push('All MAs aligned');
    keyFactors.push('Neutral RSI');
    keyFactors.push('Low volatility');
  } else if (
    trendStrength === 2 &&
    isNeutral &&
    !isHighVolatility
  ) {
    // Partial trend with neutral momentum = hold
    signal = 'hold';
    confidence = 'Medium';
    holdingDuration = { value: 1, unit: 'weeks', text: '1 week' };
    reasoning = 'Mixed trend signals with neutral momentum. Wait for clearer direction or trend confirmation.';
    keyFactors.push('Partial MA alignment');
    keyFactors.push('Neutral momentum');
    keyFactors.push('Stable volatility');
  }
  // ===== WEAK HOLD/CONSOLIDATION =====
  else if (
    trendStrength <= 1 &&
    !isOverbought &&
    !isOversold &&
    !isHighVolatility
  ) {
    // Weak/no trend with neutral conditions = hold and wait
    signal = 'hold';
    confidence = 'Low';
    holdingDuration = { value: 1, unit: 'weeks', text: '1 week' };
    reasoning = 'Weak trend formation with consolidation likely. Wait for trend confirmation before trading.';
    keyFactors.push('Weak trend alignment');
    keyFactors.push('Neutral momentum');
    keyFactors.push('No clear direction');
  }
  // ===== MODERATE SELL SIGNALS =====
  else if (
    trendStrength === 0 &&
    isOverbought &&
    !isHighVolatility
  ) {
    // No uptrend + overbought + low volatility = sell
    signal = 'sell';
    confidence = 'Medium';
    exitStrategy = 'Exit at resistance or on RSI breakdown below 60. Protect profits with trailing stop.';
    reasoning = 'Overbought in flat/downtrend with high correction risk. Exit overextended positions.';
    keyFactors.push('No bullish MA alignment');
    keyFactors.push('Overbought RSI (correction risk)');
    keyFactors.push('Weak trend setup');
  } else if (
    trendStrength <= 1 &&
    (indicators.price < indicators.sma50 && indicators.price < indicators.sma200)
  ) {
    // Price below major MAs = downtrend sell
    signal = 'sell';
    confidence = 'Medium';
    exitStrategy = 'Exit on break of SMA20. Set stop-loss 2x ATR above entry.';
    reasoning = 'Price below major moving averages signals downtrend. Avoid long positions.';
    keyFactors.push('Price below SMA50 and SMA200');
    keyFactors.push('Downtrend structure');
  }
  // ===== STRONG SELL SIGNALS =====
  else if (
    trendStrength === 0 &&
    isOverbought &&
    isHighVolatility
  ) {
    // No trend, overbought, high volatility = strong sell
    signal = 'sell';
    confidence = 'High';
    exitStrategy = 'Immediate exit recommended. Cut losses if entry was long. High volatility increases risk.';
    reasoning = 'Overbought with high volatility in weak trend. Highest risk setup for long positions.';
    keyFactors.push('No trend support');
    keyFactors.push('Overbought RSI with high volatility');
    keyFactors.push('Reversal/correction imminent');
  } else if (
    (indicators.price < indicators.sma200 &&
      indicators.price < indicators.sma50 &&
      isOverbought) ||
    (isOverbought && isHighVolatility && trendStrength === 0)
  ) {
    // Downtrend with overbought = strong sell
    signal = 'sell';
    confidence = 'High';
    exitStrategy = 'Exit immediately. Place stop-loss at recent high. Consider short entry.';
    reasoning = 'Strong downtrend confirmation with overbought reading. Sell immediately.';
    keyFactors.push('Downtrend with overbought');
    keyFactors.push('High volatility amplifies downside');
  }
  // ===== FALLBACK HOLD =====
  else {
    signal = 'hold';
    confidence = 'Low';
    holdingDuration = { value: 1, unit: 'weeks', text: '1 week' };
    reasoning = 'Mixed signals. Await clearer market direction or trend confirmation.';
    keyFactors.push('Conflicting signals');
    keyFactors.push('Awaiting confirmation');
  }

  // Adjust confidence based on risk level
  if (riskLevel === 'High' && confidence === 'High') {
    confidence = 'Medium'; // High risk reduces confidence
  }
  if (riskLevel === 'High' && confidence === 'Medium') {
    confidence = 'Low';
  }

  return {
    signal,
    confidence,
    riskLevel,
    holdingDuration: signal !== 'sell' ? holdingDuration : undefined,
    exitStrategy: signal === 'sell' ? exitStrategy : undefined,
    reasoning,
    keyFactors,
  };
}
