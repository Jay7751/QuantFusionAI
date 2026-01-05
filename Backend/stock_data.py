import yfinance as yf
import pandas as pd
from typing import Tuple, Optional, List
import os
import time
import json

# Common exchange suffixes supported by Yahoo Finance
COMMON_SUFFIXES: List[str] = [
    '.NS',  # NSE India
    '.BO',  # BSE India
    '.L',   # London
    '.TO',  # Toronto
    '.AX',  # Australia
    '.DE',  # Germany (Xetra)
    '.PA',  # Paris
    '.T',   # Tokyo
    '.TW',  # Taiwan
    '.SI',  # Singapore
    '.HK',  # Hong Kong (varies, many tickers are numeric)
]

import threading

# Cache configuration
CACHE_TTL_SECONDS = 15 * 60
CACHE_DIR = os.path.join(os.path.dirname(__file__), ".cache")
os.makedirs(CACHE_DIR, exist_ok=True)

# Popular symbols to prewarm
POPULAR_SYMBOLS: List[str] = [
    'AAPL', 'MSFT', 'GOOGL', 'AMZN', 'TSLA',
    'RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'SBIN.NS'
]

def _safe_symbol(symbol: str) -> str:
    return symbol.replace('/', '_').replace(':', '_').upper()

def _data_cache_path(symbol: str, period: str) -> str:
    return os.path.join(CACHE_DIR, f"data_{_safe_symbol(symbol)}_{period}.csv")

def _info_cache_path(symbol: str) -> str:
    return os.path.join(CACHE_DIR, f"info_{_safe_symbol(symbol)}.json")

def _is_fresh(path: str, ttl_seconds: int = CACHE_TTL_SECONDS) -> bool:
    try:
        if not os.path.exists(path):
            return False
        mtime = os.path.getmtime(path)
        return (time.time() - mtime) < ttl_seconds
    except Exception:
        return False

def _update_cache_background(symbol: str, period: str):
    """Update cache in background thread"""
    try:
        normalized, attempts = normalize_symbol(symbol.upper())
        stock = yf.Ticker(normalized)
        df = stock.history(period=period)
        
        if df is None or df.empty:
            return

        # Clean and standardize
        df = df.reset_index()
        df.columns = [col.lower().replace(' ', '_') for col in df.columns]
        
        if 'date' not in df.columns and 'datetime' in df.columns:
            df = df.rename(columns={'datetime': 'date'})
            
        df['date'] = pd.to_datetime(df['date']).dt.tz_localize(None)
        
        cache_path = _data_cache_path(symbol, period)
        df.to_csv(cache_path, index=False)
        print(f"✅ Background update complete for {symbol} ({period})")
    except Exception as e:
        print(f"❌ Background update failed for {symbol}: {e}")

def _update_info_cache_background(symbol: str):
    """Update info cache in background"""
    try:
        normalized, _ = normalize_symbol(symbol.upper())
        stock = yf.Ticker(normalized)
        info = getattr(stock, 'info', {}) or {}
        
        data = {
            'symbol': normalized,
            'name': info.get('longName', normalized),
            'sector': info.get('sector', 'Unknown'),
            'current_price': info.get('currentPrice', 0),
            'market_cap': info.get('marketCap', 0),
            'volume': info.get('volume', 0),
            'high52': info.get('fiftyTwoWeekHigh', 0),
            'low52': info.get('fiftyTwoWeekLow', 0),
            'description': info.get('longBusinessSummary', 'No description available.')
        }
        
        cache_path = _info_cache_path(symbol)
        with open(cache_path, 'w', encoding='utf-8') as f:
            json.dump(data, f)
        print(f"✅ Background info update complete for {symbol}")
    except Exception as e:
        print(f"❌ Background info update failed for {symbol}: {e}")

