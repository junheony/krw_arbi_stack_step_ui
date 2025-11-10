# KRW Arbitrage Stack - Step Indicator Edition

A comprehensive Korean Won (KRW) cryptocurrency arbitrage trading system with real-time monitoring, automated prediction, and multi-chain bridge integration.

## Overview

This project provides an end-to-end solution for identifying and executing cryptocurrency arbitrage opportunities when new tokens are listed on Korean exchanges (Upbit, Bithumb). The system features:

- **Automated Notice Parsing**: Extracts listing information from exchange announcements
- **Route Prediction**: ML-based prediction of optimal trading routes (CEX-to-CEX, DEX-to-CEX, etc.)
- **Bridge Integration**: Multi-chain bridge comparison and selection (LayerZero, Stargate, Orbiter)
- **Real-time Monitoring**: Live price tracking, orderbook analysis, and premium monitoring
- **Portfolio Management**: Unified view of CEX holdings and DEX wallet balances
- **TGE Detection**: Token Generation Event scanning and alerting
- **Step-by-step Execution**: Guided pipeline from detection to final settlement

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                      Frontend (React + Vite)                  │
│  - Real-time WebSocket updates                                │
│  - Multi-panel control interface                              │
│  - Step-by-step execution tracker                             │
└────────────────┬─────────────────────────────────────────────┘
                 │
                 │ HTTP/WebSocket
                 │
┌────────────────▼─────────────────────────────────────────────┐
│                    Backend (FastAPI)                          │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  API Endpoints                                         │  │
│  │  - /api/notice/predict                                 │  │
│  │  - /api/bridge/suggest                                 │  │
│  │  - /api/monitor/check                                  │  │
│  │  - /api/portfolio/overview                             │  │
│  └────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Core Modules                                          │  │
│  │  - notice/: Notice parsing & prediction               │  │
│  │  - bridge/: Cross-chain bridge selection              │  │
│  │  - market/: Exchange API integration                  │  │
│  │  - monitor/: Price & premium monitoring               │  │
│  │  - tge/: TGE scanner & alerting                       │  │
│  │  - portfolio/: Account balance aggregation            │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## Project Structure

```
krw_arbi_stack_step_ui/
├── app/                    # Core application modules
│   ├── bridge/            # Cross-chain bridge logic
│   │   ├── suggester.py   # Bridge recommendation engine
│   │   ├── stats.py       # Bridge performance tracking
│   │   └── gas.py         # Gas price monitoring
│   ├── notice/            # Exchange notice processing
│   │   ├── predictor.py   # Route prediction ML model
│   │   ├── features.py    # Feature extraction
│   │   └── case_library.py # Historical case matching
│   ├── market/            # Exchange API integrations
│   │   └── upbit.py       # Upbit orderbook fetcher
│   ├── monitor/           # Real-time monitoring
│   │   └── data_sources.py # CMC, premium tracking
│   ├── portfolio/         # Portfolio management
│   │   └── monitor.py     # Balance aggregation
│   ├── tge/              # TGE detection
│   │   └── scanner.py     # TGE event scanner
│   └── history/          # Event history storage
│       └── store.py       # Event logging
├── backend/              # FastAPI application
│   └── app.py           # Main API server
├── web/                 # React frontend
│   ├── src/
│   │   ├── App.tsx      # Main UI component
│   │   └── main.tsx     # Entry point
│   ├── package.json
│   └── tsconfig.json
├── config/             # Configuration files
│   ├── pipeline.yaml   # Trading pipeline config
│   ├── settings.yaml   # General settings
│   └── risk.yaml       # Risk management rules
├── data/               # Data files
│   └── tge_watch.json  # TGE watchlist
├── scripts/           # Utility scripts
│   ├── run_backend.sh # Backend startup script
│   └── .env           # Environment variables
└── requirements.txt   # Python dependencies
```

## Features

### 1. Notice Prediction
- Parses Upbit/Bithumb listing announcements
- Extracts symbols, networks, markets, and listing times
- Predicts optimal trading route based on historical cases
- Detects DEX opportunities and TGE events

### 2. Bridge Selection
- Compares multiple cross-chain bridges (LayerZero, Stargate, Orbiter, etc.)
- Scores bridges based on:
  - Reliability (24h & 1h success rates)
  - Speed (average transfer duration)
  - Cost (gas fees + bridge fees)
  - Chain/token support
- Auto or manual selection modes

### 3. Real-time Monitoring
- Live orderbook depth analysis
- Premium monitoring across exchanges
- Gas price tracking for multiple chains
- CMC price feed integration

### 4. Portfolio Overview
- CEX account balances (via API)
- DEX wallet holdings
- Price deviation tracking
- Quick links to exchange interfaces

### 5. Execution Pipeline
6-step guided execution:
1. **WATCH**: Monitor sources for new listings
2. **PREPO**: Pre-position buy orders
3. **BRIDGE**: Cross-chain transfers if needed
4. **DEPOSIT**: Deposit to target exchange
5. **LADDER**: Execute ladder sell orders
6. **DONE**: Settlement complete

