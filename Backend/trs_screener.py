
#!/usr/bin/env python3
"""
STANDALONE TRS (TECHNICAL RESISTANCE SUPPORT) MODULE
===================================================
Multi-ticker technical screener with support/resistance levels.
Based on the robust multi-ticker technical screener system.

Features:
- Pivot point calculations
- Fibonacci retracements and extensions
- ATR-based stops and targets
- Moving averages and VWAP
- Best entry point identification
- Multi-symbol analysis capability
"""

import pandas as pd
import numpy as np
import yfinance as yf
import concurrent.futures as futures
from datetime import datetime
from pathlib import Path
import warnings
warnings.filterwarnings('ignore')

class TechnicalScreener:
    """TRS - Technical Resistance Support Analysis"""

    def __init__(self, period="6mo", cache_dir=".cache"):
        self.period = period
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(exist_ok=True)
        self.max_retries = 3
        self.retry_sleep = 1.5

    def _download_data(self, symbol):
        """Download stock data with retry logic and caching"""
        cache_file = self.cache_dir / f"{symbol}_{self.period}.csv"

        # Try cache first
        if cache_file.exists():
            try:
                df = pd.read_csv(cache_file, parse_dates=['date'])
                if not df.empty:
                    return self._clean_data(df)
            except Exception:
                pass  # Cache corrupted, will re-download

        # Download from yfinance
        for attempt in range(self.max_retries):
            try:
                ticker = yf.Ticker(symbol)
                df = ticker.history(period=self.period)

                if not df.empty:
                    df = df.reset_index()
                    df.to_csv(cache_file, index=False)
                    return self._clean_data(df)

            except Exception as e:
                if attempt == self.max_retries - 1:
                    print(f"❌ Failed to download {symbol}: {e}")
                    return None

        return None

    def _clean_data(self, df):
        """Clean and standardize data format"""
        df = df.copy()
        df.columns = [col.lower().replace(' ', '_') for col in df.columns]

        # Ensure we have a date column
        if 'date' not in df.columns:
            if 'datetime' in df.columns:
                df = df.rename(columns={'datetime': 'date'})
            elif df.index.name == 'Date':
                df = df.reset_index().rename(columns={'Date': 'date'})

        df['date'] = pd.to_datetime(df['date'])
        return df.sort_values('date').reset_index(drop=True)

    def calculate_levels(self, df):
        """Calculate support and resistance levels"""
        if df is None or len(df) < 20:
            return {}

        latest = df.iloc[-1]
        close = latest['close']

        # Get 20-day high/low range
        hi20 = df['high'].tail(20).max()
        lo20 = df['low'].tail(20).min()
        range_20 = hi20 - lo20

        # Calculate ATR(14)
        tr1 = df['high'] - df['low']
        tr2 = (df['high'] - df['close'].shift(1)).abs()
        tr3 = (df['low'] - df['close'].shift(1)).abs()
        tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
        atr = tr.rolling(14).mean().iloc[-1]

        levels = {}

        # Pivot Points
        if len(df) > 1:
            prev = df.iloc[-2]
            pp = (prev['high'] + prev['low'] + prev['close']) / 3.0
            levels.update({
                'pivot_point': round(pp, 2),
                'support1': round(2*pp - prev['high'], 2),
                'support2': round(pp - (prev['high'] - prev['low']), 2),
                'resistance1': round(2*pp - prev['low'], 2),
                'resistance2': round(pp + (prev['high'] - prev['low']), 2)
            })

        # Fibonacci Levels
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

        # Moving Averages
        if len(df) >= 20:
            levels['sma_20'] = round(df['close'].rolling(20).mean().iloc[-1], 2)
            levels['ema_20'] = round(df['close'].ewm(span=20).mean().iloc[-1], 2)
        if len(df) >= 50:
            levels['sma_50'] = round(df['close'].rolling(50).mean().iloc[-1], 2)

        # VWAP
        if 'volume' in df.columns and not df['volume'].isna().all():
            cumulative_volume = df['volume'].cumsum()
            cumulative_price_volume = (df['close'] * df['volume']).cumsum()
            levels['vwap'] = round(cumulative_price_volume.iloc[-1] / cumulative_volume.iloc[-1], 2)

        # Best Entry Points
        supports = [v for v in levels.values() if isinstance(v, (int, float)) and v < close]
        resistances = [v for v in levels.values() if isinstance(v, (int, float)) and v > close]

        if supports:
            best_long = max([s for s in supports if s >= close*0.98] or supports)
            levels['best_long_entry'] = round(best_long, 2)

        if resistances:
            best_short = min([r for r in resistances if r <= close*1.02] or resistances)
            levels['best_short_entry'] = round(best_short, 2)

        return levels

    def get_market_view(self, df):
        """Analyze market trend and momentum"""
        if df is None or len(df) < 50:
            return {'trend': 'Unknown', 'rsi': 'N/A'}

        close = df['close'].iloc[-1]
        sma20 = df['close'].rolling(20).mean().iloc[-1]
        sma50 = df['close'].rolling(50).mean().iloc[-1] if len(df) >= 50 else close

        # Calculate RSI
        delta = df['close'].diff()
        gain = delta.clip(lower=0).rolling(14).mean()
        loss = (-delta.clip(upper=0)).rolling(14).mean()
        rs = gain / loss
        rsi = (100 - 100/(1 + rs)).iloc[-1]

        # Determine trend
        if close > sma20 > sma50:
            trend = "Strong Uptrend"
        elif close < sma20 < sma50:
            trend = "Strong Downtrend"
        elif close > sma20:
            trend = "Uptrend"
        elif close < sma20:
            trend = "Downtrend"
        else:
            trend = "Sideways"

        return {
            'trend': trend,
            'rsi': f"{rsi:.1f}",
            'rsi_value': rsi
        }

    def analyze_symbol(self, symbol):
        """Complete analysis for a single symbol"""
        try:
            print(f"📊 Analyzing {symbol}...")

            # Download data
            df = self._download_data(symbol)
            if df is None or len(df) < 20:
                print(f"❌ Insufficient data for {symbol}")
                return None

            # Calculate levels and market view
            levels = self.calculate_levels(df)
            market_view = self.get_market_view(df)

            return {
                'symbol': symbol,
                'data': df,
                'levels': levels,
                'market_view': market_view,
                'current_price': df['close'].iloc[-1],
                'date': df['date'].iloc[-1]
            }

        except Exception as e:
            print(f"❌ Error analyzing {symbol}: {e}")
            return None

    def screen_multiple(self, symbols):
        """Screen multiple symbols in parallel"""
        print(f"\n🔍 SCREENING {len(symbols)} SYMBOLS")
        print("="*50)

        results = []

        # Use thread pool for parallel processing
        with futures.ThreadPoolExecutor(max_workers=min(8, len(symbols))) as executor:
            future_to_symbol = {executor.submit(self.analyze_symbol, symbol): symbol for symbol in symbols}

            for future in futures.as_completed(future_to_symbol):
                result = future.result()
                if result:
                    results.append(result)

        print(f"\n✅ Successfully analyzed {len(results)}/{len(symbols)} symbols")
        return results

    def format_analysis_table(self, result):
        """Format analysis results in a readable table"""
        symbol = result['symbol']
        price = result['current_price']
        date = result['date'].strftime('%Y-%m-%d')
        levels = result['levels']
        mv = result['market_view']

        lines = [
            f"\n{'─'*60}",
            f"📈 {symbol} (₹{price:,.2f}) - {date}",
            f"{'─'*60}",
            f"Trend: {mv['trend']:<15} | RSI: {mv['rsi']}"
        ]

        # Support levels
        supports = [(k, v) for k, v in levels.items() 
                   if isinstance(v, (int, float)) and v < price and 
                   any(word in k.lower() for word in ['support', 'fib', 'sma', 'ema', 'long_entry'])]

        if supports:
            lines.append("\n📉 Support Levels:")
            for name, level in sorted(supports, key=lambda x: x[1], reverse=True):
                distance = (price - level) / price * 100
                lines.append(f"  {name.replace('_', ' ').title():<15} ₹{level:>8,.2f} (↓{distance:4.1f}%)")

        # Resistance levels
        resistances = [(k, v) for k, v in levels.items() 
                      if isinstance(v, (int, float)) and v > price and 
                      any(word in k.lower() for word in ['resistance', 'target', 'ext', 'short_entry'])]

        if resistances:
            lines.append("\n📈 Resistance/Target Levels:")
            for name, level in sorted(resistances, key=lambda x: x[1]):
                distance = (level - price) / price * 100
                lines.append(f"  {name.replace('_', ' ').title():<15} ₹{level:>8,.2f} (↑{distance:4.1f}%)")

        # Risk management
        if 'atr_stop_long' in levels:
            stop_loss = levels['atr_stop_long']
            risk_pct = (price - stop_loss) / price * 100
            lines.extend([
                "\n⚠️ Risk Management:",
                f"  Stop Loss (Long): ₹{stop_loss:.2f} (↓{risk_pct:.1f}%)"
            ])

            if 'best_long_entry' in levels:
                entry = levels['best_long_entry']
                entry_discount = (price - entry) / price * 100
                lines.append(f"  Best Entry: ₹{entry:.2f} (↓{entry_discount:.1f}%)")

        return "\n".join(lines)

    def print_screening_results(self, results):
        """Print comprehensive screening results"""
        if not results:
            print("❌ No results to display")
            return

        # Sort by current trend strength
        def trend_score(result):
            trend = result['market_view']['trend']
            scores = {
                'Strong Uptrend': 5,
                'Uptrend': 3,
                'Sideways': 1,
                'Downtrend': -3,
                'Strong Downtrend': -5
            }
            return scores.get(trend, 0)

        sorted_results = sorted(results, key=trend_score, reverse=True)

        # Print individual analyses
        for result in sorted_results:
            print(self.format_analysis_table(result))

        # Summary table
        print(f"\n\n📊 SCREENING SUMMARY")
        print("="*80)
        print(f"{'Symbol':<10} {'Price':<10} {'Trend':<15} {'RSI':<6} {'Risk%':<8} {'Reward%':<8}")
        print("-"*80)

        for result in sorted_results:
            symbol = result['symbol']
            price = result['current_price']
            trend = result['market_view']['trend'][:14]
            rsi = result['market_view']['rsi']

            # Calculate risk/reward
            levels = result['levels']
            risk_pct = 0
            reward_pct = 0

            if 'atr_stop_long' in levels:
                risk_pct = (price - levels['atr_stop_long']) / price * 100
            if 'atr_target1_long' in levels:
                reward_pct = (levels['atr_target1_long'] - price) / price * 100

            print(f"{symbol:<10} ₹{price:<9.2f} {trend:<15} {rsi:<6} {risk_pct:<7.1f} {reward_pct:<7.1f}")

def main():
    """Interactive TRS screening"""
    print("🎯 TRS - TECHNICAL RESISTANCE SUPPORT SCREENER")
    print("="*60)

    # Get symbols from user
    symbols_input = input("Enter symbols (space/comma separated, e.g. RELIANCE.NS TCS.NS AAPL): ")
    if not symbols_input.strip():
        print("No symbols entered.")
        return

    # Parse symbols
    import re
    symbols = re.split(r'[,\s]+', symbols_input.strip().upper())
    symbols = [s for s in symbols if s]  # Remove empty strings

    if not symbols:
        print("No valid symbols found.")
        return

    # Initialize screener
    screener = TechnicalScreener()

    # Perform analysis
    results = screener.screen_multiple(symbols)

    if results:
        screener.print_screening_results(results)
    else:
        print("❌ No successful analyses")

if __name__ == "__main__":
    main()
