/**
 * Type definitions for the application
 */

export type LogTone = 'info' | 'warn' | 'error' | 'success';

export interface LogEntry {
  ts: number;
  text: string;
  tone: LogTone;
}

export interface StatusResponse {
  running: boolean;
  dry_run: boolean;
  market: string;
  route: string;
  symbol: string;
  last_action: string;
  last_ts: number;
  step: string;
  bridge: {
    mode: string;
    selected: string | null;
  };
}

export interface BridgeCandidate {
  name: string;
  score: number;
  eta_min: number;
  fee_usd: number;
  trust: number;
  score_detail?: string[];
  supported_chains?: string[];
  supported_tokens?: string[];
}

export interface Portfolio {
  cex: CEXHolding[];
  dex: DEXWallet[];
  tickers: PriceTicker[];
}

export interface CEXHolding {
  name: string;
  balances: Balance[];
  api_configured: boolean;
  link?: string;
  withdraw?: {
    limit_daily: number;
    limit_single: number;
    status: string;
  };
}

export interface Balance {
  asset: string;
  available: number;
  locked?: number;
}

export interface DEXWallet {
  name: string;
  chain: string;
  address: string;
  tokens: Token[];
  link?: string;
}

export interface Token {
  symbol: string;
  balance: number;
}

export interface PriceTicker {
  symbol: string;
  cex?: {
    price: number;
    type: string;
    link?: string;
  };
  dex?: {
    price: number;
    source: string;
    link?: string;
  };
  diff?: number;
  diff_pct?: number;
  note?: string;
}

export interface OrderbookData {
  market: string;
  units: OrderbookUnit[];
  total_ask_size: number;
  total_bid_size: number;
  timestamp: number;
}

export interface OrderbookUnit {
  ask_price: number;
  ask_size: number;
  bid_price: number;
  bid_size: number;
}

export interface TGEAlert {
  id: string;
  symbol: string;
  source: string;
  network: string;
  contract_address?: string;
  start_ts: number;
  url?: string;
  note?: string;
}

export interface MonitorData {
  notice: {
    symbol: string;
    markets: string[];
    networks: string[];
    tge_detected: boolean;
    contract_addresses?: string[];
  };
  cmc: {
    id: number | null;
    pairs: any[];
    premium: any;
  };
  gas: Record<string, number>;
  orderbooks: any[];
  bridge_hint: {
    networks: string[];
    needs_bridge: boolean;
  };
  monitor_quote: string;
}
