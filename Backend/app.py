from flask import Flask, jsonify, request
from flask_cors import CORS
import logging
from analyzer import StockAnalyzerService
from stock_data import get_stock_info, fetch_stock_data, normalize_symbol
import os
import json
import uuid
import time
import hashlib
import hmac
import base64
from threading import Lock
from typing import Optional, Dict

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
# Enable CORS for frontend at http://localhost:8080 with common headers/methods
CORS(
    app,
    resources={r"/api/*": {"origins": ["http://localhost:8080", "http://localhost:5173"]}},
    supports_credentials=True,
    methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Requested-With"]
)

# Initialize Service
analyzer_service = StockAnalyzerService()

# ---------------- Auth (data.json as DB) ----------------
DB_PATH = os.path.join(os.path.dirname(__file__), 'data.json')
_db_lock = Lock()
_auth_secret = os.environ.get('AUTH_SECRET', os.urandom(32))

ALLOWED_ORIGINS = {"http://localhost:8080", "http://localhost:5173"}

@app.after_request
def add_cors_headers(response):
    origin = request.headers.get('Origin')
    if origin in ALLOWED_ORIGINS:
        response.headers['Access-Control-Allow-Origin'] = origin
        response.headers['Access-Control-Allow-Credentials'] = 'true'
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Requested-With'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'
    return response

# ---------- JWT helpers (no external libs) ----------
def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')

def _b64url_json(obj: Dict) -> str:
    return _b64url(json.dumps(obj, separators=(',', ':')).encode('utf-8'))

def _jwt_sign(msg: bytes) -> str:
    sig = hmac.new(_auth_secret, msg, hashlib.sha256).digest()
    return _b64url(sig)

def _generate_jwt(user: Dict, expires_in: int = 24 * 3600) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    now = int(time.time())
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "name": user["name"],
        "iat": now,
        "exp": now + expires_in
    }
    header_b64 = _b64url_json(header)
    payload_b64 = _b64url_json(payload)
    msg = f"{header_b64}.{payload_b64}".encode('utf-8')
    signature = _jwt_sign(msg)
    return f"{header_b64}.{payload_b64}.{signature}"

def _verify_jwt(token: str) -> Optional[Dict]:
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        header_b64, payload_b64, signature = parts
        msg = f"{header_b64}.{payload_b64}".encode('utf-8')
        expected_sig = _jwt_sign(msg)
        if not hmac.compare_digest(signature, expected_sig):
            return None
        # decode payload
        # add padding for base64
        def _pad(s: str) -> str:
            return s + '=' * (-len(s) % 4)
        payload_json = base64.urlsafe_b64decode(_pad(payload_b64)).decode('utf-8')
        payload = json.loads(payload_json)
        if int(time.time()) > int(payload.get("exp", 0)):
            return None
        return payload
    except Exception:
        return None

def _read_db():
    try:
        if not os.path.exists(DB_PATH):
            with open(DB_PATH, 'w', encoding='utf-8') as f:
                json.dump({'users': []}, f)
        with open(DB_PATH, 'r', encoding='utf-8') as f:
            content = f.read().strip()
            if not content:
                return {'users': []}
            return json.loads(content)
    except Exception:
        return {'users': []}

from datetime import datetime

def _write_db(data):
    try:
        with _db_lock:
            with open(DB_PATH, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=4)
    except Exception as e:
        logger.error(f"Error writing to DB: {e}")

def _hash_password(password: str, salt: bytes) -> str:
    dk = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, 100_000)
    return dk.hex()

def _generate_token(user_id: str) -> str:
    ts = str(int(time.time()))
    msg = f"{user_id}:{ts}".encode('utf-8')
    sig = hmac.new(_auth_secret, msg, hashlib.sha256).digest()
    return base64.urlsafe_b64encode(msg + b":" + sig).decode('utf-8')

