
#!/usr/bin/env python3
"""
STANDALONE SENTIMENT ANALYSIS MODULE
====================================
Advanced sentiment analysis for stock market using multiple models.
Supports both FinBERT and VADER with financial domain enhancements.

Features:
- FinBERT for financial text understanding
- VADER with financial keywords enhancement
- News aggregation from Yahoo Finance
- Multi-model ensemble scoring
- Investment recommendations based on sentiment
"""

import pandas as pd
import numpy as np
import yfinance as yf
import time
import os
import json
import threading
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

try:
    import torch
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False

CACHE_DIR = os.path.join(os.path.dirname(__file__), '.cache')
if not os.path.exists(CACHE_DIR):
    os.makedirs(CACHE_DIR)

def _sentiment_cache_path(symbol):
    return os.path.join(CACHE_DIR, f"sentiment_{symbol.replace('/', '_').replace(':', '_').upper()}.json")

def _is_fresh(file_path, ttl_seconds=900): # 15 min cache
    try:
        mtime = os.path.getmtime(file_path)
        return (time.time() - mtime) < ttl_seconds
    except Exception:
        return False


# Optional imports with fallbacks
try:
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    VADER_AVAILABLE = True
except ImportError:
    VADER_AVAILABLE = False
    print("⚠️ VADER not available. Install: pip install vaderSentiment")

try:
    from transformers import pipeline
    TRANSFORMERS_AVAILABLE = True
except ImportError:
    TRANSFORMERS_AVAILABLE = False
    print("⚠️ Transformers not available. Install: pip install transformers torch")

