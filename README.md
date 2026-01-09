# Zcash Insights

A comprehensive web platform providing Zcash-specific data, charts, metrics, and analysis. Built with FastAPI (Python) backend and React.js frontend.

![Zcash Insights](https://img.shields.io/badge/Zcash-Insights-F4B728?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAzMiAzMiI+PHBhdGggZmlsbD0iI0Y0QjcyOCIgZD0iTTE2IDMyQzcuMTYzIDMyIDAgMjQuODM3IDAgMTZTNy4xNjMgMCAxNiAwczE2IDcuMTYzIDE2IDE2LTcuMTYzIDE2LTE2IDE2eiIvPjwvc3ZnPg==)

## Features

### Dashboard
- Real-time ZEC price and market data
- Network statistics (block height, hash rate, difficulty)
- Shielded pool distribution overview
- Privacy adoption metrics

### Price Analytics
- Historical price charts
- Moving averages (7, 30, 50, 200 day)
- OHLC candlestick data
- Market cap and volume tracking

### Network Metrics
- Network hash rate tracking
- Difficulty adjustments
- Peer connections
- Mempool statistics

### Shielded Pools
- **Sprout**: Original shielded pool (deprecated)
- **Sapling**: Main shielded pool since 2018
- **Orchard**: Newest pool with Halo 2 proofs (NU5)
- Privacy Adoption Index
- Pool value flows and trends

### Mining Statistics
- Profitability calculator
- Block time analysis
- Difficulty charts
- Recent blocks

### Cycle Indicators 📊
Advanced market cycle analysis adapted from Bitcoin metrics:
- **2-Year Moving Average Multiplier** - Identify undervalued/overvalued conditions
- **Pi Cycle Top Indicator** - 111-day and 350-day MA crossover signals
- **200-Week Moving Average Heatmap** - Color-coded market temperature
- **Privacy Cycle Indicator** - Zcash-specific shielded TX momentum
- **MVRV Ratio & Z-Score** - Market value vs realized value
- **Profitable Days** - Historical price position analysis

### Market Signals 📈
On-chain metrics and trading signals:
- **MVRV (Market Value to Realized Value)** - Valuation metric
- **NVT Ratio** - Network value to transaction volume
- **Stock-to-Flow** - Scarcity model with deflection analysis
- **Puell Multiple** - Mining revenue relative to yearly average
- **Reserve Risk** - Long-term holder confidence indicator
- **Shielded Flow Signals** - Privacy pool accumulation/distribution
- **Composite Signal** - Combined score from all indicators

### Halving Countdown ⏰
- **Live Countdown Timer** - Days, hours, minutes, seconds to next halving
- **Block Progress** - Visual progress bar with current/target blocks
- **Inflation Impact** - Current vs post-halving annual inflation rates
- **Historical Halvings** - Price and reward data from past halvings
- **Supply Emission Schedule** - Visual chart showing 21M cap approach
- **Bitcoin Comparison** - Side-by-side halving schedule comparison

### Block Explorer
- Block search by height/hash
- Transaction lookup
- Transaction type classification
- Mempool viewer

## Privacy Considerations

Zcash is a privacy-focused cryptocurrency. This platform respects that by:

- **Aggregate Data Only**: Shielded transaction details are encrypted using zk-SNARKs. We only display aggregate pool values.
- **Transaction Types**: We can identify transaction types (transparent, shielded, shielding, deshielding) but not amounts or addresses in shielded transactions.
- **No Address Tracking**: We don't track or store individual addresses.

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 18+ (for development)
- Python 3.10+ (for development)

### Using Docker (Recommended)

```bash
# Clone the repository
git clone https://github.com/yourusername/zcash-insights.git
cd zcash-insights

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f
```

Services will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

### Development Setup

#### Backend
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # or `venv\Scripts\activate` on Windows

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env
# Edit .env with your settings

# Run the server
uvicorn main:app --reload
```

#### Frontend
```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

## Configuration

### Environment Variables

#### Backend (.env)
```env
# Zcash Node RPC
ZCASH_RPC_URL=http://127.0.0.1:8232
ZCASH_RPC_USER=user
ZCASH_RPC_PASS=pass

# Database
DB_URL=postgresql+psycopg2://admin:securepass@localhost:5432/zcash_insights

# External APIs
COINGECKO_API_KEY=your_key_here

# App Settings
DEBUG=true
API_HOST=0.0.0.0
API_PORT=8000
CORS_ORIGINS=http://localhost:3000
```

### Running Data Collection

The data fetcher script collects metrics from the Zcash node and external APIs:

```bash
# Run once
python backend/scripts/fetch_metrics.py

# Run scheduler (continuous)
python backend/scripts/scheduler.py
```

Or add to crontab for hourly collection:
```bash
0 * * * * cd /path/to/zcash-insights && /path/to/venv/bin/python backend/scripts/fetch_metrics.py
```

## API Endpoints

### Price
- `GET /api/v1/price` - Current ZEC price
- `GET /api/v1/price/history` - Historical prices
- `GET /api/v1/price/chart` - Chart data for visualization
- `GET /api/v1/price/moving-averages` - Moving average calculations

### Network
- `GET /api/v1/network/info` - Network statistics
- `GET /api/v1/network/mempool` - Mempool info
- `GET /api/v1/network/hashrate` - Hash rate history

### Shielded Pools
- `GET /api/v1/shielded/pools` - Current pool values
- `GET /api/v1/shielded/history` - Historical pool data
- `GET /api/v1/shielded/flows` - Pool inflows/outflows
- `GET /api/v1/shielded/privacy-index` - Privacy adoption metrics

### Explorer
- `GET /api/v1/explorer/block/latest` - Latest block
- `GET /api/v1/explorer/block/height/{height}` - Block by height
- `GET /api/v1/explorer/tx/{txid}` - Transaction details
- `GET /api/v1/explorer/search` - Search blocks/transactions

### Mining
- `GET /api/v1/mining/info` - Mining statistics
- `GET /api/v1/mining/profitability` - Calculate profitability
- `GET /api/v1/mining/block-times` - Block time analysis

### Cycle Indicators
- `GET /api/v1/cycle/indicators` - All current cycle indicators
- `GET /api/v1/cycle/two-year-ma` - 2-Year MA Multiplier data
- `GET /api/v1/cycle/pi-cycle` - Pi Cycle Top Indicator
- `GET /api/v1/cycle/200-week-ma` - 200-Week MA Heatmap
- `GET /api/v1/cycle/privacy-cycle` - Privacy adoption momentum
- `GET /api/v1/cycle/profitable-days` - Historical profitable days %
- `GET /api/v1/cycle/mvrv` - MVRV ratio and Z-score

### Market Signals
- `GET /api/v1/signals/overview` - All market signals overview
- `GET /api/v1/signals/composite` - Combined signal score
- `GET /api/v1/signals/mvrv` - MVRV ratio details
- `GET /api/v1/signals/nvt` - NVT ratio history
- `GET /api/v1/signals/stock-to-flow` - S2F model and deflection
- `GET /api/v1/signals/puell-multiple` - Mining revenue indicator
- `GET /api/v1/signals/reserve-risk` - Holder confidence metric
- `GET /api/v1/signals/shielded-flow` - Shielded pool flow analysis

### Halving
- `GET /api/v1/halving/countdown` - Live countdown to next halving
- `GET /api/v1/halving/history` - Historical halving data
- `GET /api/v1/halving/price-impact` - Price analysis around halvings
- `GET /api/v1/halving/supply-schedule` - Emission schedule by era
- `GET /api/v1/halving/comparison` - Zcash vs Bitcoin comparison

Full API documentation available at `/docs` (Swagger UI) or `/redoc`.

## Architecture

```
zcash-insights/
├── backend/
│   ├── app/
│   │   ├── config.py        # Configuration management
│   │   ├── models.py        # SQLAlchemy database models
│   │   ├── routers/         # API route handlers
│   │   │   ├── price.py
│   │   │   ├── network.py
│   │   │   ├── shielded.py
│   │   │   ├── explorer.py
│   │   │   ├── mining.py
│   │   │   ├── cycle_indicators.py
│   │   │   ├── market_signals.py
│   │   │   └── halving.py
│   │   └── services/        # External service clients
│   │       ├── zcash_rpc.py # Zcash node RPC client
│   │       └── external_apis.py # CoinGecko, etc.
│   ├── scripts/
│   │   ├── fetch_metrics.py # Data collection script
│   │   └── scheduler.py     # Automated data collection
│   └── main.py              # FastAPI application
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API client
│   │   └── theme.ts         # MUI theme configuration
│   └── public/
├── db/                      # Database data (gitignored)
└── docker-compose.yml       # Container orchestration
```

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - ORM for database operations
- **TimescaleDB** - PostgreSQL extension for time-series
- **Pandas** - Data analysis and calculations

### Frontend
- **React.js** - UI framework
- **TypeScript** - Type-safe JavaScript
- **Material-UI** - Component library
- **Chart.js** - Data visualization

### Infrastructure
- **Docker** - Containerization
- **PostgreSQL/TimescaleDB** - Database
- **Zcash Node** - Blockchain data source

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Disclaimer

This platform is for informational purposes only. The data provided should not be considered financial advice. Zcash and cryptocurrency investments carry risk. Always do your own research.

## Acknowledgments

- [Zcash Foundation](https://zfnd.org/)
- [Electric Coin Company](https://electriccoin.co/)
- [CoinGecko API](https://www.coingecko.com/en/api)