def _find_user(users, email=None, name=None):
    email_l = (email or "").lower()
    name_l = (name or "").lower()
    for u in users:
        if email and u.get('email', '').lower() == email_l:
            return u
        if name and u.get('name', '').lower() == name_l:
            return u
    return None

@app.route('/api/auth/signup', methods=['POST'])
def auth_signup():
    try:
        payload = request.get_json(force=True) or {}
        name = (payload.get('name') or '').strip()
        email = (payload.get('email') or '').strip().lower()
        password = payload.get('password') or ''

        if not name or not email or not password:
            return jsonify({'error': 'Missing required fields'}), 400
        if '@' not in email:
            return jsonify({'error': 'Invalid email'}), 400
        if len(password) < 6:
            return jsonify({'error': 'Password too short'}), 400

        db = _read_db()
        users = db.get('users', [])
        if _find_user(users, email=email) or _find_user(users, name=name):
            return jsonify({'error': 'User already exists'}), 409

        salt = os.urandom(16)
        pwd_hash = _hash_password(password, salt)
        user = {
            'id': str(uuid.uuid4()),
            'name': name,
            'email': email,
            'password_hash': pwd_hash,
            'salt': salt.hex(),
            'created_at': int(time.time())
        }
        users.append(user)
        db['users'] = users
        _write_db(db)

        token = _generate_jwt(user)
        return jsonify({'user': {'id': user['id'], 'name': name, 'email': email}, 'token': token}), 201
    except Exception as e:
        logger.error(f"Signup error: {e}")
        return jsonify({'error': 'Signup failed'}), 500

@app.route('/api/auth/login', methods=['POST'])
def auth_login():
    try:
        payload = request.get_json(force=True) or {}
        email = (payload.get('email') or '').strip().lower()
        password = payload.get('password') or ''

        if not email or not password:
            return jsonify({'error': 'Missing email or password'}), 400

        db = _read_db()
        users = db.get('users', [])
        user = _find_user(users, email=email)
        if not user:
            return jsonify({'error': 'Invalid credentials'}), 401

        salt = bytes.fromhex(user.get('salt', ''))
        if not salt:
            return jsonify({'error': 'Invalid user record'}), 500
        pwd_hash = _hash_password(password, salt)
        if pwd_hash != user.get('password_hash'):
            return jsonify({'error': 'Invalid credentials'}), 401

        token = _generate_jwt(user)
        return jsonify({'user': {'id': user['id'], 'name': user['name'], 'email': user['email']}, 'token': token}), 200
    except Exception as e:
        logger.error(f"Login error: {e}")
        return jsonify({'error': 'Login failed'}), 500

@app.route('/api/auth/logout', methods=['POST'])
def auth_logout():
    return jsonify({'success': True}), 200

@app.route('/api/auth/profile', methods=['GET'])
def auth_profile():
    try:
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Unauthorized'}), 401
        token = auth_header.split(' ', 1)[1]
        payload = _verify_jwt(token)
        if not payload:
            return jsonify({'error': 'Unauthorized'}), 401
        user_id = payload.get('sub')
        db = _read_db()
        users = db.get('users', [])
        user = next((u for u in users if u.get('id') == user_id), None)
        if not user:
            return jsonify({'error': 'User not found'}), 404
        return jsonify({'user': {'id': user['id'], 'name': user['name'], 'email': user['email']}}), 200
    except Exception as e:
        logger.error(f"Profile error: {e}")
        return jsonify({'error': 'Profile failed'}), 500

