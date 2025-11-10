/**
 * Application constants
 */

/**
 * Supported blockchain networks
 */
export const CHAINS = ['ETH', 'SOL', 'ARB', 'BASE', 'BSC', 'KLAYTN'] as const;
export type Chain = (typeof CHAINS)[number];

/**
 * Execution pipeline steps
 */
export interface Step {
  key: string;
  label: string;
  description: string;
}

export const STEPS: Step[] = [
  {
    key: 'WATCH',
    label: '1) Sources Live',
    description: 'Monitor exchange notices and market signals',
  },
  {
    key: 'PREPO',
    label: '2) Preposition Buy',
    description: 'Pre-position assets on source exchange',
  },
  {
    key: 'BRIDGE',
    label: '3) Bridge/Withdraw',
    description: 'Cross-chain transfer if needed',
  },
  {
    key: 'DEPOSIT',
    label: '4) Deposit',
    description: 'Deposit to target exchange',
  },
  {
    key: 'LADDER',
    label: '5) Ladder Selling',
    description: 'Execute staged sell orders',
  },
  {
    key: 'DONE',
    label: '6) Done',
    description: 'Settlement complete',
  },
];

/**
 * Trading route types
 */
export const ROUTE_TYPES = {
  CEX_TO_CEX: 'CEX to CEX',
  DEX_TO_CEX: 'DEX to CEX',
  PREPO_CEX: 'Pre-position CEX',
} as const;

/**
 * Supported exchanges
 */
export const EXCHANGES = {
  UPBIT: 'Upbit',
  BITHUMB: 'Bithumb',
  COINONE: 'Coinone',
  KORBIT: 'Korbit',
  BINANCE: 'Binance',
  BYBIT: 'Bybit',
  OKX: 'OKX',
} as const;

/**
 * Default backend URL options
 */
export const BACKEND_URLS = [
  'http://localhost:8000',
  'http://127.0.0.1:8000',
  'http://0.0.0.0:8000',
  'http://localhost:8001',
  'http://127.0.0.1:8001',
  'http://localhost:8002',
  'http://127.0.0.1:8002',
  'http://0.0.0.0:8002',
] as const;

/**
 * Gas price thresholds (Gwei)
 */
export const GAS_THRESHOLDS: Record<Chain, { high: number; medium: number }> = {
  ETH: { high: 35, medium: 20 },
  SOL: { high: 0.001, medium: 0.0005 },
  ARB: { high: 0.3, medium: 0.1 },
  BASE: { high: 0.2, medium: 0.1 },
  BSC: { high: 5, medium: 3 },
  KLAYTN: { high: 750, medium: 250 },
};

/**
 * Refresh intervals (milliseconds)
 */
export const REFRESH_INTERVALS = {
  STATUS: 2000, // 2 seconds
  PORTFOLIO: 30000, // 30 seconds
  ORDERBOOK: 5000, // 5 seconds
  GUIDES: 45000, // 45 seconds
  TGE: 30000, // 30 seconds
} as const;

/**
 * Monitor interval options (seconds)
 */
export const MONITOR_INTERVALS = [10, 15, 30, 45, 60, 90, 120] as const;

/**
 * API endpoints
 */
export const API_ENDPOINTS = {
  STATUS: '/api/status',
  PREDICT: '/api/notice/predict',
  CASE_INGEST: '/api/case/ingest',
  BRIDGE_SUGGEST: '/api/bridge/suggest',
  BRIDGE_SET: '/api/bridge/set',
  BRIDGE_STATUS: '/api/bridge/status',
  MONITOR_CHECK: '/api/monitor/check',
  HEALTH_RISK: '/api/health/risk',
  START: '/api/start',
  STOP: '/api/stop',
  HISTORY_RECENT: '/api/history/recent',
  TGE_STATUS: '/api/tge/status',
  MARKET_ORDERBOOK: '/api/market/orderbook',
  PORTFOLIO_OVERVIEW: '/api/portfolio/overview',
  GUIDES: '/api/guides',
  WEBSOCKET: '/ws',
} as const;

/**
 * WebSocket message types
 */
export const WS_MESSAGE_TYPES = {
  STATUS_UPDATE: 'status_update',
  GAS_UPDATE: 'gas_update',
  BRIDGE_EVENT: 'bridge_event',
  TGE_ALERT: 'tge_alert',
  PING: 'ping',
  PONG: 'pong',
} as const;

/**
 * Local storage keys
 */
export const STORAGE_KEYS = {
  BASE_URL: 'krw_arbi_base_url',
  LAST_SYMBOL: 'krw_arbi_last_symbol',
  PREFERENCES: 'krw_arbi_preferences',
} as const;

/**
 * Breakpoints for responsive design
 */
export const BREAKPOINTS = {
  MOBILE: 960,
  WIDE: 1400,
} as const;

/**
 * Log entry limits
 */
export const LOG_LIMITS = {
  MAX_ENTRIES: 200,
  DISPLAY_ENTRIES: 50,
} as const;

/**
 * DEX platforms
 */
export const DEX_PLATFORMS = [
  'Uniswap',
  'PancakeSwap',
  'SushiSwap',
  'Curve',
  'Balancer',
  '1inch',
  'Raydium',
  'Jupiter',
] as const;

/**
 * Bridge providers
 */
export const BRIDGE_PROVIDERS = [
  'LayerZero',
  'Stargate',
  'Orbiter',
  'Hop Protocol',
  'Across',
  'Synapse',
  'Multichain',
  'Celer cBridge',
] as const;

/**
 * TGE sources
 */
export const TGE_SOURCES = [
  'Binance Launchpad',
  'Binance Alpha',
  'CoinList',
  'DexScreener',
  'OKX Jumpstart',
  'Bybit Launchpad',
] as const;

/**
 * Guide tab types
 */
export const GUIDE_TABS = {
  DEX: 'dex',
  SELL: 'sell',
  TRAVEL: 'travel',
} as const;

/**
 * Listing review groups
 */
export const LISTING_REVIEW_GROUPS = {
  notion: 'Notion',
  telegram: 'Telegram',
  twitter: 'X / Twitter',
  misc: '기타',
} as const;

/**
 * Maximum values
 */
export const MAX_VALUES = {
  HISTORY_ITEMS: 100,
  TGE_ALERTS: 20,
  ORDERBOOK_DEPTH: 20,
  BRIDGE_CANDIDATES: 10,
  PORTFOLIO_TICKERS: 50,
} as const;

/**
 * Time constants (milliseconds)
 */
export const TIME = {
  SECOND: 1000,
  MINUTE: 60 * 1000,
  HOUR: 60 * 60 * 1000,
  DAY: 24 * 60 * 60 * 1000,
} as const;

/**
 * WebSocket reconnection settings
 */
export const WS_CONFIG = {
  RECONNECT_DELAY: 1000,
  MAX_RETRIES: 10,
  PING_INTERVAL: 30000,
} as const;

/**
 * Default configuration values
 */
export const DEFAULTS = {
  SYMBOL: 'BTC',
  MONITOR_INTERVAL: 30,
  ORDERBOOK_DEPTH: 15,
  HISTORY_LIMIT: 30,
  BASE_URL: 'http://localhost:8000',
  BRIDGE_MODE: 'auto',
  SRC_CHAIN: 'ETH' as Chain,
  DST_CHAIN: 'ETH' as Chain,
  TOKEN: 'USDT',
} as const;
