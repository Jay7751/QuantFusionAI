
#!/usr/bin/env python3
"""
STANDALONE TECHNICAL ANALYSIS MODULE
====================================
Complete technical analysis system with scoring and recommendations.
Based on the research-enhanced technical scoring system.

Features:
- SMA, EMA, RSI, ATR calculations
- Volume analysis and momentum indicators
- 52-week high/low analysis
- Scoring system with Buy/Hold/Sell signals
- Risk management with ATR-based stops
"""

import pandas as pd
import numpy as np
import yfinance as yf
from datetime import datetime, timedelta
import warnings
warnings.filterwarnings('ignore')

class TechnicalAnalyzer:
    """Standalone Technical Analysis System"""

    def __init__(self):
        self.indicators = {}
        self.levels = {}
        self.score_breakdown = {}

    def fetch_data(self, symbol, period="18mo"):
        """Fetch stock data for analysis"""
        try:
            # Handle different symbol formats
            if not any(symbol.endswith(suffix) for suffix in ['.NS', '.BO', '.NYSE', '.NASDAQ']):
                # Add .NS for common Indian stocks
                indian_stocks = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 
                               'SBIN', 'ITC', 'HINDUNILVR', 'BHARTIARTL', 'KOTAKBANK']
                if symbol in indian_stocks:
                    symbol += '.NS'

            df = yf.Ticker(symbol).history(period=period)
            if df.empty:
                raise ValueError(f"No data found for {symbol}")

            df = df.reset_index()
            df.columns = [col.lower().replace(' ', '_') for col in df.columns]
            df['date'] = pd.to_datetime(df['date'])
            return df.sort_values('date').reset_index(drop=True)

        except Exception as e:
            print(f"Error fetching data for {symbol}: {e}")
            return None

    def calculate_indicators(self, df):
        """Calculate all technical indicators"""
        # Moving Averages
        df['sma_50'] = df['close'].rolling(50, min_periods=50).mean()
        df['sma_200'] = df['close'].rolling(200, min_periods=200).mean()
        df['ema_20'] = df['close'].ewm(span=20).mean()

        # RSI
        delta = df['close'].diff()
        gain = delta.clip(lower=0).rolling(14).mean()
        loss = (-delta.clip(upper=0)).rolling(14).mean()
        rs = gain / loss
        df['rsi_14'] = 100 - (100 / (1 + rs))

        # ATR
        tr1 = df['high'] - df['low']
        tr2 = (df['high'] - df['close'].shift(1)).abs()
        tr3 = (df['low'] - df['close'].shift(1)).abs()
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
        df['atr_14'] = tr.rolling(14).mean()

        # Volume
        df['vol_sma_20'] = df['volume'].rolling(20).mean()

        # 52-week high/low
        df['52w_high'] = df['close'].rolling(252, min_periods=1).max()
        df['52w_low'] = df['close'].rolling(252, min_periods=1).min()

        # Percentage distances
        df['pct_from_50sma'] = (df['close'] - df['sma_50']) / df['sma_50'] * 100
        df['pct_from_200sma'] = (df['close'] - df['sma_200']) / df['sma_200'] * 100
        df['pct_from_52w_high'] = (df['close'] - df['52w_high']) / df['52w_high'] * 100
        df['pct_from_52w_low'] = (df['close'] - df['52w_low']) / df['52w_low'] * 100

        return df

    def calculate_score(self, row):
        """Calculate technical score based on multiple factors"""
        score = 0
        breakdown = {}

        # Price vs 200DMA: +2/-2
        if pd.notna(row['sma_200']):
            if row['close'] > row['sma_200']:
                score += 2
                breakdown['Price vs 200SMA'] = '+2 (Above)'
            else:
                score -= 2
                breakdown['Price vs 200SMA'] = '-2 (Below)'

        # Price vs 50DMA: +1/-1
        if pd.notna(row['sma_50']):
            if row['close'] > row['sma_50']:
                score += 1
                breakdown['Price vs 50SMA'] = '+1 (Above)'
            else:
                score -= 1
                breakdown['Price vs 50SMA'] = '-1 (Below)'

        # RSI condition
        rsi_val = row['rsi_14']
        if pd.notna(rsi_val):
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
        if pd.notna(row['vol_sma_20']) and row['vol_sma_20'] > 0:
            volume_ratio = row['volume'] / row['vol_sma_20']
            if volume_ratio >= 1.5:
                score += 1
                breakdown['Volume'] = '+1 (Surge)'
            else:
                breakdown['Volume'] = '0 (Normal)'

        # 52W context
        if pd.notna(row['pct_from_52w_high']) and row['pct_from_52w_high'] >= -5:
            score += 1
            breakdown['52W Position'] = '+1 (Near High)'
        elif pd.notna(row['pct_from_52w_low']) and row['pct_from_52w_low'] <= 5:
            score += 1
            breakdown['52W Position'] = '+1 (Near Low)'
        else:
            breakdown['52W Position'] = '0 (Neutral)'

        # Extension control
        if pd.notna(row['pct_from_200sma']):
            if 0 <= row['pct_from_200sma'] <= 10:
                score += 1
                breakdown['Extension'] = '+1 (Healthy above 200SMA)'
            elif row['pct_from_200sma'] < -5:
                score -= 1
                breakdown['Extension'] = '-1 (Extended below 200SMA)'
            else:
                breakdown['Extension'] = '0 (Neutral)'

        # Determine signal
        if score >= 3:
            signal = "BUY"
        elif score >= 1:
            signal = "HOLD"
        else:
            signal = "SELL"

        return score, signal, breakdown

    def get_recommendation(self, signal, score):
        """Generate recommendation text"""
        if signal == "BUY":
            return f"Technical score of {score} indicates a bullish setup. Consider buying or adding positions. Use ATR-based stops for risk management."
        elif signal == "HOLD":
            return f"Score of {score} reflects neutral/indecisive market. Hold existing positions and monitor key levels."
        else:
            return f"Score of {score} signals bearish trend. Avoid new long positions or consider exiting current holdings."

    def analyze(self, symbol):
        """Main analysis function"""
        print(f"\n📈 TECHNICAL ANALYSIS FOR {symbol.upper()}")
        print("="*50)

        # Fetch data
        df = self.fetch_data(symbol)
        if df is None:
            return None

        print(f"✅ Loaded {len(df)} days of data")

        # Calculate indicators
        df = self.calculate_indicators(df)
        latest = df.iloc[-1]

        # Calculate score
        score, signal, breakdown = self.calculate_score(latest)

        # Store results
        results = {
            'symbol': symbol.upper(),
            'date': latest['date'].strftime('%Y-%m-%d'),
            'price': latest['close'],
            'score': score,
            'signal': signal,
            'breakdown': breakdown,
            'indicators': {
                'rsi_14': latest['rsi_14'],
                'atr_14': latest['atr_14'],
                'sma_50': latest['sma_50'],
                'sma_200': latest['sma_200'],
                'volume_ratio': latest['volume'] / latest['vol_sma_20'] if pd.notna(latest['vol_sma_20']) else None
            },
            'levels': {
                'atr_stop': latest['close'] - 2*latest['atr_14'],
                'atr_target1': latest['close'] + 1.5*latest['atr_14'],
                'atr_target2': latest['close'] + 3*latest['atr_14']
            }
        }

        return results

    def print_report(self, results):
        """Print formatted analysis report"""
        if not results:
            return

        r = results
        print(f"\nStock: {r['symbol']}")
        print(f"Date: {r['date']}")
        print(f"Price: ₹{r['price']:.2f}")
        print(f"\nTechnical Score: {r['score']}")
        print(f"Signal: {r['signal']}")

        print("\nScore Breakdown:")
        for component, value in r['breakdown'].items():
            print(f"  {component}: {value}")

        ind = r['indicators']
        print(f"\nKey Indicators:")
        if pd.notna(ind['rsi_14']):
            rsi_status = "Overbought" if ind['rsi_14'] > 70 else "Oversold" if ind['rsi_14'] < 30 else "Neutral"
            print(f"  RSI(14): {ind['rsi_14']:.1f} ({rsi_status})")
        if ind['volume_ratio']:
            vol_status = "High" if ind['volume_ratio'] >= 1.5 else "Normal"
            print(f"  Volume: {ind['volume_ratio']:.2f}x ({vol_status})")

        levels = r['levels']
        print(f"\nRisk Management (ATR-based):")
        print(f"  Stop Loss: ₹{levels['atr_stop']:.2f}")
        print(f"  Target 1: ₹{levels['atr_target1']:.2f}")
        print(f"  Target 2: ₹{levels['atr_target2']:.2f}")

        recommendation = self.get_recommendation(r['signal'], r['score'])
        print(f"\nRecommendation:")
        print(f"  {recommendation}")

def main():
    """Interactive technical analysis"""
    print("📈 STANDALONE TECHNICAL ANALYSIS SYSTEM")
    print("="*50)

    symbol = input("Enter stock symbol (e.g., RELIANCE.NS, AAPL): ").strip().upper()
    if not symbol:
        print("No symbol entered.")
        return

    analyzer = TechnicalAnalyzer()
    results = analyzer.analyze(symbol)

    if results:
        analyzer.print_report(results)
    else:
        print(f"Analysis failed for {symbol}")

if __name__ == "__main__":
    main()
