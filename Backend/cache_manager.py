# cache_manager.py
# Smart caching system for QuantFusion Backend
# Reduces redundant API calls and calculations

import json
import time
import threading
from pathlib import Path
from datetime import datetime
from typing import Optional, Dict, Any

class CacheManager:
    """
    Multi-tier caching system with configurable TTL.
    Thread-safe implementation for concurrent requests.
    """
    
    def __init__(self, cache_dir='.cache'):
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(exist_ok=True)
        self.memory_cache = {}  # In-memory cache for frequently accessed items
        self.lock = threading.Lock()
        
        # TTL configuration (in seconds)
        self.ttl_config = {
            'price': 60,              # 1 min - prices update constantly
            'quick_signal': 300,      # 5 min - technical signals stable
            'full_analysis': 600,     # 10 min - detailed analysis
            'sentiment': 900,         # 15 min - news doesn't change often
            'top_traded': 120,        # 2 min - trending stocks
            'watchlist': 300,         # 5 min - multiple stocks
            'historical': 86400       # 24 hours - OHLCV data
        }
    
    def get_ttl(self, cache_type: str) -> int:
        """Get TTL for cache type"""
        return self.ttl_config.get(cache_type, 300)
    
    def get(self, key: str, cache_type: str = 'quick_signal') -> Optional[Dict]:
        """
        Get cached data if fresh, otherwise None.
        Checks memory cache first, then disk.
        """
        with self.lock:
            # Check memory cache first (faster)
            if key in self.memory_cache:
                entry = self.memory_cache[key]
                if time.time() - entry['timestamp'] < self.get_ttl(cache_type):
                    return entry['data']
                else:
                    # Expired, remove from memory
                    del self.memory_cache[key]
            
            # Check disk cache
            cache_file = self.cache_dir / f"{key}_{cache_type}.json"
            if not cache_file.exists():
                return None
            
            # Check if stale
            age = time.time() - cache_file.stat().st_mtime
            if age > self.get_ttl(cache_type):
                return None  # Stale data
            
            try:
                with open(cache_file, 'r') as f:
                    data = json.load(f)
                    # Promote to memory cache
                    self.memory_cache[key] = {
                        'data': data,
                        'timestamp': time.time()
                    }
                    return data
            except Exception:
                return None
    
    def set(self, key: str, value: Dict, cache_type: str = 'quick_signal') -> bool:
        """Store data in cache (both memory and disk)"""
        with self.lock:
            try:
                # Store in memory
                self.memory_cache[key] = {
                    'data': value,
                    'timestamp': time.time()
                }
                
                # Store on disk
                cache_file = self.cache_dir / f"{key}_{cache_type}.json"
                with open(cache_file, 'w') as f:
                    json.dump(value, f, default=str)
                
                return True
            except Exception as e:
                print(f"Cache write error: {e}")
                return False
    
    def invalidate(self, key: str, cache_type: str = 'quick_signal') -> bool:
        """Manually invalidate cache entry"""
        with self.lock:
            # Remove from memory
            if key in self.memory_cache:
                del self.memory_cache[key]
            
            # Remove from disk
            cache_file = self.cache_dir / f"{key}_{cache_type}.json"
            try:
                cache_file.unlink()
                return True
            except Exception:
                return False
    
    def should_refresh(self, symbol: str, old_price: float, new_price: float,
                      threshold: float = 0.5) -> bool:
        """
        Determine if cache should be refreshed based on price change.
        Only invalidate if price moved more than threshold %.
        """
        if old_price == 0:
            return True
        
        pct_change = abs((new_price - old_price) / old_price * 100)
        return pct_change > threshold
    
    def get_stats(self) -> Dict[str, Any]:
        """Return cache statistics"""
        total_entries = len(self.memory_cache)
        total_size = sum(f.stat().st_size for f in self.cache_dir.glob('*.json')) / 1024  # KB
        
        return {
            'memory_entries': total_entries,
            'disk_size_kb': round(total_size, 2),
            'ttl_config': self.ttl_config
        }
    
    def clear_expired(self) -> int:
        """Remove all expired cache entries"""
        removed = 0
        for cache_file in self.cache_dir.glob('*.json'):
            age = time.time() - cache_file.stat().st_mtime
            # Extract cache_type from filename
            cache_type = cache_file.stem.split('_')[-1]
            
            if age > self.get_ttl(cache_type):
                try:
                    cache_file.unlink()
                    removed += 1
                except Exception:
                    pass
        
        return removed


# Performance monitoring
class PerformanceMonitor:
    """Track API and cache performance metrics"""
    
    def __init__(self):
        self.metrics = {
            'api_calls': 0,
            'cache_hits': 0,
            'cache_misses': 0,
            'response_times': []
        }
        self.lock = threading.Lock()
    
    def record_api_call(self):
        with self.lock:
            self.metrics['api_calls'] += 1
    
    def record_cache_hit(self):
        with self.lock:
            self.metrics['cache_hits'] += 1
    
    def record_cache_miss(self):
        with self.lock:
            self.metrics['cache_misses'] += 1
    
    def record_response_time(self, duration_ms: float):
        with self.lock:
            self.metrics['response_times'].append(duration_ms)
            # Keep only last 100 measurements
            if len(self.metrics['response_times']) > 100:
                self.metrics['response_times'] = self.metrics['response_times'][-100:]
    
    def get_stats(self) -> Dict[str, Any]:
        with self.lock:
            total_requests = self.metrics['cache_hits'] + self.metrics['cache_misses']
            hit_rate = (self.metrics['cache_hits'] / total_requests * 100) if total_requests > 0 else 0
            avg_response = sum(self.metrics['response_times']) / len(self.metrics['response_times']) if self.metrics['response_times'] else 0
            
            return {
                'total_api_calls': self.metrics['api_calls'],
                'cache_hits': self.metrics['cache_hits'],
                'cache_misses': self.metrics['cache_misses'],
                'hit_rate_percent': round(hit_rate, 2),
                'avg_response_time_ms': round(avg_response, 2),
                'total_requests': total_requests
            }


# Global instances
cache = CacheManager()
monitor = PerformanceMonitor()
