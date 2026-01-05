// Mock data for demonstration

export interface StockData {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: string;
  high52w: number;
  low52w: number;
  trend: 'uptrend' | 'downtrend' | 'sideways';
  marketBias: 'bullish' | 'bearish' | 'neutral';
}

export interface TechnicalIndicators {
  sma20: number;
  sma50: number;
  sma200: number;
  ema20: number;
  rsi: number;
  atr: number;
  vwap: number;
  pivotPoint: number;
  resistance1: number;
  resistance2: number;
  support1: number;
  support2: number;
  fibLevels: {
    level: string;
    value: number;
  }[];
}

export interface AISignal {
  signal: 'buy' | 'hold' | 'sell';
  confidence: number;
  explanation: string;
  featureImportance: {
    feature: string;
    importance: number;
    direction: 'positive' | 'negative';
  }[];
  timestamp: string;
}

export interface SentimentData {
  overallScore: number;
  distribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  stability: 'stable' | 'volatile' | 'trending';
  label: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
  recentNews: {
    title: string;
    sentiment: number;
    source: string;
    time: string;
  }[];
}

export interface RiskMetrics {
  positionSize: number;
  stopLoss: number;
  targetPrice: number;
  riskRewardRatio: number;
  volatilityIndex: number;
  maxDrawdown: number;
  sharpeRatio: number;
}

export interface WatchlistItem {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  signal: 'buy' | 'hold' | 'sell';
}

export interface Trade {
  id: string;
  symbol: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  total: number;
  timestamp: string;
  status: 'open' | 'closed';
  pnl?: number;
}