def normalize_symbol(symbol: str) -> Tuple[str, List[str]]:
    """
    Try to normalize a raw symbol to a valid Yahoo Finance ticker.
    Returns the chosen ticker and a list of variants that were attempted.
    """
    attempts = [symbol]
    try:
        # 1. Try exact match first
        # If symbol already has a suffix, try it as-is first
        if '.' in symbol:
            df_try = yf.Ticker(symbol).history(period='1mo')
            if df_try is not None and not df_try.empty:
                return symbol, attempts
            
            # If failed, try stripping suffix (e.g. AAPL.NS -> AAPL)
            base_symbol = symbol.split('.')[0]
            attempts.append(base_symbol)
            df_try = yf.Ticker(base_symbol).history(period='1mo')
            if df_try is not None and not df_try.empty:
                return base_symbol, attempts
                
        # 2. Try raw symbol (US stocks)
        df_try = yf.Ticker(symbol).history(period='1mo')
        if df_try is not None and not df_try.empty:
            return symbol, attempts
        
        # 3. Try common international suffixes
        for sfx in COMMON_SUFFIXES:
            candidate = f"{symbol}{sfx}"
            attempts.append(candidate)
            df_try = yf.Ticker(candidate).history(period='1mo')
            if df_try is not None and not df_try.empty:
                return candidate, attempts
        
        # Fallback: return original symbol
        return symbol, attempts
    except Exception:
        # In case of unexpected errors, return original
        return symbol, attempts

def fetch_stock_data(symbol, period="1y"):
    """
    Fetch stock data with error handling and symbol normalization.
    Implements Stale-While-Revalidate caching.
    """
    try:
        cache_path = _data_cache_path(symbol, period)
        
        # Check if cache exists
        if os.path.exists(cache_path):
            try:
                df = pd.read_csv(cache_path)
                df['date'] = pd.to_datetime(df['date']).dt.tz_localize(None)
                
                # If cache is stale, trigger background update
                if not _is_fresh(cache_path):
                    print(f"🔄 Cache stale for {symbol}, triggering background update...")
                    threading.Thread(target=_update_cache_background, args=(symbol, period), daemon=True).start()
                
                return df, None
            except Exception:
                # If reading cache fails, proceed to fetch
                pass
        
        # No cache or read error, fetch synchronously (blocking)
        normalized, attempts = normalize_symbol(symbol.upper())
        stock = yf.Ticker(normalized)
        df = stock.history(period=period)
        
        if df is None or df.empty:
            return None, f"No data for {symbol}. Tried: {', '.join(attempts)}"
            
        # Clean and standardize
        df = df.reset_index()
        df.columns = [col.lower().replace(' ', '_') for col in df.columns]
        
        # Rename Date/Datetime
        if 'date' not in df.columns and 'datetime' in df.columns:
            df = df.rename(columns={'datetime': 'date'})
            
        # Ensure date is datetime and timezone-naive
        df['date'] = pd.to_datetime(df['date']).dt.tz_localize(None)
        
        try:
            df.to_csv(cache_path, index=False)
        except Exception:
            pass
        
        return df, None
        
    except Exception as e:
        return None, str(e)

def get_stock_info(symbol):
    """
    Get basic stock information.
    Implements Stale-While-Revalidate caching.
    """
    try:
        info_cache = _info_cache_path(symbol)
        
        if os.path.exists(info_cache):
            try:
                with open(info_cache, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                
                # If cache is stale, trigger background update
                if not _is_fresh(info_cache):
                    print(f"🔄 Info cache stale for {symbol}, triggering background update...")
                    threading.Thread(target=_update_info_cache_background, args=(symbol,), daemon=True).start()
                
                return data
            except Exception:
                pass
        
        normalized, _ = normalize_symbol(symbol.upper())
        stock = yf.Ticker(normalized)
        info = getattr(stock, 'info', {}) or {}

        data = {
            'symbol': normalized,
            'name': info.get('longName', normalized),
            'sector': info.get('sector', 'Unknown'),
            'current_price': info.get('currentPrice', 0),
            'market_cap': info.get('marketCap', 0),
            'volume': info.get('volume', 0),
            'high52': info.get('fiftyTwoWeekHigh', 0),
            'low52': info.get('fiftyTwoWeekLow', 0),
            'description': info.get('longBusinessSummary', 'No description available.')
        }
        try:
            with open(info_cache, 'w', encoding='utf-8') as f:
                json.dump(data, f)
        except Exception:
            pass
        return data
    except Exception:
        return {'symbol': symbol, 'name': symbol}

def warm_popular_cache(period: str = "1y"):
    """
    Prewarm cache for popular symbols in background.
    """
    try:
        import threading
        def _worker():
            for sym in POPULAR_SYMBOLS:
                try:
                    fetch_stock_data(sym, period=period)
                    get_stock_info(sym)
                except Exception:
                    continue
        threading.Thread(target=_worker, daemon=True).start()
    except Exception:
        pass