@app.route('/api/watchlist', methods=['GET'])
def get_watchlist():
    try:
        # Auth check
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Unauthorized'}), 401
        token = auth_header.split(' ', 1)[1]
        user_data = _verify_jwt(token)
        if not user_data:
            return jsonify({'error': 'Unauthorized'}), 401
        
        user_id = user_data['sub']
        db = _read_db()
        users = db.get('users', [])
        user = next((u for u in users if u.get('id') == user_id), None)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
            
        watchlist_symbols = user.get('watchlist', [])
        
        # Optimized Fetch
        try:
            watchlist_data = analyzer_service.get_watchlist_summary(watchlist_symbols)
        except Exception as e:
             logger.error(f"Error in watchlist summary: {e}")
             watchlist_data = []

        # Ensure all user symbols are present (even if fetch failed)
        found_symbols = {item['symbol'].upper() for item in watchlist_data}
        for symbol in watchlist_symbols:
            if symbol.upper() not in found_symbols:
                 watchlist_data.append({
                    'symbol': symbol,
                    'name': symbol,
                    'price': 0,
                    'change': 0,
                    'changePercent': 0,
                    'signal': 'hold'
                })
        
        return jsonify(watchlist_data)

    except Exception as e:
        logger.error(f"Watchlist GET error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/watchlist', methods=['POST'])
def add_to_watchlist():
    try:
        # Auth check
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Unauthorized'}), 401
        token = auth_header.split(' ', 1)[1]
        user_data = _verify_jwt(token)
        if not user_data:
            return jsonify({'error': 'Unauthorized'}), 401
            
        payload = request.get_json(force=True)
        symbol = payload.get('symbol', '').upper()
        if not symbol:
            return jsonify({'error': 'Symbol required'}), 400
            
        user_id = user_data['sub']
        
        with _db_lock:
            db = _read_db()
            users = db.get('users', [])
            user_idx = next((i for i, u in enumerate(users) if u.get('id') == user_id), -1)
            
            if user_idx == -1:
                return jsonify({'error': 'User not found'}), 404
                
            user = users[user_idx]
            watchlist = user.get('watchlist', [])
            
            if symbol not in watchlist:
                watchlist.append(symbol)
                user['watchlist'] = watchlist
                users[user_idx] = user
                
                with open(DB_PATH, 'w', encoding='utf-8') as f:
                    json.dump(db, f)
                    
        return jsonify({'success': True, 'watchlist': watchlist, 'symbol': symbol})

    except Exception as e:
        logger.error(f"Watchlist POST error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/watchlist/<symbol>', methods=['DELETE'])
def remove_from_watchlist(symbol):
    try:
        # Auth check
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Unauthorized'}), 401
        token = auth_header.split(' ', 1)[1]
        user_data = _verify_jwt(token)
        if not user_data:
            return jsonify({'error': 'Unauthorized'}), 401
            
        symbol = symbol.upper()
        user_id = user_data['sub']
        
        with _db_lock:
             db = _read_db()
             users = db.get('users', [])
             user_idx = next((i for i, u in enumerate(users) if u.get('id') == user_id), -1)
            
             if user_idx == -1:
                return jsonify({'error': 'User not found'}), 404
                
             user = users[user_idx]
             watchlist = user.get('watchlist', [])
             
             if symbol in watchlist:
                 watchlist.remove(symbol)
                 user['watchlist'] = watchlist
                 users[user_idx] = user
                 
                 with open(DB_PATH, 'w', encoding='utf-8') as f:
                    json.dump(db, f)
                    
        return jsonify({'success': True, 'watchlist': watchlist})

    except Exception as e:
        logger.error(f"Watchlist DELETE error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'service': 'QuantFusion Backend'}), 200

@app.route('/api/stocks/search', methods=['GET'])
def search_stocks():
    query = request.args.get('q', '')
    if not query:
        return jsonify([])
    
    # Simple search simulation - in real app, query a DB or API
    # Here we just try to get info for the symbol if it looks like one
    try:
        info = get_stock_info(query.upper())
        return jsonify([info])
    except Exception as e:
        logger.error(f"Search error: {e}")
        return jsonify([])

@app.route('/api/stocks/<symbol>', methods=['GET'])
def get_stock_details(symbol):
    try:
        # Full analysis is expensive, but for "details" we might just want basic info + some data
        # For now, let's return the full analysis as it populates the dashboard
        result = analyzer_service.analyze_stock(symbol)
        if 'error' in result:
            return jsonify({'error': result['error']}), 404
            
        # Transform for frontend matching mockData structure if needed
        # Frontend expects: symbol, name, price, change, changePercent, etc.
        data = {
            'symbol': result['symbol'],
            'name': result['info'].get('name'),
            'price': result['price']['current'],
            'change': result['price']['change'],
            'changePercent': result['price']['change_percent'],
            'volume': result['info'].get('volume'),
            'marketCap': result['info'].get('market_cap'),
            'high52w': result['info'].get('high52'),
            'low52w': result['info'].get('low52'),
            'trend': result['technical']['market_view']['trend'].lower() if 'market_view' in result['technical'] else 'neutral',
            'marketBias': result['sentiment']['label'].lower() if 'label' in result['sentiment'] else 'neutral'
        }
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error in get_stock_details: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/stocks/<symbol>/price', methods=['GET'])
def get_stock_price(symbol):
    try:
        info = get_stock_info(symbol)
        return jsonify({'symbol': symbol, 'price': info.get('current_price')})
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/stocks/<symbol>/history', methods=['GET'])
def get_stock_history(symbol):
    period = request.args.get('period', '1y')
    # Map frontend periods to yfinance periods if needed
    # Frontend might send '1M', '1Y', etc. yfinance expects '1mo', '1y'
    period_map = {'1M': '1mo', '3M': '3mo', '6M': '6mo', '1Y': '1y', '5Y': '5y', 'ALL': 'max'}
    yf_period = period_map.get(period, period.lower())
    
    try:
        history = analyzer_service.get_historical_data(symbol, period=yf_period)
        if isinstance(history, dict) and 'error' in history:
             return jsonify(history), 404
        return jsonify(history)
    except Exception as e:
        logger.error(f"Error getting history: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/stocks/<symbol>/indicators', methods=['GET'])
def get_indicators(symbol):
    try:
        result = analyzer_service.analyze_stock(symbol)
        if 'error' in result:
             return jsonify(result), 404
             
        # Map to frontend interface TechnicalIndicators
        tech = result['technical']
        levels = result['levels']
        
        indicators = {
            'sma20': levels.get('sma_20') or 0,
            'sma50': levels.get('sma_50') or 0,
            'sma200': tech['indicators'].get('sma200') or 0,
            'ema20': levels.get('ema_20') or 0,
            'rsi': tech['indicators'].get('rsi') or 0,
            'atr': tech['indicators'].get('atr') or 0,
            'vwap': tech['indicators'].get('vwap') or 0,
            'pivotPoint': levels.get('pivot_point') or 0,
            'resistance1': levels.get('resistance1') or 0,
            'resistance2': levels.get('resistance2') or 0,
            'support1': levels.get('support1') or 0,
            'support2': levels.get('support2') or 0,
            'fibLevels': [
                {'level': '38.2%', 'value': levels.get('fib_38_2') or 0},
                {'level': '61.8%', 'value': levels.get('fib_61_8') or 0},
                {'level': '127.2%', 'value': levels.get('fib_ext_127') or 0}
            ]
        }
        return jsonify(indicators)
    except Exception as e:
        logger.error(f"Error getting indicators: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/signals/<symbol>', methods=['GET'])
def get_signals(symbol):
    try:
        result = analyzer_service.analyze_stock(symbol)
        if 'error' in result:
             return jsonify(result), 404
             
        tech = result['technical']
        
        # Map to frontend AISignal
        # confidence is heuristic based on score
        score = tech['score']
        confidence = min(abs(score) * 20 + 40, 95) # Simple mapping
        
        signal_data = {
            'signal': tech['signal'].lower(),
            'confidence': confidence,
            'explanation': tech['recommendation'],
            'featureImportance': [
                {'feature': k, 'importance': 0.8, 'direction': 'positive' if 'Above' in v or 'Buy' in v else 'negative'} 
                for k, v in tech['breakdown'].items()
            ],
            'timestamp': result.get('date', '') # We might need to add date to result
        }
        return jsonify(signal_data)
    except Exception as e:
        logger.error(f"Error getting signals: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/sentiment/<symbol>', methods=['GET'])
def get_sentiment(symbol):
    try:
        result = analyzer_service.analyze_stock(symbol)
        if 'error' in result:
             return jsonify(result), 404
             
        sent = result['sentiment']
        
        # Map to SentimentData
        data = {
            'overallScore': sent['overall_score'],
            'distribution': sent['distribution'],
            'stability': 'volatile' if sent['distribution']['neutral'] < 40 else 'stable', # heuristic
            'label': sent['label'],
            'recentNews': [
                {
                    'title': a['article']['title'],
                    'sentiment': a['sentiment'].get('ensemble_score', a['sentiment'].get('score', 0)),
                    'source': a['article']['publisher'],
                    'time': a['article']['published_at']
                } for a in sent.get('articles', [])
            ]
        }
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error getting sentiment: {e}")
        return jsonify({'error': str(e)}), 500
@app.route('/api/sentiment/<symbol>/news', methods=['GET'])
def get_sentiment_news(symbol):
    try:
        # Try to get from cache first via get_analysis
        analysis = analyzer_service.sentiment.get_analysis(symbol)
        if analysis and 'articles' in analysis:
            # Extract original article objects from analysis result
            articles = [item['article'] for item in analysis['articles']]
            return jsonify(articles)
            
        articles = analyzer_service.sentiment.fetch_news(symbol)
        return jsonify(articles)
    except Exception as e:
        logger.error(f"Error getting sentiment news: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/risk/<symbol>', methods=['GET'])
def get_risk(symbol):
    try:
        result = analyzer_service.analyze_stock(symbol)
        if 'error' in result:
             return jsonify(result), 404
             
        levels = result['levels']
        price = result['price']['current']
        
        # Calculate some risk metrics
        stop_loss = levels.get('atr_stop_long', price * 0.95)
        target = levels.get('atr_target1_long', price * 1.05)
        risk = price - stop_loss
        reward = target - price
        rr_ratio = reward / risk if risk > 0 else 0
        
        data = {
            'positionSize': 100, # Dummy
            'stopLoss': stop_loss,
            'targetPrice': target,
            'riskRewardRatio': round(rr_ratio, 2),
            'volatilityIndex': result['technical']['indicators'].get('atr', 0), # Using ATR as proxy
            'maxDrawdown': 15.5, # Dummy or calc from history
            'sharpeRatio': 1.2 # Dummy or calc
        }
        return jsonify(data)
    except Exception as e:
        logger.error(f"Error getting risk: {e}")
        return jsonify({'error': str(e)}), 500
@app.route('/api/trading/portfolio', methods=['GET'])
def get_trading_portfolio():
    try:
        # Auth check
        auth_header = request.headers.get('Authorization', '')
        user_id = None
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ', 1)[1]
            user_data = _verify_jwt(token)
            if user_data:
                user_id = user_data['sub']

        db = _read_db()
        users = db.get('users', [])
        
        if user_id:
            user = next((u for u in users if u.get('id') == user_id), None)
        else:
            # Fallback to first user for demo if no auth
            user = users[0] if users else None

        if not user:
            return jsonify({'error': 'User not found'}), 404

        portfolio = user.get('portfolio', {'cash': 1000000, 'positions': {}})
        positions = portfolio.get('positions', {})
        cash = portfolio.get('cash', 1000000)

        total_value = cash
        todays_pnl = 0
        active_signals = 0
        risk_score = "Low"
        
        # Calculate portfolio metrics
        symbols = list(positions.keys())
        if symbols:
            # Fetch data for all symbols
            # We can use analyzer_service to get current data
            for symbol, pos in positions.items():
                qty = pos['quantity']
                try:
                    # Get fresh data
                    analysis = analyzer_service.analyze_stock(symbol)
                    if 'error' not in analysis:
                        current_price = analysis['price']['current']
                        change = analysis['price']['change'] # Daily change amount
                        
                        # Update total value
                        total_value += (current_price * qty)
                        
                        # Update Today's P&L (Daily Change * Qty)
                        todays_pnl += (change * qty)
                        
                        # Check signals
                        signal = analysis['technical']['signal'].lower()
                        if signal in ['buy', 'sell']:
                            active_signals += 1
                except Exception as e:
                    logger.error(f"Error analyzing {symbol} for portfolio: {e}")
                    # Fallback to stored avgPrice if fetch fails? 
                    # No, that would mess up daily P&L. Just skip.
                    pass

        # Simple Risk Score Logic
        # > 50% cash = Low
        # > 20% in one stock = High
        # otherwise Moderate
        portfolio_value_equity = total_value - cash
        if total_value > 0:
            equity_ratio = portfolio_value_equity / total_value
            if equity_ratio < 0.5:
                risk_score = "Low"
            elif equity_ratio > 0.8:
                risk_score = "High"
            else:
                risk_score = "Moderate"

        return jsonify({
            'cash': cash,
            'positions': positions,
            'totalValue': total_value,
            'todaysPnL': todays_pnl,
            'activeSignals': active_signals,
            'riskScore': risk_score
        })

    except Exception as e:
        logger.error(f"Portfolio error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/trading/trades', methods=['GET', 'POST', 'OPTIONS'])
def trading_trades():
    if request.method == 'OPTIONS':
        return jsonify({}), 200
        
    try:
        # Auth check
        auth_header = request.headers.get('Authorization', '')
        user_id = None
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ', 1)[1]
            user_data = _verify_jwt(token)
            if user_data:
                user_id = user_data['sub']
                
        db = _read_db()
        users = db.get('users', [])
        
        if user_id:
            user = next((u for u in users if u.get('id') == user_id), None)
        else:
            user = users[0] if users else None
            
        if not user:
            return jsonify([]), 200
            
        if 'trades' not in user:
            user['trades'] = []
            # We don't save here to avoid lock issues, just return empty
            
        return jsonify(user['trades'])
    except Exception as e:
        logger.error(f"Trades error: {e}")
        return jsonify([]), 500

@app.route('/api/trading/trade', methods=['POST', 'OPTIONS'])
def trading_place_trade():
    if request.method == 'OPTIONS':
        return jsonify({}), 200
        
    try:
        req_data = request.get_json()
        symbol = req_data.get('symbol')
        type_ = req_data.get('type')
        quantity = float(req_data.get('quantity', 0))
        
        if not symbol or not type_ or quantity <= 0:
            return jsonify({'error': 'Invalid trade parameters'}), 400
            
        # Auth check
        auth_header = request.headers.get('Authorization', '')
        user_id = None
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ', 1)[1]
            user_data = _verify_jwt(token)
            if user_data:
                user_id = user_data['sub']
        
        # Get current price
        # In a real app, we should fetch the live price.
        # Here we can use our analyzer or a quick fetch
        stock_data = analyzer_service.analyze_stock(symbol)
        if 'error' in stock_data:
             # Fallback price if analysis fails (e.g. market closed or bad symbol)
             current_price = 100.0 
        else:
             current_price = stock_data['price']['current']
             
        with _db_lock:
            data = _read_db()
            users = data.get('users', [])
            
            if user_id:
                user_idx = next((i for i, u in enumerate(users) if u.get('id') == user_id), -1)
            else:
                user_idx = 0 if users else -1
                
            if user_idx == -1:
                return jsonify({'error': 'User not found'}), 404
                
            user = users[user_idx]
            
            # Initialize portfolio if missing
            if 'portfolio' not in user:
                user['portfolio'] = {'cash': 1000000, 'positions': {}} # 10L starting balance
                
            portfolio = user['portfolio']
            cash = portfolio.get('cash', 1000000)
            positions = portfolio.get('positions', {})
            
            total_cost = current_price * quantity
            
            if type_ == 'buy':
                if cash < total_cost:
                    return jsonify({'error': 'Insufficient funds'}), 400
                    
                portfolio['cash'] = cash - total_cost
                
                if symbol in positions:
                    # Average down/up
                    old_qty = positions[symbol]['quantity']
                    old_avg = positions[symbol]['avgPrice']
                    new_qty = old_qty + quantity
                    new_avg = ((old_qty * old_avg) + (quantity * current_price)) / new_qty
                    positions[symbol]['quantity'] = new_qty
                    positions[symbol]['avgPrice'] = new_avg
                else:
                    positions[symbol] = {
                        'quantity': quantity,
                        'avgPrice': current_price
                    }
                    
            elif type_ == 'sell':
                if symbol not in positions or positions[symbol]['quantity'] < quantity:
                     return jsonify({'error': 'Insufficient holdings'}), 400
                     
                portfolio['cash'] = cash + total_cost
                positions[symbol]['quantity'] -= quantity
                
                if positions[symbol]['quantity'] <= 0:
                    del positions[symbol]
            
            user['portfolio']['positions'] = positions
            
            # Record trade
            trade = {
                'id': str(uuid.uuid4()),
                'symbol': symbol,
                'type': type_,
                'quantity': quantity,
                'price': current_price,
                'total': total_cost,
                'timestamp': datetime.now().isoformat()
            }
            
            if 'trades' not in user:
                user['trades'] = []
                
            user['trades'].insert(0, trade) # Newest first
            users[user_idx] = user
            data['users'] = users
            
            with open(DB_PATH, 'w', encoding='utf-8') as f:
                json.dump(data, f, indent=4)
                
        return jsonify({'success': True, 'trade': trade, 'portfolio': user['portfolio']})
        
    except Exception as e:
        logger.error(f"Trade error: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/trading/portfolio', methods=['GET', 'POST', 'OPTIONS'])
def trading_portfolio():
    if request.method == 'OPTIONS':
        return jsonify({}), 200
        
    data = _read_db()
    if not data.get('users'):
        return jsonify({'positions': [], 'cash': 0}), 200
        
    user = data['users'][0]
    
    if 'portfolio' not in user:
        user['portfolio'] = {'cash': 100000, 'positions': {}}
        _write_db(data)
        
    portfolio = user['portfolio']
    positions_data = []
    
    # Calculate current value and PnL
    for symbol, pos in portfolio['positions'].items():
        # Ideally fetch current price for each
        # For speed, we might want to batch this or just use last known if cached
        try:
             # Using a lighter fetch if possible, or full analyze
             # For demo speed, let's try to get price quickly
             # In production, use a bulk quote endpoint
             quote = analyzer_service.analyze_stock(symbol) # This might be slow for many positions
             current_price = quote['price']['current'] if 'price' in quote else pos['avgPrice']
        except:
             current_price = pos['avgPrice']
             
        pnl = (current_price - pos['avgPrice']) * pos['quantity']
        pnl_percent = (pnl / (pos['avgPrice'] * pos['quantity'])) * 100 if pos['avgPrice'] > 0 else 0
        
        positions_data.append({
            'symbol': symbol,
            'quantity': pos['quantity'],
            'avgPrice': pos['avgPrice'],
            'currentPrice': current_price,
            'pnl': pnl,
            'pnlPercent': pnl_percent
        })
        
    return jsonify({
        'cash': portfolio['cash'],
        'positions': positions_data
    })

if __name__ == '__main__':
    print("🚀 QuantFusion Backend Running on http://localhost:5000")
    app.run(debug=True, port=5000)