export interface StockHistoryItem {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Mock stocks data
export const mockStocks: Record<string, StockData> = {
  'RELIANCE': {
    symbol: 'RELIANCE',
    name: 'Reliance Industries Ltd',
    price: 2847.55,
    change: 42.30,
    changePercent: 1.51,
    volume: 8234567,
    marketCap: '19.27L Cr',
    high52w: 3024.90,
    low52w: 2180.00,
    trend: 'uptrend',
    marketBias: 'bullish',
  },
  'TCS': {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    price: 4156.80,
    change: -28.45,
    changePercent: -0.68,
    volume: 2156789,
    marketCap: '15.12L Cr',
    high52w: 4592.25,
    low52w: 3311.00,
    trend: 'sideways',
    marketBias: 'neutral',
  },
  'INFY': {
    symbol: 'INFY',
    name: 'Infosys Ltd',
    price: 1892.35,
    change: 15.80,
    changePercent: 0.84,
    volume: 5678234,
    marketCap: '7.86L Cr',
    high52w: 1953.90,
    low52w: 1358.45,
    trend: 'uptrend',
    marketBias: 'bullish',
  },
  'HDFC': {
    symbol: 'HDFC',
    name: 'HDFC Bank Ltd',
    price: 1678.90,
    change: -12.35,
    changePercent: -0.73,
    volume: 4567890,
    marketCap: '12.75L Cr',
    high52w: 1794.00,
    low52w: 1363.55,
    trend: 'downtrend',
    marketBias: 'bearish',
  },
  'TATAMOTORS': {
    symbol: 'TATAMOTORS',
    name: 'Tata Motors Ltd',
    price: 945.60,
    change: 23.45,
    changePercent: 2.54,
    volume: 12345678,
    marketCap: '3.47L Cr',
    high52w: 1012.00,
    low52w: 592.30,
    trend: 'uptrend',
    marketBias: 'bullish',
  },
};

// Mock technical indicators
export const mockIndicators: Record<string, TechnicalIndicators> = {
  'RELIANCE': {
    sma20: 2812.40,
    sma50: 2756.80,
    sma200: 2623.50,
    ema20: 2825.60,
    rsi: 62.5,
    atr: 45.80,
    vwap: 2839.20,
    pivotPoint: 2835.00,
    resistance1: 2875.00,
    resistance2: 2920.00,
    support1: 2790.00,
    support2: 2745.00,
    fibLevels: [
      { level: '0%', value: 2180.00 },
      { level: '23.6%', value: 2379.30 },
      { level: '38.2%', value: 2502.70 },
      { level: '50%', value: 2602.45 },
      { level: '61.8%', value: 2702.20 },
      { level: '100%', value: 3024.90 },
    ],
  },
};

// Mock AI signals
export const mockSignals: Record<string, AISignal> = {
  'RELIANCE': {
    signal: 'buy',
    confidence: 78,
    explanation: 'Strong bullish momentum detected with price trading above all major moving averages. RSI indicates healthy buying pressure without overbought conditions. Volume profile supports the upward movement. News sentiment is predominantly positive with focus on new energy initiatives.',
    featureImportance: [
      { feature: 'Price Momentum', importance: 0.28, direction: 'positive' },
      { feature: 'RSI Signal', importance: 0.22, direction: 'positive' },
      { feature: 'Volume Trend', importance: 0.18, direction: 'positive' },
      { feature: 'News Sentiment', importance: 0.15, direction: 'positive' },
      { feature: 'Moving Avg Cross', importance: 0.12, direction: 'positive' },
      { feature: 'Market Breadth', importance: 0.05, direction: 'negative' },
    ],
    timestamp: new Date().toISOString(),
  },
  'TCS': {
    signal: 'hold',
    confidence: 65,
    explanation: 'Mixed signals with price consolidating near key resistance. Technical indicators suggest a period of consolidation. Wait for breakout confirmation before taking new positions.',
    featureImportance: [
      { feature: 'Price Action', importance: 0.25, direction: 'negative' },
      { feature: 'RSI Signal', importance: 0.20, direction: 'positive' },
      { feature: 'Volume Trend', importance: 0.18, direction: 'negative' },
      { feature: 'Sector Rotation', importance: 0.17, direction: 'positive' },
      { feature: 'Moving Avg', importance: 0.12, direction: 'negative' },
      { feature: 'Volatility', importance: 0.08, direction: 'negative' },
    ],
    timestamp: new Date().toISOString(),
  },
  'HDFC': {
    signal: 'sell',
    confidence: 71,
    explanation: 'Bearish divergence observed with price making lower highs while volume declines. Bank sector facing headwinds. Consider reducing exposure or implementing stop-loss.',
    featureImportance: [
      { feature: 'Price Trend', importance: 0.30, direction: 'negative' },
      { feature: 'Sector Weakness', importance: 0.25, direction: 'negative' },
      { feature: 'Volume Profile', importance: 0.18, direction: 'negative' },
      { feature: 'RSI Signal', importance: 0.12, direction: 'negative' },
      { feature: 'Support Break', importance: 0.10, direction: 'negative' },
      { feature: 'Momentum', importance: 0.05, direction: 'positive' },
    ],
    timestamp: new Date().toISOString(),
  },
};

// Mock sentiment data
export const mockSentiment: Record<string, SentimentData> = {
  'RELIANCE': {
    overallScore: 0.65,
    distribution: {
      positive: 58,
      neutral: 28,
      negative: 14,
    },
    stability: 'stable',
    label: 'Buy',
    recentNews: [
      { title: 'Reliance New Energy announces major solar expansion', sentiment: 0.82, source: 'Economic Times', time: '2h ago' },
      { title: 'Jio Platforms reports strong Q3 subscriber growth', sentiment: 0.75, source: 'Moneycontrol', time: '4h ago' },
      { title: 'Analysts upgrade Reliance price target', sentiment: 0.68, source: 'CNBC TV18', time: '6h ago' },
      { title: 'Retail segment shows mixed performance', sentiment: 0.12, source: 'Business Standard', time: '8h ago' },
    ],
  },
};

// Mock risk metrics
export const mockRiskMetrics: Record<string, RiskMetrics> = {
  'RELIANCE': {
    positionSize: 35,
    stopLoss: 2765.00,
    targetPrice: 2985.00,
    riskRewardRatio: 2.4,
    volatilityIndex: 15.8,
    maxDrawdown: 8.2,
    sharpeRatio: 1.85,
  },
};

// Mock watchlist
export const mockWatchlist: WatchlistItem[] = [
  { symbol: 'RELIANCE', name: 'Reliance Industries', price: 2847.55, change: 42.30, changePercent: 1.51, signal: 'buy' },
  { symbol: 'TCS', name: 'Tata Consultancy', price: 4156.80, change: -28.45, changePercent: -0.68, signal: 'hold' },
  { symbol: 'INFY', name: 'Infosys', price: 1892.35, change: 15.80, changePercent: 0.84, signal: 'buy' },
  { symbol: 'HDFC', name: 'HDFC Bank', price: 1678.90, change: -12.35, changePercent: -0.73, signal: 'sell' },
  { symbol: 'TATAMOTORS', name: 'Tata Motors', price: 945.60, change: 23.45, changePercent: 2.54, signal: 'buy' },
];

// Mock trades
export const mockTrades: Trade[] = [
  { id: '1', symbol: 'RELIANCE', type: 'buy', quantity: 10, price: 2780.00, total: 27800, timestamp: '2024-01-15T09:30:00', status: 'open' },
  { id: '2', symbol: 'TCS', type: 'buy', quantity: 5, price: 4100.00, total: 20500, timestamp: '2024-01-14T10:15:00', status: 'open' },
  { id: '3', symbol: 'INFY', type: 'sell', quantity: 15, price: 1850.00, total: 27750, timestamp: '2024-01-13T14:45:00', status: 'closed', pnl: 1250 },
  { id: '4', symbol: 'HDFC', type: 'buy', quantity: 8, price: 1720.00, total: 13760, timestamp: '2024-01-12T11:30:00', status: 'closed', pnl: -328 },
];

// Price history for charts
export const generatePriceHistory = (basePrice: number, days: number = 30) => {
  const data = [];
  let price = basePrice * 0.9;
  
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    const change = (Math.random() - 0.45) * (basePrice * 0.03);
    price = Math.max(price + change, basePrice * 0.7);
    
    data.push({
      date: date.toISOString().split('T')[0],
      price: Number(price.toFixed(2)),
      open: Number((price - Math.random() * 20).toFixed(2)),
      high: Number((price + Math.random() * 30).toFixed(2)),
      low: Number((price - Math.random() * 30).toFixed(2)),
      close: Number(price.toFixed(2)),
      volume: Math.floor(Math.random() * 5000000) + 1000000,
    });
  }
  
  return data;
};

// RSI history for charts
export const generateRSIHistory = (days: number = 30) => {
  const data = [];
  let rsi = 50;
  
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    
    rsi = Math.max(20, Math.min(80, rsi + (Math.random() - 0.5) * 10));
    
    data.push({
      date: date.toISOString().split('T')[0],
      rsi: Number(rsi.toFixed(2)),
    });
  }
  
  return data;
};
