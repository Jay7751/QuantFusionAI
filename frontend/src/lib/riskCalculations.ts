/**
 * Unified Risk Calculation System
 * Ensures consistent risk assessment across all components and pages
 */

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface RiskMetrics {
  riskLevel: RiskLevel;
  riskScore: number; // 0-100, where higher = more risk
  factors: {
    volatilityRisk: number;
    trendRisk: number;
    momentumRisk: number;
    technicalRisk: number;
  };
  reasoning: string;
}

/**
 * Calculate unified risk based on technical indicators
 * Used consistently across all components (Technical Indicators, AI Signal, Risk Panel, etc.)
 */
export function calculateUnifiedRisk(indicators: {
  rsi: number;
  atr: number;
  price: number;
  sma20: number;
  sma50: number;
  sma200: number;
  vwap?: number;
}): RiskMetrics {
  let riskScore = 50; // Base score (neutral)

  // 1. Volatility Risk (ATR-based)
  const atrPercent = (indicators.atr / indicators.price) * 100;
  let volatilityRisk = 30;
  if (atrPercent > 3) {
    volatilityRisk = 80; // High volatility = High risk
  } else if (atrPercent > 2) {
    volatilityRisk = 60;
  } else if (atrPercent > 1.5) {
    volatilityRisk = 40;
  } else {
    volatilityRisk = 20; // Low volatility = Low risk
  }

  // 2. Trend Risk (MA alignment)
  const aboveSMA20 = indicators.price > indicators.sma20;
  const aboveSMA50 = indicators.price > indicators.sma50;
  const aboveSMA200 = indicators.price > indicators.sma200;
  const trendStrength = [aboveSMA20, aboveSMA50, aboveSMA200].filter(Boolean).length;

  let trendRisk = 50;
  if (trendStrength === 3) {
    // Strong trend alignment = Lower risk
    trendRisk = 20;
  } else if (trendStrength === 2) {
    // Moderate trend alignment = Moderate risk
    trendRisk = 40;
  } else if (trendStrength === 1) {
    // Weak trend alignment = Higher risk
    trendRisk = 60;
  } else {
    // No trend alignment = Highest risk
    trendRisk = 80;
  }

  // 3. Momentum Risk (RSI-based)
  let momentumRisk = 50;
  if (indicators.rsi > 70) {
    // Overbought = High reversal risk
    momentumRisk = 75;
  } else if (indicators.rsi > 60) {
    momentumRisk = 50;
  } else if (indicators.rsi > 40) {
    momentumRisk = 30;
  } else if (indicators.rsi > 30) {
    momentumRisk = 40;
  } else {
    // Oversold = High reversal risk
    momentumRisk = 70;
  }

  // 4. Technical Risk (combined technical setup quality)
  let technicalRisk = 50;
  const vwapCheck = indicators.vwap
    ? indicators.price > indicators.vwap
    : aboveSMA50;

  if (trendStrength === 3 && !vwapCheck && indicators.rsi < 70) {
    // Good technical setup = Low risk
    technicalRisk = 25;
  } else if (trendStrength >= 2 && vwapCheck && indicators.rsi > 30 && indicators.rsi < 70) {
    // Moderate technical setup = Moderate risk
    technicalRisk = 45;
  } else if (trendStrength <= 1 || (indicators.rsi > 70 || indicators.rsi < 30)) {
    // Poor technical setup = High risk
    technicalRisk = 70;
  }

  // Calculate weighted average
  riskScore =
    volatilityRisk * 0.25 +
    trendRisk * 0.3 +
    momentumRisk * 0.25 +
    technicalRisk * 0.2;

  // Determine risk level based on score
  let riskLevel: RiskLevel = 'Medium';
  let reasoning = '';

  if (riskScore < 35) {
    riskLevel = 'Low';
    reasoning = `Low volatility (${atrPercent.toFixed(2)}%), strong trend alignment, and neutral momentum suggest stable trading conditions.`;
  } else if (riskScore < 65) {
    riskLevel = 'Medium';
    reasoning = `Moderate volatility and mixed technical signals. Use position sizing and stops carefully.`;
  } else {
    riskLevel = 'High';
    if (indicators.rsi > 70) {
      reasoning = `Overbought conditions (RSI ${indicators.rsi.toFixed(1)}) with high volatility (${atrPercent.toFixed(2)}%). High correction risk.`;
    } else if (indicators.rsi < 30) {
      reasoning = `Oversold conditions (RSI ${indicators.rsi.toFixed(1)}) with potential reversal. High volatility (${atrPercent.toFixed(2)}%) amplifies risk.`;
    } else {
      reasoning = `High volatility (${atrPercent.toFixed(2)}%) and weak trend alignment increase unpredictability.`;
    }
  }

  return {
    riskLevel,
    riskScore: Math.round(riskScore),
    factors: {
      volatilityRisk: Math.round(volatilityRisk),
      trendRisk: Math.round(trendRisk),
      momentumRisk: Math.round(momentumRisk),
      technicalRisk: Math.round(technicalRisk),
    },
    reasoning,
  };
}

/**
 * Get risk level color styling
 */
export function getRiskLevelColor(riskLevel: RiskLevel): {
  bg: string;
  text: string;
  border: string;
} {
  const colors: Record<RiskLevel, { bg: string; text: string; border: string }> = {
    Low: {
      bg: 'bg-bullish/10',
      text: 'text-bullish',
      border: 'border-bullish/30',
    },
    Medium: {
      bg: 'bg-warning/10',
      text: 'text-warning',
      border: 'border-warning/30',
    },
    High: {
      bg: 'bg-bearish/10',
      text: 'text-bearish',
      border: 'border-bearish/30',
    },
  };
  return colors[riskLevel];
}

/**
 * Convert risk level to numeric score for portfolio-level risk calculation
 */
export function getRiskNumericScore(riskLevel: RiskLevel): number {
  const scores: Record<RiskLevel, number> = {
    Low: 20,
    Medium: 50,
    High: 80,
  };
  return scores[riskLevel];
}
