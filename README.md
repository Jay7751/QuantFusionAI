# QuantFusion - AI-Powered Stock Analysis Platform

QuantFusion is a comprehensive stock analysis platform combining technical indicators, sentiment analysis (FinBERT + VADER), and AI-driven signals into a unified dashboard.

## 🚀 Features

- **Advanced Technical Analysis**: SMA, EMA, RSI, ATR, VWAP, Fibonacci Retracements, Pivot Points.
- **AI Sentiment Analysis**: Real-time news sentiment analysis using FinBERT and VADER.
- **AI Signals**: Generated trading signals with confidence scores and explainable logic.
- **Risk Management**: Automated position sizing, stop-loss, and target price calculations based on volatility (ATR).
- **Interactive Dashboard**: Modern React-based UI with interactive charts and real-time data visualization.
- **Watchlist & Demo Trading**: Track favorite stocks and practice trading with a paper trading simulator.

## 🛠️ Tech Stack

- **Backend**: Python, Flask, Pandas, NumPy, TA-Lib (optional), yfinance, NLTK, Transformers (FinBERT).
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion, shadcn/ui.

## 📦 Installation & Setup

### Prerequisites

- Python 3.9+
- Node.js 18+
- Git

### 1. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the Flask server:

```bash
python app.py
```
The backend will start at `http://localhost:5000`.

### 2. Frontend Setup

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```
The frontend will start at `http://localhost:8080` (or the port shown in your terminal).

## 🖥️ Usage

1. Open the frontend in your browser.
2. Use the search bar to find a stock symbol (e.g., "RELIANCE", "TCS", "AAPL").
3. View the comprehensive analysis including:
   - **Overview**: Real-time price and changes.
   - **Technical Indicators**: Key metrics and moving averages.
   - **AI Signal**: Buy/Sell/Hold recommendation with confidence.
   - **Sentiment**: News sentiment analysis.
   - **Risk Metrics**: Suggested stop-loss and targets.
4. **Watchlist**: Add stocks to your watchlist to track them.
5. **Demo Trading**: Execute simulated trades to test your strategies without risk.

## 📁 Project Structure

```
QuantFusion/
├── backend/                 # Flask API
│   ├── services/            # Core logic modules
│   │   ├── analyzer.py      # Main analysis coordinator
│   │   ├── stock_data.py    # Data fetching (yfinance)
│   │   ├── technical.py     # Technical indicators
│   │   ├── sentiment.py     # Sentiment analysis
│   │   └── screener.py      # Screening logic
│   ├── app.py               # API Entry point
│   └── requirements.txt     # Python dependencies
└── frontend/                # React UI
    ├── src/
    │   ├── components/      # UI Components (Dashboard, Panels)
    │   ├── services/        # API integration
    │   ├── hooks/           # Custom React hooks
    │   └── pages/           # Main pages
    └── package.json         # Node dependencies
```

## ⚠️ Note

- This project uses `yfinance` for data, which is not for commercial use.
- Sentiment analysis models (FinBERT) may require significant RAM and download time on first run.
- This is a development build. Authentication is currently in demo mode (any login works).

## 📄 License

MIT License
