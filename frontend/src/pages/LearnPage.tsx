import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ChevronDown } from "lucide-react";

interface TermDefinition {
  shortForm: string;
  fullForm: string;
  description: string;
  importance: "High" | "Medium" | "Low";
  category: string;
}

const LearnPage = () => {
  const [expandedTerms, setExpandedTerms] = useState<string[]>([]);

  const technicalTerms: TermDefinition[] = [
    {
      shortForm: "SMA",
      fullForm: "Simple Moving Average",
      description:
        "An average of prices over a specified number of days (e.g., 20, 50, 200). Smooths price data to show the direction of trend. Used to identify support and resistance levels.",
      importance: "High",
      category: "Technical Analysis",
    },
    {
      shortForm: "EMA",
      fullForm: "Exponential Moving Average",
      description:
        "Like SMA but gives more weight to recent prices. Reacts faster to price changes than SMA. Useful for short-term trend identification.",
      importance: "High",
      category: "Technical Analysis",
    },
    {
      shortForm: "RSI",
      fullForm: "Relative Strength Index",
      description:
        "Momentum indicator ranging from 0-100. Measures overbought/oversold conditions. RSI > 70 indicates overbought (possible correction), RSI < 30 indicates oversold (possible rebound). Values between 40-60 suggest neutral momentum.",
      importance: "High",
      category: "Technical Analysis",
    },
    {
      shortForm: "ATR",
      fullForm: "Average True Range",
      description:
        "Measures volatility of a stock. Higher ATR means higher volatility. Used to calculate stop-loss and profit-taking levels. Does not indicate direction, only volatility magnitude.",
      importance: "High",
      category: "Technical Analysis",
    },
    {
      shortForm: "VWAP",
      fullForm: "Volume-Weighted Average Price",
      description:
        "Average price weighted by traded volume. Shows fair value of the stock. Price above VWAP = bullish bias, price below VWAP = bearish bias. Widely used by institutional traders.",
      importance: "Medium",
      category: "Technical Analysis",
    },
    {
      shortForm: "MACD",
      fullForm: "Moving Average Convergence Divergence",
      description:
        "Trend-following momentum indicator. Combines two moving averages (12-day and 26-day EMA). Positive MACD = bullish momentum, Negative MACD = bearish momentum.",
      importance: "Medium",
      category: "Technical Analysis",
    },
    {
      shortForm: "Bollinger Bands",
      fullForm: "Bollinger Bands",
      description:
        "Consists of a middle band (SMA-20) and upper/lower bands (2 standard deviations). Price touching upper band = overbought, touching lower band = oversold. Bands widen during high volatility, contract during low volatility.",
      importance: "Medium",
      category: "Technical Analysis",
    },
    {
      shortForm: "52-Week High/Low",
      fullForm: "52-Week High and Low",
      description:
        "Highest and lowest stock price over the past 1 year. Important psychological levels for traders. Stocks near 52-week highs suggest strong uptrends; stocks near 52-week lows suggest weak downtrends.",
      importance: "Medium",
      category: "Technical Analysis",
    },
  ];

  const trsTerms: TermDefinition[] = [
    {
      shortForm: "TRS",
      fullForm: "Technical Research Screener / Technical Robust Screener",
      description:
        "A multi-ticker screening system that analyzes multiple stocks simultaneously. Identifies entry/exit opportunities across multiple securities efficiently. Runs using parallel processing for speed.",
      importance: "High",
      category: "TRS",
    },
    {
      shortForm: "Pivot Points",
      fullForm: "Pivot Points",
      description:
        "Support and resistance levels calculated based on previous day's high, low, and close prices. Formula: Pivot = (H+L+C)/3. Classic indicator for intraday trading. Traders use pivot points for entry/exit strategies.",
      importance: "High",
      category: "TRS",
    },
    {
      shortForm: "Fibonacci Levels",
      fullForm: "Fibonacci Retracement Levels",
      description:
        "Mathematical levels (38.2%, 50%, 61.8%, 78.6%) derived from Fibonacci sequence. Used by traders to predict potential reversals and support/resistance zones. Widely relied upon for target projections.",
      importance: "Medium",
      category: "TRS",
    },
    {
      shortForm: "Support",
      fullForm: "Support Level",
      description:
        "A price level where the stock tends to find buying support, preventing further decline. Indicates an area where demand is strong enough to halt selling pressure.",
      importance: "High",
      category: "TRS",
    },
    {
      shortForm: "Resistance",
      fullForm: "Resistance Level",
      description:
        "A price level where the stock tends to face selling pressure, preventing further rise. Indicates an area where supply is strong enough to halt buying pressure.",
      importance: "High",
      category: "TRS",
    },
  ];

  const sentimentTerms: TermDefinition[] = [
    {
      shortForm: "FinBERT",
      fullForm: "Financial Bidirectional Encoder Representations from Transformers",
      description:
        "A transformer-based deep learning model trained specifically on financial text. Understands financial nuance (e.g., 'profit booking' = negative despite containing positive word 'profit'). Achieves 97% accuracy on financial sentiment classification.",
      importance: "High",
      category: "Sentiment Analysis",
    },
    {
      shortForm: "VADER",
      fullForm: "Valence Aware Dictionary for Sentiment Reasoning",
      description:
        "Fast, lexicon-based sentiment analysis model. Works without deep learning. Enhanced with Indian financial terms like 'bonus issue', 'short covering', 'circuit break'. Provides quick sentiment scores when FinBERT is unavailable.",
      importance: "High",
      category: "Sentiment Analysis",
    },
    {
      shortForm: "Sentiment Score",
      fullForm: "Sentiment Score",
      description:
        "Ranges from -1 (very negative) to +1 (very positive). Calculated by ensemble weighted average: FinBERT (70%), VADER (30%). Aggregates sentiment across multiple news sources (Yahoo Finance, Economic Times, Moneycontrol).",
      importance: "High",
      category: "Sentiment Analysis",
    },
    {
      shortForm: "Confidence Score",
      fullForm: "Confidence Score",
      description:
        "Measures how strong and reliable the sentiment signal is. High confidence = strong consensus across sources. Low confidence = conflicting signals. Used for risk-managed trading decisions - only trade high confidence signals.",
      importance: "Medium",
      category: "Sentiment Analysis",
    },
    {
      shortForm: "Sentiment Volatility",
      fullForm: "Sentiment Volatility",
      description:
        "Measures how rapidly sentiment changes. High volatility = market uncertainty and rapid news-driven changes. Low volatility = stable market sentiment. Helps traders assess information shock magnitude.",
      importance: "Medium",
      category: "Sentiment Analysis",
    },
  ];

  const riskTerms: TermDefinition[] = [
    {
      shortForm: "Position Size",
      fullForm: "Position Sizing",
      description:
        "Calculates optimal number of shares based on account size, risk tolerance, and trade setup. Applied with multipliers for confidence level, volatility, and market regime. Ensures disciplined risk management.",
      importance: "High",
      category: "Risk Management",
    },
    {
      shortForm: "Stop Loss",
      fullForm: "Stop Loss",
      description:
        "Pre-determined exit price to limit losses. Calculated based on ATR (volatility). Adaptive stops adjust based on market conditions. Protects capital by preventing catastrophic losses.",
      importance: "High",
      category: "Risk Management",
    },
    {
      shortForm: "Circuit Breaker",
      fullForm: "Circuit Breaker",
      description:
        "Automatic trading halt mechanism. Stops trading when daily portfolio loss exceeds 2%. Prevents emotional decisions during severe market downturns. Gives traders time to reassess strategy.",
      importance: "High",
      category: "Risk Management",
    },
    {
      shortForm: "Portfolio Concentration",
      fullForm: "Portfolio Concentration Risk",
      description:
        "Measures exposure to individual stocks. Prevents overexposure to single security. Ensures proper diversification. High concentration = higher risk.",
      importance: "Medium",
      category: "Risk Management",
    },
  ];

  const allTerms = [
    ...technicalTerms,
    ...trsTerms,
    ...sentimentTerms,
    ...riskTerms,
  ];

  const toggleExpanded = (term: string) => {
    setExpandedTerms((prev) =>
      prev.includes(term) ? prev.filter((t) => t !== term) : [...prev, term]
    );
  };

  const getImportanceBadgeColor = (importance: string) => {
    switch (importance) {
      case "High":
        return "bg-red-500/20 text-red-700 dark:text-red-400";
      case "Medium":
        return "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400";
      case "Low":
        return "bg-green-500/20 text-green-700 dark:text-green-400";
      default:
        return "bg-gray-500/20 text-gray-700 dark:text-gray-400";
    }
  };

  const renderTermCard = (term: TermDefinition) => (
    <Card
      key={term.shortForm}
      className="cursor-pointer hover:border-primary/50 transition-colors"
      onClick={() => toggleExpanded(term.shortForm)}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center gap-2">
              <span className="font-mono font-bold text-primary">
                {term.shortForm}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${
                  expandedTerms.includes(term.shortForm) ? "rotate-180" : ""
                }`}
              />
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {term.fullForm}
            </p>
          </div>
          <Badge className={getImportanceBadgeColor(term.importance)}>
            {term.importance}
          </Badge>
        </div>
      </CardHeader>
      {expandedTerms.includes(term.shortForm) && (
        <CardContent>
          <p className="text-sm leading-relaxed text-foreground">
            {term.description}
          </p>
        </CardContent>
      )}
    </Card>
  );

  const renderCategorySection = (
    title: string,
    terms: TermDefinition[]
  ) => (
    <div className="space-y-4">
      <div className="mb-4">
        <h2 className="text-2xl font-bold text-foreground">{title}</h2>
        <div className="h-1 w-12 bg-gradient-to-r from-primary to-primary/50 rounded-full mt-2"></div>
      </div>
      <div className="grid gap-3">
        {terms.map((term) => renderTermCard(term))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-background/50 p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            📚 Learn Technical Trading Terms
          </h1>
          <p className="text-muted-foreground text-lg">
            Master the fundamentals of technical analysis, sentiment analysis, and risk management.
            Click on any term to expand and learn more.
          </p>
        </div>

        {/* Tabs for different categories */}
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="all">All Terms</TabsTrigger>
            <TabsTrigger value="technical">Technical</TabsTrigger>
            <TabsTrigger value="trs">TRS</TabsTrigger>
            <TabsTrigger value="sentiment">Sentiment</TabsTrigger>
            <TabsTrigger value="risk">Risk</TabsTrigger>
          </TabsList>

          {/* All Terms Tab */}
          <TabsContent value="all" className="space-y-8">
            {renderCategorySection(
              "Technical Analysis Indicators",
              technicalTerms
            )}
            {renderCategorySection("Technical Research Screener (TRS)", trsTerms)}
            {renderCategorySection("Sentiment Analysis", sentimentTerms)}
            {renderCategorySection("Risk Management", riskTerms)}
          </TabsContent>

          {/* Technical Tab */}
          <TabsContent value="technical" className="space-y-4">
            {renderCategorySection("Technical Analysis Indicators", technicalTerms)}
          </TabsContent>

          {/* TRS Tab */}
          <TabsContent value="trs" className="space-y-4">
            {renderCategorySection("Technical Research Screener (TRS)", trsTerms)}
          </TabsContent>

          {/* Sentiment Tab */}
          <TabsContent value="sentiment" className="space-y-4">
            {renderCategorySection("Sentiment Analysis", sentimentTerms)}
          </TabsContent>

          {/* Risk Tab */}
          <TabsContent value="risk" className="space-y-4">
            {renderCategorySection("Risk Management", riskTerms)}
          </TabsContent>
        </Tabs>

        {/* Quick Reference Guide */}
        <Card className="mt-12 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardHeader>
            <CardTitle className="text-xl">🎯 Quick Reference Guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold text-foreground mb-2">
                For Trend Following:
              </h3>
              <p className="text-sm text-muted-foreground">
                Use SMA-20, SMA-50, SMA-200 to identify trend direction. Combine with RSI for momentum
                confirmation.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-2">
                For Entry Points:
              </h3>
              <p className="text-sm text-muted-foreground">
                Use Pivot Points and Fibonacci Levels from TRS. Look for RSI extremes (oversold &lt; 30 for longs,
                overbought &gt; 70 for shorts).
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-2">
                For Risk Management:
              </h3>
              <p className="text-sm text-muted-foreground">
                Calculate position size using volatility (ATR). Set stop-loss 2x ATR below entry. Monitor daily
                loss to trigger circuit breaker.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-2">
                For Confirmation:
              </h3>
              <p className="text-sm text-muted-foreground">
                Cross-check technical signals with sentiment score. High confidence buy signals = technical + positive
                sentiment. Trade only when aligned.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Big Picture Section */}
        <Card className="mt-6 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-200/20 dark:border-blue-500/20">
          <CardHeader>
            <CardTitle className="text-xl">🔗 How It All Works Together</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <span className="font-semibold text-foreground">Technical Analysis Engine:</span>
              <p className="text-muted-foreground">
                Provides objective, rule-based market levels and signals using SMA, RSI, ATR, and other indicators.
              </p>
            </div>
            <div>
              <span className="font-semibold text-foreground">Multi-Ticker Screening (TRS):</span>
              <p className="text-muted-foreground">
                Scales technical analysis across multiple stocks. Identifies support/resistance and trend bias in
                real-time for portfolio-level insights.
              </p>
            </div>
            <div>
              <span className="font-semibold text-foreground">Sentiment Analysis Module:</span>
              <p className="text-muted-foreground">
                Captures real-time market psychology through news sentiment (FinBERT + VADER). Complements chart
                signals with market mood.
              </p>
            </div>
            <div>
              <span className="font-semibold text-foreground">Risk Management System:</span>
              <p className="text-muted-foreground">
                Applies position sizing, adaptive stops, and circuit breakers. Ensures disciplined trading aligned
                with risk tolerance.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LearnPage;
