# QuantFusion - AI-Powered Stock Analysis Platform

QuantFusion is a comprehensive stock analysis platform combining technical indicators, sentiment analysis (FinBERT + VADER), and AI-driven signals into a unified dashboard.

## 🚀 Features

- **Advanced Technical Analysis**: SMA, EMA, RSI, ATR, VWAP, Fibonacci Retracements, Pivot Points.
- **AI Sentiment Analysis**: Real-time news sentiment analysis using FinBERT and VADER.
- **AI Signals**: Generated trading signals with confidence scores and explainable logic.
- **Risk Management**: Automated position sizing, stop-loss, and target price calculations based on volatility (ATR).
- **Secure Authentication**: User registration and login system with JWT-based security.
- **Interactive Dashboard**: Modern React-based UI with interactive charts and real-time data visualization.
- **Watchlist & Demo Trading**: Track favorite stocks and practice trading with a paper trading simulator.

## 🛠️ Tech Stack

- **Backend**: Python, Flask, Pandas, NumPy, yfinance, NLTK, Transformers (FinBERT), JWT Auth.
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion, shadcn/ui, React Query.

## 📦 Installation & Setup

### Prerequisites

- Python 3.9+
- Node.js 18+
- Git

### 1. Backend Setup

Navigate to the backend directory:

```bash
cd Backend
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
The frontend will start at `http://localhost:8080`.

## 🖥️ Usage

1. Open the frontend in your browser (`http://localhost:8080`).
2. **Sign Up / Log In**: Create a new account or log in to access the dashboard.
3. Use the search bar to find a stock symbol (e.g., "RELIANCE", "TCS", "AAPL").
4. View the comprehensive analysis including:
   - **Overview**: Real-time price and changes.
   - **Technical Indicators**: Key metrics and moving averages.
   - **AI Signal**: Buy/Sell/Hold recommendation with confidence.
   - **Sentiment**: News sentiment analysis.
   - **Risk Metrics**: Suggested stop-loss and targets.
5. **Watchlist**: Add stocks to your watchlist to track them.
6. **Demo Trading**: Execute simulated trades to test your strategies without risk.

## 📁 Project Structure

```
QuantFusion/
├── Backend/                   # Flask API & Data Analysis
│   ├── analyzer.py            # Main analysis coordinator
│   ├── app.py                 # Flask entry point & Auth
│   ├── sentiment_analysis.py  # FinBERT/VADER logic
│   ├── technical_analysis.py  # Technical indicators
│   ├── trs_screener.py        # Technical Resistance Support
│   └── requirements.txt       # Python dependencies
├── frontend/                  # React Client
│   ├── src/
│   │   ├── components/        # UI & Feature components
│   │   ├── context/           # Auth & App State
│   │   ├── pages/             # Route pages (Auth, Dashboard)
│   │   └── services/          # API integration
│   ├── package.json
│   └── vite.config.ts
└── README.md
```
