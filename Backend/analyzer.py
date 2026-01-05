from stock_data import fetch_stock_data, get_stock_info, warm_popular_cache
from technical_analysis import TechnicalAnalyzer
from trs_screener import TechnicalScreener
from sentiment_analysis import SentimentAnalyzer

class StockAnalyzerService:
    def __init__(self):
        self.technical = TechnicalAnalyzer()
        self.screener = TechnicalScreener()
        self.sentiment = SentimentAnalyzer()
        try:
            warm_popular_cache(period="1y")
        except Exception:
            pass

    def analyze_stock(self, symbol, period="1y"):
        """
        Perform complete analysis on a stock: Technical, Screener (Levels), and Sentiment.
        """
        # 1. Fetch Data
        df, error = fetch_stock_data(symbol, period)
        if df is None:
            return {'error': error}
            
        stock_info = get_stock_info(symbol)
        
        # 2. Technical Analysis
        df_tech = self.technical.calculate_indicators(df)
        if df_tech is not None and not df_tech.empty:
            latest = df_tech.iloc[-1]
            tech_score, tech_signal, tech_breakdown = self.technical.calculate_score(latest)
            tech_recommendation = self.technical.get_recommendation(tech_signal, tech_score)
        else:
            tech_score, tech_signal, tech_breakdown, tech_recommendation = 0, "UNKNOWN", {}, "Insufficient data"

        # 3. Screener / Levels
        levels = self.screener.calculate_levels(df)
        market_view = self.screener.get_market_view(df)

        # 4. Sentiment Analysis
        sentiment_analysis = self.sentiment.get_analysis(symbol)

        # 5. Construct Response
        return {
            'symbol': symbol,
            'info': stock_info,
            'price': {
                'current': stock_info.get('current_price', latest['close'] if df_tech is not None else 0),
                'change': latest['close'] - df.iloc[-2]['close'] if len(df) > 1 else 0,
                'change_percent': ((latest['close'] - df.iloc[-2]['close']) / df.iloc[-2]['close'] * 100) if len(df) > 1 else 0
            },
            'technical': {
                'score': tech_score,
                'signal': tech_signal,
                'breakdown': tech_breakdown,
                'recommendation': tech_recommendation,
                'market_view': market_view,
                'indicators': {
                    'rsi': round(latest.get('rsi_14', 0), 2),
                    'sma50': round(latest.get('sma_50', 0), 2),
                    'sma200': round(latest.get('sma_200', 0), 2),
                    'atr': round(latest.get('atr_14', 0), 2),
                    'vwap': round(latest.get('vwap', 0), 2) if 'vwap' in latest else None
                }
            },
            'levels': levels,
            'sentiment': sentiment_analysis
        }
    
    def get_historical_data(self, symbol, period="1y"):
        df, error = fetch_stock_data(symbol, period)
        if df is None:
            return {'error': error}
        
        # Convert to list of dicts for JSON response
        # Keep only necessary columns for chart
        return df[['date', 'open', 'high', 'low', 'close', 'volume']].to_dict(orient='records')

    def get_watchlist_summary(self, symbols):
        """
        Fast fetch for watchlist using bulk download and simplified analysis.
        Skips sentiment analysis and deep screening for performance.
        """
        if not symbols:
            return []

        # Normalize symbols (add .NS for Indian stocks if missing)
        normalized_symbols = []
        original_map = {} # Map normalized -> original to return what user expects? 
        # Actually, best to return the normalized one or keep consistent.
        # The frontend seems to use what's returned.
        
        indian_stocks = ['RELIANCE', 'TCS', 'INFY', 'HDFCBANK', 'ICICIBANK', 
                         'SBIN', 'ITC', 'HINDUNILVR', 'BHARTIARTL', 'KOTAKBANK',
                         'WIPRO', 'LT', 'AXISBANK', 'MARUTI', 'TITAN', 'ULTRACEMCO',
                         'ASIANPAINT', 'SUNPHARMA', 'BAJFINANCE', 'TATAMOTORS']

        for s in symbols:
            s_upper = s.upper()
            if not any(s_upper.endswith(suffix) for suffix in ['.NS', '.BO', '.NYSE', '.NASDAQ', '.L']):
                if s_upper in indian_stocks:
                    norm = s_upper + '.NS'
                else:
                    norm = s_upper # Try as is (e.g. US stocks)
            else:
                norm = s_upper
            
            normalized_symbols.append(norm)
            original_map[norm] = s # Keep track of original request

        unique_symbols = list(set(normalized_symbols))
        
        # Bulk download data (much faster than loop)
        # Using 3mo data to ensure enough for SMA50 and basic trend
        try:
            data = yf.download(unique_symbols, period="3mo", group_by='ticker', threads=True, progress=False)
        except Exception as e:
            print(f"Bulk download failed: {e}")
            return []

        results = []
        
        for symbol in unique_symbols:
            try:
                # Handle MultiIndex or Single Index based on number of symbols
                if len(unique_symbols) > 1:
                    try:
                        df = data[symbol].copy()
                    except KeyError:
                        continue
                else:
                    df = data.copy()

                # Check if empty
                if df.empty:
                    continue
                    
                # Clean columns
                df.columns = [col.lower().replace(' ', '_') for col in df.columns]
                
                # Basic calculations
                if len(df) < 2:
                    continue
                    
                latest = df.iloc[-1]
                prev = df.iloc[-2]
                
                price = float(latest['close'])
                prev_price = float(prev['close'])
                change = price - prev_price
                change_percent = (change / prev_price * 100) if prev_price != 0 else 0
                
                # Fast Technical Signal (Simplified)
                close_prices = df['close']
                sma50 = close_prices.rolling(window=50).mean().iloc[-1]
                sma20 = close_prices.rolling(window=20).mean().iloc[-1]
                
                signal = 'hold'
                if pd.notna(sma20) and pd.notna(sma50):
                    if price > sma20 > sma50:
                        signal = 'buy'
                    elif price < sma20 < sma50:
                        signal = 'sell'
                
                if signal == 'hold':
                    if change_percent > 1.5:
                        signal = 'buy'
                    elif change_percent < -1.5:
                        signal = 'sell'

                # Use original symbol name if possible, or normalized
                display_symbol = original_map.get(symbol, symbol)
                
                results.append({
                    'symbol': display_symbol, 
                    'name': display_symbol,
                    'price': price,
                    'change': change,
                    'changePercent': change_percent,
                    'signal': signal
                })
                
            except Exception as e:
                print(f"Error processing {symbol}: {e}")
                continue
                
        return results

