
# COMPLETE STOCK ANALYSIS SYSTEM - FULL WORKING CODE
# Combines Technical Analysis, Sentiment Analysis, and TRS Screening
# Author: AI Assistant
# Date: October 2025

import pandas as pd
import numpy as np
import yfinance as yf
import requests
from datetime import datetime, timedelta
import time
import re
import json
import warnings
warnings.filterwarnings('ignore')

# Try importing optional libraries
try:
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    VADER_AVAILABLE = True
except ImportError:
    VADER_AVAILABLE = False
    print("Warning: vaderSentiment not available. Install with: pip install vaderSentiment")

try:
    from transformers import pipeline
    TRANSFORMERS_AVAILABLE = True
except ImportError:
    TRANSFORMERS_AVAILABLE = False
    print("Warning: transformers not available. Install with: pip install transformers")

class CompleteStockAnalyzer:
    """
    Complete Stock Analysis System combining:
    1. Technical Analysis with scoring
    2. Sentiment Analysis with multiple models
    3. TRS (Technical Screener) with support/resistance levels
    """

    def __init__(self):
        """Initialize the complete analyzer"""
        print("🔧 Initializing Complete Stock Analyzer...")

        # Initialize sentiment models
        self.vader_analyzer = None
        self.finbert_model = None
        self.financial_keywords = self._load_financial_keywords()

        # Initialize sentiment models if available
        if VADER_AVAILABLE:
            try:
                self.vader_analyzer = SentimentIntensityAnalyzer()
                self._enhance_vader_lexicon()
                print("✅ VADER sentiment analyzer loaded")
            except Exception as e:
                print(f"❌ VADER initialization failed: {e}")

        if TRANSFORMERS_AVAILABLE:
            try:
                self.finbert_model = pipeline(
                    "sentiment-analysis", 
                    model="ProsusAI/finbert",
                    tokenizer="ProsusAI/finbert"
                )
                print("✅ FinBERT model loaded")
            except Exception as e:
                print(f"❌ FinBERT initialization failed: {e}")

        print("🎉 Complete Stock Analyzer ready!")

    def _load_financial_keywords(self):
        """Load financial domain specific keywords and their sentiment weights"""
        return {
            # Positive financial terms
            'profit': 2.5, 'earnings': 2.0, 'revenue': 2.0, 'growth': 2.5,
            'bullish': 3.0, 'surge': 2.8, 'rally': 2.5, 'gains': 2.2,
            'outperform': 2.8, 'upgrade': 2.5, 'beat': 2.3, 'strong': 2.0,
            'positive': 2.0, 'record': 2.5, 'expansion': 2.2, 'milestone': 2.3,
            'acquisition': 1.8, 'merger': 1.5, 'dividend': 2.0, 'bonus': 2.2,

            # Negative financial terms  
            'loss': -2.5, 'decline': -2.2, 'bearish': -3.0, 'crash': -3.5,
            'plunge': -3.2, 'fall': -2.0, 'drop': -2.0, 'weak': -2.0,
            'underperform': -2.8, 'downgrade': -2.5, 'miss': -2.3, 'negative': -2.0,
            'concern': -1.8, 'risk': -1.5, 'volatility': -1.2, 'uncertainty': -1.8,
            'investigation': -2.5, 'fraud': -3.5, 'scandal': -3.2, 'lawsuit': -2.8,

            # Neutral but important
            'stable': 0.5, 'maintain': 0.2, 'hold': 0.1, 'neutral': 0.0,
            'unchanged': 0.0, 'flat': -0.2, 'sideways': -0.1
        }

    def _enhance_vader_lexicon(self):
        """Enhance VADER with financial domain knowledge"""
        if self.vader_analyzer:
            for word, score in self.financial_keywords.items():
                self.vader_analyzer.lexicon[word] = score

    def fetch_stock_data(self, symbol, period="6mo"):
        """Fetch stock data with error handling"""
        try:
            # Ensure proper symbol format
            if not any(symbol.endswith(suffix) for suffix in ['.NS', '.BO', '.NYSE', '.NASDAQ']):
                if symbol in ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'ITC', 'HINDUNILVR', 'BHARTIARTL', 'KOTAKBANK']:
                    symbol += '.NS'  # NSE format for Indian stocks

            stock = yf.Ticker(symbol)
            df = stock.history(period=period)

            if df.empty:
                raise ValueError(f"No data found for {symbol}")

            # Clean and standardize data
            df = df.reset_index()
            df.columns = [col.lower().replace(' ', '_') for col in df.columns]

            # Rename Date column if it exists
            if 'date' not in df.columns and 'datetime' in df.columns:
                df = df.rename(columns={'datetime': 'date'})

            return df

        except Exception as e:
            print(f"❌ Error fetching data for {symbol}: {e}")
            return None

    def calculate_technical_indicators(self, df):
        """Calculate comprehensive technical indicators"""
        if df is None or len(df) < 50:
            return None

        data = df.copy()

        # Moving Averages
        data['sma_20'] = data['close'].rolling(20).mean()
        data['sma_50'] = data['close'].rolling(50).mean()
        data['sma_200'] = data['close'].rolling(200).mean()
        data['ema_20'] = data['close'].ewm(span=20).mean()

        # RSI
        delta = data['close'].diff()
        gain = delta.clip(lower=0).rolling(14).mean()
        loss = (-delta.clip(upper=0)).rolling(14).mean()
        rs = gain / loss
        data['rsi_14'] = 100 - (100 / (1 + rs))

        # ATR
        tr1 = data['high'] - data['low']
        tr2 = (data['high'] - data['close'].shift(1)).abs()
        tr3 = (data['low'] - data['close'].shift(1)).abs()
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
        data['atr_14'] = tr.rolling(14).mean()

        # Volume indicators
        data['vol_sma_20'] = data['volume'].rolling(20).mean()
        data['volume_ratio'] = data['volume'] / data['vol_sma_20']

        # VWAP
        data['vwap'] = (data['close'] * data['volume']).cumsum() / data['volume'].cumsum()

        # 52-week high/low
        data['52w_high'] = data['close'].rolling(252, min_periods=1).max()
        data['52w_low'] = data['close'].rolling(252, min_periods=1).min()

        # Percentage distances
        data['pct_from_50sma'] = (data['close'] - data['sma_50']) / data['sma_50'] * 100
        data['pct_from_200sma'] = (data['close'] - data['sma_200']) / data['sma_200'] * 100
        data['pct_from_52w_high'] = (data['close'] - data['52w_high']) / data['52w_high'] * 100
        data['pct_from_52w_low'] = (data['close'] - data['52w_low']) / data['52w_low'] * 100

        return data

    def calculate_support_resistance_levels(self, data):
        """Calculate support and resistance levels (TRS functionality)"""
        if data is None or len(data) < 20:
            return {}

        latest = data.iloc[-1]
        close = latest['close']

        # Get recent high/low ranges
        hi20 = data['high'].tail(20).max()
        lo20 = data['low'].tail(20).min()
        range_20 = hi20 - lo20

        # ATR for stops and targets
        atr = latest['atr_14']

        levels = {}

        # Pivot Points (if we have previous day data)
        if len(data) > 1:
            prev = data.iloc[-2]
            pp = (prev['high'] + prev['low'] + prev['close']) / 3.0
            levels.update({
                'pivot_point': round(pp, 2),
                'support1': round(2*pp - prev['high'], 2),
                'support2': round(pp - (prev['high'] - prev['low']), 2),
                'resistance1': round(2*pp - prev['low'], 2),
                'resistance2': round(pp + (prev['high'] - prev['low']), 2)
            })

        # Fibonacci levels
        levels.update({
            'fib_38_2': round(hi20 - 0.382*range_20, 2),
            'fib_61_8': round(hi20 - 0.618*range_20, 2),
            'fib_ext_127': round(hi20 + 0.270*range_20, 2)
        })

        # ATR-based stops and targets
        levels.update({
            'atr_stop_long': round(close - 2*atr, 2),
            'atr_target1_long': round(close + 1.5*atr, 2),
            'atr_target2_long': round(close + 3*atr, 2),
            'atr_stop_short': round(close + 2*atr, 2),
            'atr_target1_short': round(close - 1.5*atr, 2),
            'atr_target2_short': round(close - 3*atr, 2)
        })

        # Key moving averages as levels
        if not pd.isna(latest['sma_20']):
            levels['sma_20'] = round(latest['sma_20'], 2)
        if not pd.isna(latest['sma_50']):
            levels['sma_50'] = round(latest['sma_50'], 2)
        if not pd.isna(latest['sma_200']):
            levels['sma_200'] = round(latest['sma_200'], 2)
        if not pd.isna(latest['vwap']):
            levels['vwap'] = round(latest['vwap'], 2)

        return levels

    def calculate_technical_score(self, data):
        """Calculate technical analysis score"""
        if data is None or len(data) < 200:
            return 0, "INSUFFICIENT_DATA", {}

        latest = data.iloc[-1]
        score = 0
        breakdown = {}

        # Price vs 200DMA: +2/-2
        if not pd.isna(latest['sma_200']):
            if latest['close'] > latest['sma_200']:
                score += 2
                breakdown['Price vs 200SMA'] = '+2 (Above)'
            else:
                score -= 2
                breakdown['Price vs 200SMA'] = '-2 (Below)'

        # Price vs 50DMA: +1/-1
        if not pd.isna(latest['sma_50']):
            if latest['close'] > latest['sma_50']:
                score += 1
                breakdown['Price vs 50SMA'] = '+1 (Above)'
            else:
                score -= 1
                breakdown['Price vs 50SMA'] = '-1 (Below)'

        # RSI condition
        rsi_val = latest['rsi_14']
        if not pd.isna(rsi_val):
            if rsi_val > 70:
                score -= 1
                breakdown['RSI'] = '-1 (Overbought)'
            elif rsi_val < 30:
                score += 1
                breakdown['RSI'] = '+1 (Oversold)'
            else:
                score += 1
                breakdown['RSI'] = '+1 (Neutral)'

        # Volume surge
        if not pd.isna(latest['volume_ratio']) and latest['volume_ratio'] >= 1.5:
            score += 1
            breakdown['Volume'] = '+1 (Surge)'
        else:
            breakdown['Volume'] = '0 (Normal)'

        # 52W context
        if not pd.isna(latest['pct_from_52w_high']) and latest['pct_from_52w_high'] >= -5:
            score += 1
            breakdown['52W Position'] = '+1 (Near High)'
        elif not pd.isna(latest['pct_from_52w_low']) and latest['pct_from_52w_low'] <= 5:
            score += 1
            breakdown['52W Position'] = '+1 (Near Low)'
        else:
            breakdown['52W Position'] = '0 (Neutral)'

        # Extension control
        if not pd.isna(latest['pct_from_200sma']):
            if 0 <= latest['pct_from_200sma'] <= 10:
                score += 1
                breakdown['Extension'] = '+1 (Healthy above 200SMA)'
            elif latest['pct_from_200sma'] < -5:
                score -= 1
                breakdown['Extension'] = '-1 (Extended below 200SMA)'
            else:
                breakdown['Extension'] = '0 (Neutral)'

        # Signal interpretation
        if score >= 3:
            signal = "BUY"
        elif score >= 1:
            signal = "HOLD"
        else:
            signal = "SELL"

        return score, signal, breakdown

    def fetch_news_data(self, symbol):
        """Fetch news data for sentiment analysis"""
        try:
            stock = yf.Ticker(symbol)
            news = stock.news

            articles = []
            for item in news[:10]:  # Limit to 10 articles
                articles.append({
                    'title': item.get('title', ''),
                    'summary': item.get('summary', ''),
                    'publisher': item.get('publisher', 'Yahoo Finance'),
                    'published_at': datetime.fromtimestamp(item.get('providerPublishTime', time.time())),
                    'url': item.get('link', ''),
                    'source': 'yahoo_finance'
                })
            return articles
        except Exception as e:
            print(f"News fetch error: {e}")
            # Return sample news for demo
            return [{
                'title': f'{symbol} shows positive momentum in recent trading',
                'summary': f'Technical indicators suggest {symbol} may continue its current trend.',
                'publisher': 'Market Analysis',
                'published_at': datetime.now(),
                'url': '',
                'source': 'sample'
            }]

    def analyze_sentiment_vader(self, text):
        """Analyze sentiment using VADER"""
        if not self.vader_analyzer:
            return {'label': 'neutral', 'score': 0.0, 'confidence': 0.0}

        try:
            scores = self.vader_analyzer.polarity_scores(text)
            compound = scores['compound']

            if compound >= 0.05:
                label = 'positive'
            elif compound <= -0.05:
                label = 'negative'
            else:
                label = 'neutral'

            return {
                'label': label,
                'score': compound,
                'confidence': abs(compound),
                'details': scores
            }
        except Exception as e:
            return {'label': 'neutral', 'score': 0.0, 'confidence': 0.0}

    def analyze_sentiment_finbert(self, text):
        """Analyze sentiment using FinBERT"""
        if not self.finbert_model:
            return {'label': 'neutral', 'score': 0.0, 'confidence': 0.0}

        try:
            result = self.finbert_model(text)[0]
            label = result['label'].lower()
            confidence = result['score']

            # Convert to standardized score (-1 to 1)
            if label == 'positive':
                score = confidence
            elif label == 'negative':
                score = -confidence
            else:
                score = 0.0

            return {
                'label': label,
                'score': score,
                'confidence': confidence
            }
        except Exception as e:
            return {'label': 'neutral', 'score': 0.0, 'confidence': 0.0}

    def get_ensemble_sentiment(self, text):
        """Combine VADER and FinBERT for better accuracy"""
        vader_result = self.analyze_sentiment_vader(text)
        finbert_result = self.analyze_sentiment_finbert(text)

        # Weighted ensemble
        finbert_weight = 0.7
        vader_weight = 0.3

        if finbert_result['score'] != 0.0 and vader_result['score'] != 0.0:
            ensemble_score = (finbert_weight * finbert_result['score'] + 
                             vader_weight * vader_result['score'])
        elif finbert_result['score'] != 0.0:
            ensemble_score = finbert_result['score']
        else:
            ensemble_score = vader_result['score']

        # Determine final label
        if ensemble_score >= 0.1:
            label = 'positive'
        elif ensemble_score <= -0.1:
            label = 'negative'
        else:
            label = 'neutral'

        return {
            'ensemble_score': ensemble_score,
            'ensemble_label': label,
            'confidence': abs(ensemble_score),
            'finbert': finbert_result,
            'vader': vader_result
        }

    def calculate_sentiment_score(self, symbol):
        """Calculate overall sentiment score"""
        try:
            articles = self.fetch_news_data(symbol)
            if not articles:
                return 0, "NEUTRAL", {}

            sentiments = []
            for article in articles:
                text = f"{article['title']} {article['summary']}"
                sentiment = self.get_ensemble_sentiment(text)
                sentiments.append(sentiment['ensemble_score'])

            overall_score = np.mean(sentiments)
            sentiment_std = np.std(sentiments)

            # Count sentiment distribution
            positive_count = sum(1 for s in sentiments if s > 0.1)
            negative_count = sum(1 for s in sentiments if s < -0.1)
            neutral_count = len(sentiments) - positive_count - negative_count

            # Determine signal
            if overall_score > 0.2:
                signal = "POSITIVE"
            elif overall_score < -0.2:
                signal = "NEGATIVE"
            else:
                signal = "NEUTRAL"

            breakdown = {
                'overall_score': round(overall_score, 3),
                'volatility': round(sentiment_std, 3),
                'positive_articles': positive_count,
                'negative_articles': negative_count,
                'neutral_articles': neutral_count,
                'total_articles': len(sentiments)
            }

            return overall_score, signal, breakdown

        except Exception as e:
            print(f"Sentiment analysis error: {e}")
            return 0, "NEUTRAL", {}

    def analyze_stock(self, symbol):
        """Complete stock analysis combining all methods"""
        print(f"\n🔍 COMPLETE ANALYSIS FOR {symbol.upper()}")
        print("="*60)

        # 1. Fetch stock data
        print("📊 Fetching stock data...")
        data = self.fetch_stock_data(symbol)
        if data is None:
            print(f"❌ Could not fetch data for {symbol}")
            return None

        print(f"✅ Fetched {len(data)} days of data")

        # 2. Calculate technical indicators
        print("🔧 Calculating technical indicators...")
        data = self.calculate_technical_indicators(data)
        if data is None:
            print("❌ Could not calculate technical indicators")
            return None

        # 3. Get latest data
        latest = data.iloc[-1]
        current_price = latest['close']

        # 4. Calculate technical score
        print("📈 Analyzing technical patterns...")
        tech_score, tech_signal, tech_breakdown = self.calculate_technical_score(data)

        # 5. Calculate support/resistance levels
        print("🎯 Calculating key levels...")
        levels = self.calculate_support_resistance_levels(data)

        # 6. Sentiment analysis
        print("📰 Analyzing market sentiment...")
        sent_score, sent_signal, sent_breakdown = self.calculate_sentiment_score(symbol)

        # 7. Compile results
        analysis = {
            'symbol': symbol.upper(),
            'analysis_date': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'current_price': round(current_price, 2),
            'technical': {
                'score': tech_score,
                'signal': tech_signal,
                'breakdown': tech_breakdown,
                'rsi': round(latest['rsi_14'], 1) if not pd.isna(latest['rsi_14']) else None,
                'volume_ratio': round(latest['volume_ratio'], 2) if not pd.isna(latest['volume_ratio']) else None
            },
            'sentiment': {
                'score': sent_score,
                'signal': sent_signal,
                'breakdown': sent_breakdown
            },
            'levels': levels,
            'recommendation': self._generate_overall_recommendation(tech_score, tech_signal, sent_score, sent_signal)
        }

        return analysis

    def _generate_overall_recommendation(self, tech_score, tech_signal, sent_score, sent_signal):
        """Generate overall recommendation combining technical and sentiment"""
        # Combine technical and sentiment signals
        combined_score = tech_score + (sent_score * 5)  # Scale sentiment to match technical scoring

        if tech_signal == "BUY" and sent_signal == "POSITIVE":
            recommendation = "STRONG BUY"
            confidence = 90
        elif tech_signal == "BUY" or sent_signal == "POSITIVE":
            recommendation = "BUY"
            confidence = 75
        elif tech_signal == "SELL" and sent_signal == "NEGATIVE":
            recommendation = "STRONG SELL"
            confidence = 90
        elif tech_signal == "SELL" or sent_signal == "NEGATIVE":
            recommendation = "SELL"
            confidence = 75
        else:
            recommendation = "HOLD"
            confidence = 60

        return {
            'action': recommendation,
            'confidence': confidence,
            'combined_score': round(combined_score, 2),
            'reasoning': f"Technical: {tech_signal}, Sentiment: {sent_signal}"
        }

    def print_analysis_report(self, analysis):
        """Print comprehensive analysis report"""
        if not analysis:
            return

        print(f"\n📋 COMPREHENSIVE ANALYSIS REPORT")
        print("="*80)
        print(f"Symbol: {analysis['symbol']}")
        print(f"Current Price: ₹{analysis['current_price']}")
        print(f"Analysis Date: {analysis['analysis_date']}")

        # Technical Analysis
        tech = analysis['technical']
        print(f"\n📈 TECHNICAL ANALYSIS")
        print("-" * 40)
        print(f"Score: {tech['score']}")
        print(f"Signal: {tech['signal']}")
        if tech['rsi']:
            rsi_status = "Overbought" if tech['rsi'] > 70 else "Oversold" if tech['rsi'] < 30 else "Neutral"
            print(f"RSI(14): {tech['rsi']} ({rsi_status})")
        if tech['volume_ratio']:
            vol_status = "High Volume" if tech['volume_ratio'] > 1.5 else "Normal Volume"
            print(f"Volume Ratio: {tech['volume_ratio']}x ({vol_status})")

        print("\nScore Breakdown:")
        for key, value in tech['breakdown'].items():
            print(f"  {key}: {value}")

        # Sentiment Analysis
        sent = analysis['sentiment']
        print(f"\n📰 SENTIMENT ANALYSIS")
        print("-" * 40)
        print(f"Score: {sent['score']:.3f}")
        print(f"Signal: {sent['signal']}")
        if sent['breakdown']:
            breakdown = sent['breakdown']
            if 'total_articles' in breakdown:
                print(f"Articles Analyzed: {breakdown['total_articles']}")
                print(f"Positive: {breakdown['positive_articles']}, Negative: {breakdown['negative_articles']}, Neutral: {breakdown['neutral_articles']}")

        # Key Levels
        levels = analysis['levels']
        print(f"\n🎯 KEY LEVELS")
        print("-" * 40)
        current = analysis['current_price']

        # Group levels
        supports = [(k, v) for k, v in levels.items() if v < current and 'support' in k.lower()]
        resistances = [(k, v) for k, v in levels.items() if v > current and ('resistance' in k.lower() or 'target' in k.lower())]

        if supports:
            print("Support Levels:")
            for name, level in sorted(supports, key=lambda x: x[1], reverse=True)[:3]:
                distance = (current - level) / current * 100
                print(f"  {name.replace('_', ' ').title()}: ₹{level} (-{distance:.1f}%)")

        if resistances:
            print("Resistance Levels:")
            for name, level in sorted(resistances, key=lambda x: x[1])[:3]:
                distance = (level - current) / current * 100
                print(f"  {name.replace('_', ' ').title()}: ₹{level} (+{distance:.1f}%)")

        # Overall Recommendation
        rec = analysis['recommendation']
        print(f"\n🏆 OVERALL RECOMMENDATION")
        print("-" * 40)
        print(f"Action: {rec['action']}")
        print(f"Confidence: {rec['confidence']}%")
        print(f"Combined Score: {rec['combined_score']}")
        print(f"Reasoning: {rec['reasoning']}")

        # Risk Management
        if 'atr_stop_long' in levels:
            stop_loss = levels['atr_stop_long']
            risk_pct = (current - stop_loss) / current * 100
            print(f"\n⚠️ RISK MANAGEMENT")
            print("-" * 40)
            print(f"Suggested Stop Loss: ₹{stop_loss} (-{risk_pct:.1f}%)")

            if 'atr_target1_long' in levels:
                target = levels['atr_target1_long']
                reward_pct = (target - current) / current * 100
                risk_reward = reward_pct / risk_pct if risk_pct > 0 else 0
                print(f"Target Price: ₹{target} (+{reward_pct:.1f}%)")
                print(f"Risk/Reward Ratio: {risk_reward:.2f}:1")

        print("="*80)

def main():
    """Main function to run the complete analysis"""
    print("🚀 COMPLETE STOCK ANALYSIS SYSTEM")
    print("Combines Technical Analysis + Sentiment Analysis + Support/Resistance Levels")
    print("="*80)

    # Get user input
    symbol = input("\nEnter stock symbol (e.g., RELIANCE.NS, AAPL, MSFT): ").strip().upper()

    if not symbol:
        print("❌ No symbol entered. Exiting.")
        return

    # Initialize analyzer
    analyzer = CompleteStockAnalyzer()

    # Perform analysis
    analysis = analyzer.analyze_stock(symbol)

    if analysis:
        analyzer.print_analysis_report(analysis)
    else:
        print(f"❌ Analysis failed for {symbol}")

if __name__ == "__main__":
    main()