### 6. Case Library
- Historical arbitrage case reviews
- Strategy notes and risk analysis
- Timeline reconstruction
- Pattern matching for similar scenarios

## Installation

### Prerequisites
- Python 3.9+
- Node.js 16+
- npm or yarn

### Backend Setup

1. Create and activate virtual environment:
```bash
python3 -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Configure environment:
```bash
cp scripts/env.example scripts/.env
# Edit scripts/.env with your API keys
source scripts/.env
```

4. Set up config files:
```bash
# Create config directory structure
mkdir -p config data

# Copy example configs (if available) or create:
# - config/pipeline.yaml
# - config/settings.yaml
# - config/risk.yaml
# - data/tge_watch.json
```

5. Start backend server:
```bash
bash scripts/run_backend.sh
```

The backend will be available at http://localhost:8000

### Frontend Setup

1. Navigate to web directory:
```bash
cd web
```

2. Install dependencies:
```bash
npm install
```

3. Start development server:
```bash
npm run dev
```

4. Open browser:
```
http://localhost:5173
```

The frontend will automatically connect to the backend at http://localhost:8000.

### Build for Production

```bash
cd web
npm run build
```

Built files will be in `web/dist/`.

## Configuration

### Environment Variables
Required variables in `scripts/.env`:
- `UPBIT_ACCESS_KEY`: Upbit API access key
- `UPBIT_SECRET_KEY`: Upbit API secret key
- `PORT`: Backend server port (default: 8000)

### Config Files

**config/pipeline.yaml**
- Trading route configuration
- Symbol and market settings

**config/settings.yaml**
- General application settings
- Dry-run mode toggle
- Market preferences

**config/risk.yaml**
- Travel rule limits
- Risk management parameters
- Transaction caps

**data/tge_watch.json**
- TGE watchlist
- Contract addresses
- Network information

## API Documentation

### Key Endpoints

**POST /api/notice/predict**
- Analyzes listing notice
- Returns predicted route and strategy
- Updates pipeline configuration

**POST /api/bridge/suggest**
- Recommends bridge providers
- Compares costs and reliability
- Returns scored candidates

**POST /api/monitor/check**
- Fetches live market data
- Analyzes premiums across exchanges
- Returns orderbook snapshots

**GET /api/portfolio/overview**
- Aggregates CEX and DEX balances
- Returns price deviations
- Includes quick access links

**GET /api/tge/status**
- Returns TGE scanner status
- Lists active alerts

**WebSocket /ws**
- Real-time status updates
- Gas price changes
- Bridge events
- TGE alerts

## Usage

### Basic Workflow

1. **Enter Notice URL**: Paste Upbit/Bithumb announcement URL
2. **Predict**: Click predict to analyze listing details
3. **Review Strategy**: Check predicted route and DEX opportunities
4. **Configure Bridge**: Select bridge provider if cross-chain transfer needed
5. **Monitor**: Enable auto-monitoring for live price tracking
6. **Execute**: Follow step-by-step pipeline
7. **Review**: Check logs and history

### Tips
- Enable auto-monitoring for continuous price updates
- Review case library for similar historical patterns
- Check Travel Rule limits before large transfers
- Monitor gas prices before bridge execution
- Use dry-run mode for testing

## Development

### Adding New Features

**Backend modules** are organized by domain in `app/`:
- Create new module in appropriate subdirectory
- Import and register endpoints in `backend/app.py`
- Update config files if needed

**Frontend components** in `web/src/`:
- Main UI is in `App.tsx` (consider splitting into smaller components)
- Add new cards following existing `Card` component pattern
- Use WebSocket hook for real-time updates

### Running Tests

```bash
# Backend tests (add pytest when available)
pytest

# Frontend tests (add when available)
cd web
npm test
```

## Troubleshooting

**Backend won't start**
- Check Python version (3.9+)
- Verify all dependencies installed
- Ensure config files exist
- Check port 8000 is not in use

**Frontend can't connect**
- Verify backend is running on port 8000
- Check browser console for errors
- Try alternative URLs (localhost vs 127.0.0.1)

**API errors**
- Check API keys in `.env`
- Verify exchange API rate limits
- Review backend logs in `backend.log`

## Security Notes

- Never commit API keys or secrets
- Use `.env` for sensitive data
- Keep `scripts/.env` out of version control
- Review Travel Rule compliance for your jurisdiction
- This is for educational/research purposes

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

Private project - All rights reserved

## Roadmap

- [ ] Add comprehensive test coverage
- [ ] Implement proper logging with rotation
- [ ] Add database for persistent storage
- [ ] Enhance ML prediction model
- [ ] Support more exchanges (Coinone, Korbit)
- [ ] Mobile-responsive UI improvements
- [ ] Real-time P&L tracking
- [ ] Backtesting framework
- [ ] Alert notifications (Telegram/Discord)

## Contact

For questions or issues, please open an issue in the repository.