class SentimentAnalyzer:
    """Advanced sentiment analysis for stocks"""

    def __init__(self):
        self.vader_analyzer = None
        self.finbert_model = None
        self.financial_keywords = self._load_financial_keywords()
        self._initialize_models()

    def _load_financial_keywords(self):
        """Financial domain specific keywords with sentiment weights"""
        return {
            # Positive terms
            'profit': 2.5, 'earnings': 2.0, 'revenue': 2.0, 'growth': 2.5,
            'bullish': 3.0, 'surge': 2.8, 'rally': 2.5, 'gains': 2.2,
            'outperform': 2.8, 'upgrade': 2.5, 'beat': 2.3, 'strong': 2.0,
            'positive': 2.0, 'record': 2.5, 'expansion': 2.2, 'acquisition': 1.8,
            'dividend': 2.0, 'bonus': 2.2, 'milestone': 2.3,

            # Negative terms
            'loss': -2.5, 'decline': -2.2, 'bearish': -3.0, 'crash': -3.5,
            'plunge': -3.2, 'fall': -2.0, 'drop': -2.0, 'weak': -2.0,
            'underperform': -2.8, 'downgrade': -2.5, 'miss': -2.3,
            'concern': -1.8, 'risk': -1.5, 'uncertainty': -1.8,
            'investigation': -2.5, 'fraud': -3.5, 'scandal': -3.2,

            # Neutral but important
            'stable': 0.5, 'maintain': 0.2, 'hold': 0.1, 'neutral': 0.0
        }

    def _initialize_models(self):
        """Initialize sentiment analysis models"""
        print("🔧 Initializing sentiment models...")

        # Initialize VADER
        if VADER_AVAILABLE:
            try:
                self.vader_analyzer = SentimentIntensityAnalyzer()
                # Enhance with financial keywords
                for word, score in self.financial_keywords.items():
                    self.vader_analyzer.lexicon[word] = score
                print("✅ VADER initialized with financial keywords")
            except Exception as e:
                print(f"❌ VADER initialization failed: {e}")

        if TRANSFORMERS_AVAILABLE:
            print("⏳ FinBERT will be loaded on first use")
        else:
            print("❌ FinBERT unavailable")
    def _ensure_finbert(self):
        if not TRANSFORMERS_AVAILABLE:
            return False
        if self.finbert_model is not None:
            return True
        try:
            import torch
            
            # Determine device
            device = 0 if torch.cuda.is_available() else -1
            device_name = "cuda" if device == 0 else "cpu"
            print(f"Device set to use {device_name}")
            
            # Load model with proper device handling
            self.finbert_model = pipeline(
                "sentiment-analysis",
                model="ProsusAI/finbert",
                tokenizer="ProsusAI/finbert",
                device=device
            )
            print("✅ FinBERT model loaded")
            return True
        except Exception as e:
            print(f"❌ FinBERT initialization failed: {e}")
            # Fallback to VADER only
            return False

    def get_analysis(self, symbol):
        """
        Get complete sentiment analysis with caching (Stale-While-Revalidate).
        """
        cache_path = _sentiment_cache_path(symbol)
        
        # Check cache
        if os.path.exists(cache_path):
            try:
                with open(cache_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                # If stale, trigger background update
                if not _is_fresh(cache_path):
                    print(f"🔄 Sentiment cache stale for {symbol}, triggering background update...")
                    threading.Thread(target=self._update_background, args=(symbol,), daemon=True).start()
                
                return data
            except Exception as e:
                print(f"Cache read error: {e}")
        
        # No cache, perform synchronous analysis
        return self._perform_analysis(symbol)

    def _update_background(self, symbol):
        """Background update wrapper"""
        try:
            self._perform_analysis(symbol)
            print(f"✅ Background sentiment update complete for {symbol}")
        except Exception as e:
            print(f"❌ Background sentiment update failed for {symbol}: {e}")

    def _perform_analysis(self, symbol):
        """Fetch news and analyze (blocking)"""
        news = self.fetch_news(symbol)
        analysis = self.analyze_news(news)
        
        # Save to cache
        try:
            cache_path = _sentiment_cache_path(symbol)
            with open(cache_path, 'w', encoding='utf-8') as f:
                json.dump(analysis, f)
        except Exception as e:
            print(f"Cache write error: {e}")
            
        return analysis

    def get_stock_info(self, symbol):
        """Get basic stock information"""
        try:
            if not any(symbol.endswith(suffix) for suffix in ['.NS', '.BO']):
                if symbol in ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK']:
                    symbol += '.NS'

            stock = yf.Ticker(symbol)
            info = stock.info

            return {
                'symbol': symbol,
                'name': info.get('longName', symbol),
                'sector': info.get('sector', 'Unknown'),
                'current_price': info.get('currentPrice', 0)
            }
        except Exception:
            return {'symbol': symbol, 'name': symbol}

    def fetch_news(self, symbol):
        """Fetch news articles for sentiment analysis"""
        try:
            stock = yf.Ticker(symbol)
            news = stock.news

            articles = []
            if news:
                for item in news[:15]:  # Limit to 15 articles
                    # Handle new yfinance news structure (nested in 'content')
                    data = item.get('content', item)
                    
                    # Extract fields with fallbacks for both structures
                    title = data.get('title', '')
                    summary = data.get('summary', '')
                    
                    # Publisher
                    provider = data.get('provider', {})
                    if isinstance(provider, dict):
                        publisher = provider.get('displayName', 'Unknown')
                    else:
                        publisher = data.get('publisher', 'Unknown')
                        
                    # Date
                    pub_date = data.get('pubDate')
                    if pub_date:
                        published_at = pub_date # Already ISO string usually
                    else:
                        published_at = datetime.fromtimestamp(
                            data.get('providerPublishTime', time.time())
                        ).isoformat()
                        
                    # URL
                    url_obj = data.get('clickThroughUrl') or data.get('canonicalUrl')
                    if url_obj and isinstance(url_obj, dict):
                        url = url_obj.get('url', '')
                    else:
                        url = data.get('link', '')

                    articles.append({
                        'title': title,
                        'summary': summary,
                        'publisher': publisher,
                        'published_at': published_at,
                        'url': url
                    })

            print(f"📰 Fetched {len(articles)} news articles")
            return articles

        except Exception as e:
            print(f"News fetch error: {e}")
            # Return sample news for demo
            return [{
                'title': f'Market Analysis: {symbol} Technical Outlook',
                'summary': f'Recent trading patterns suggest {symbol} may continue current momentum.',
                'publisher': 'Market Analysis',
                'published_at': datetime.now().isoformat(),
                'url': ''
            }]

    def analyze_news(self, articles):
        """Analyze a list of news articles and return aggregate sentiment"""
        results = []
        
        for article in articles:
            text = article.get('title', '') + " " + article.get('summary', '')
            sentiment = self.get_ensemble_sentiment(text)
                
            results.append({
                'article': article,
                'sentiment': sentiment,
                'model': 'Ensemble'
            })
            
        # Aggregate
        if not results:
            return {
                'overall_score': 0,
                'label': 'Neutral',
                'distribution': {'positive': 0, 'neutral': 100, 'negative': 0},
                'articles': []
            }
            
        scores = [r['sentiment']['ensemble_score'] for r in results]
        overall_score = np.mean(scores)
        sentiment_volatility = np.std(scores)
        
        # Determine label (Legacy support + New Logic)
        if overall_score >= 0.2:
            label = 'Strong Buy' if overall_score > 0.6 else 'Buy'
        elif overall_score <= -0.2:
            label = 'Strong Sell' if overall_score < -0.6 else 'Sell'
        else:
            label = 'Hold'
            
        # Distribution
        labels = [r['sentiment']['ensemble_label'] for r in results]
        total = len(labels)
        positive_count = labels.count('positive')
        negative_count = labels.count('negative')
        neutral_count = labels.count('neutral')
        
        dist = {
            'positive': round(positive_count / total * 100, 1),
            'neutral': round(neutral_count / total * 100, 1),
            'negative': round(negative_count / total * 100, 1)
        }
        
        recommendation = self._generate_recommendation(
            overall_score, sentiment_volatility, positive_count, negative_count, total
        )
        
        return {
            'overall_score': overall_score,
            'label': label,
            'confidence': abs(overall_score),
            'volatility': sentiment_volatility,
            'distribution': dist,
            'articles': results,
            'recommendation': recommendation
        }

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
                'breakdown': scores
            }
        except Exception:
            return {'label': 'neutral', 'score': 0.0, 'confidence': 0.0}

    def analyze_sentiment_finbert(self, text):
        """Analyze sentiment using FinBERT"""
        if not self._ensure_finbert():
            return {'label': 'neutral', 'score': 0.0, 'confidence': 0.0}

        try:
            # Truncate text if too long
            if len(text) > 512:
                text = text[:512]

            result = self.finbert_model(text)[0]
            label = result['label'].lower()
            confidence = result['score']

            # Convert to standardized score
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
            print(f"FinBERT error: {e}")
            return {'label': 'neutral', 'score': 0.0, 'confidence': 0.0}

    def get_ensemble_sentiment(self, text):
        """Combine VADER and FinBERT for better accuracy"""
        vader_result = self.analyze_sentiment_vader(text)
        finbert_result = self.analyze_sentiment_finbert(text)

        # Weighted ensemble (FinBERT gets more weight if available)
        if finbert_result['score'] != 0.0 and vader_result['score'] != 0.0:
            ensemble_score = 0.7 * finbert_result['score'] + 0.3 * vader_result['score']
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

    def analyze_stock_sentiment(self, symbol):
        """Main sentiment analysis function"""
        print(f"\n📰 SENTIMENT ANALYSIS FOR {symbol.upper()}")
        print("="*50)

        # Get stock info
        stock_info = self.get_stock_info(symbol)
        print(f"Company: {stock_info['name']}")

        # Fetch news
        articles = self.fetch_news(symbol)
        if not articles:
            print("❌ No news articles found")
            return None

        # Analyze each article
        sentiments = []
        for article in articles:
            text = f"{article['title']} {article['summary']}"
            sentiment = self.get_ensemble_sentiment(text)

            sentiments.append({
                'title': article['title'][:60] + '...' if len(article['title']) > 60 else article['title'],
                'publisher': article['publisher'],
                'published_at': article['published_at'],
                'sentiment': sentiment
            })

        # Calculate overall metrics
        scores = [s['sentiment']['ensemble_score'] for s in sentiments]
        overall_score = np.mean(scores)
        sentiment_volatility = np.std(scores)

        # Count distribution
        positive_count = sum(1 for s in scores if s > 0.1)
        negative_count = sum(1 for s in scores if s < -0.1)
        neutral_count = len(scores) - positive_count - negative_count

        return {
            'stock_info': stock_info,
            'overall_sentiment': {
                'score': overall_score,
                'label': 'positive' if overall_score > 0.1 else 'negative' if overall_score < -0.1 else 'neutral',
                'confidence': abs(overall_score),
                'volatility': sentiment_volatility
            },
            'distribution': {
                'positive': positive_count,
                'negative': negative_count,
                'neutral': neutral_count,
                'total': len(scores)
            },
            'articles': sentiments[:10],
            'recommendation': self._generate_recommendation(overall_score, sentiment_volatility, positive_count, negative_count, len(scores))
        }

    def _generate_recommendation(self, overall_score, volatility, pos_count, neg_count, total):
        """Generate investment recommendation"""
        pos_ratio = pos_count / total if total > 0 else 0
        neg_ratio = neg_count / total if total > 0 else 0

        if overall_score > 0.3 and pos_ratio > 0.6:
            return {
                'action': 'STRONG BUY',
                'confidence': min(95, 60 + overall_score * 50),
                'reason': 'Overwhelmingly positive sentiment with strong consensus'
            }
        elif overall_score > 0.15 and pos_ratio > 0.4:
            return {
                'action': 'BUY',
                'confidence': min(85, 50 + overall_score * 40),
                'reason': 'Positive sentiment outweighs negative news'
            }
        elif overall_score < -0.3 and neg_ratio > 0.6:
            return {
                'action': 'STRONG SELL',
                'confidence': min(95, 60 + abs(overall_score) * 50),
                'reason': 'Overwhelmingly negative sentiment'
            }
        elif overall_score < -0.15 and neg_ratio > 0.4:
            return {
                'action': 'SELL',
                'confidence': min(85, 50 + abs(overall_score) * 40),
                'reason': 'Negative sentiment dominates'
            }
        elif volatility > 0.4:
            return {
                'action': 'HOLD',
                'confidence': 40,
                'reason': 'Mixed sentiment with high volatility'
            }
        else:
            return {
                'action': 'HOLD',
                'confidence': 50,
                'reason': 'Neutral sentiment with no clear bias'
            }

    def print_report(self, analysis):
        """Print formatted sentiment analysis report"""
        if not analysis:
            return

        stock = analysis['stock_info']
        sentiment = analysis['overall_sentiment']
        dist = analysis['distribution']
        rec = analysis['recommendation']

        print(f"\n📊 SENTIMENT ANALYSIS REPORT")
        print("="*50)
        print(f"Stock: {stock['name']} ({stock['symbol']})")
        if stock.get('current_price'):
            print(f"Current Price: ₹{stock['current_price']:,.2f}")

        print(f"\n📈 Overall Sentiment:")
        print(f"  Score: {sentiment['score']:.3f} ({sentiment['label'].upper()})")
        print(f"  Confidence: {sentiment['confidence']:.1%}")
        print(f"  Volatility: {'High' if sentiment['volatility'] > 0.4 else 'Medium' if sentiment['volatility'] > 0.2 else 'Low'}")

        print(f"\n📊 Article Distribution ({dist['total']} articles):")
        print(f"  🟢 Positive: {dist['positive']} ({dist['positive']/dist['total']:.1%})")
        print(f"  🔴 Negative: {dist['negative']} ({dist['negative']/dist['total']:.1%})")
        print(f"  ⚪ Neutral:  {dist['neutral']} ({dist['neutral']/dist['total']:.1%})")

        print(f"\n🎯 Investment Recommendation:")
        print(f"  Action: {rec['action']}")
        print(f"  Confidence: {rec['confidence']:.1f}%")
        print(f"  Reason: {rec['reason']}")

        print(f"\n📰 Recent Headlines:")
        for i, article in enumerate(analysis['articles'][:5], 1):
            sent_score = article['sentiment']['ensemble_score']
            emoji = "🟢" if sent_score > 0 else "🔴" if sent_score < 0 else "⚪"
            print(f"  {i}. {emoji} {article['title']}")
            print(f"     Score: {sent_score:.3f} | {article['publisher']}")

def main():
    """Interactive sentiment analysis"""
    print("📰 STANDALONE SENTIMENT ANALYSIS SYSTEM")
    print("="*50)

    symbol = input("Enter stock symbol (e.g., RELIANCE.NS, AAPL): ").strip().upper()
    if not symbol:
        print("No symbol entered.")
        return

    analyzer = SentimentAnalyzer()
    analysis = analyzer.analyze_stock_sentiment(symbol)

    if analysis:
        analyzer.print_report(analysis)
    else:
        print(f"Analysis failed for {symbol}")

if __name__ == "__main__":
    main()
