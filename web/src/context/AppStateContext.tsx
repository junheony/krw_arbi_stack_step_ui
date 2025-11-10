import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type {
  LogEntry,
  StatusResponse,
  BridgeCandidate,
  Portfolio,
  OrderbookData,
  TGEAlert,
  MonitorData
} from '../types';

interface AppState {
  // Connection
  baseUrl: string;

  // Status
  status: StatusResponse | null;

  // Logs
  logs: LogEntry[];

  // Bridge
  bridgeCands: BridgeCandidate[];
  bridgeMode: string;
  bridgeSel: string | undefined;
  bridgeMeta: { needs_bridge: boolean; notes: string[] } | null;

  // Gas prices
  gasPrices: Record<string, number>;

  // Portfolio
  portfolio: Portfolio | null;
  portfolioLoading: boolean;

  // Orderbook
  orderbook: OrderbookData | null;
  orderbookLoading: boolean;

  // TGE
  tgeAlerts: TGEAlert[];

  // Monitoring
  monitorData: MonitorData | null;
  monitorLoading: boolean;
  monitorAuto: boolean;
  monitorIntervalSec: number;

  // Prediction
  predictionSummary: any | null;
  caseMatches: any[];

  // History
  historyItems: any[];

  // Guides
  guides: any | null;
  riskInfo: any | null;
}

interface AppActions {
  setBaseUrl: (url: string) => void;
  setStatus: (status: StatusResponse | null) => void;
  addLog: (text: string, tone: LogEntry['tone']) => void;
  clearLogs: () => void;
  setBridgeCands: (cands: BridgeCandidate[]) => void;
  setBridgeMode: (mode: string) => void;
  setBridgeSel: (sel: string | undefined) => void;
  setBridgeMeta: (meta: { needs_bridge: boolean; notes: string[] }) => void;
  setGasPrices: (prices: Record<string, number>) => void;
  updateGasPrice: (chain: string, price: number) => void;
  setPortfolio: (portfolio: Portfolio | null) => void;
  setPortfolioLoading: (loading: boolean) => void;
  setOrderbook: (orderbook: OrderbookData | null) => void;
  setOrderbookLoading: (loading: boolean) => void;
  setTgeAlerts: (alerts: TGEAlert[]) => void;
  addTgeAlert: (alert: TGEAlert) => void;
  setMonitorData: (data: MonitorData | null) => void;
  setMonitorLoading: (loading: boolean) => void;
  setMonitorAuto: (auto: boolean) => void;
  setMonitorIntervalSec: (sec: number) => void;
  setPredictionSummary: (summary: any) => void;
  setCaseMatches: (matches: any[]) => void;
  setHistoryItems: (items: any[]) => void;
  setGuides: (guides: any) => void;
  setRiskInfo: (info: any) => void;
}

interface AppStateContextType {
  state: AppState;
  actions: AppActions;
}

const AppStateContext = createContext<AppStateContextType | null>(null);

export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return context;
};

const initialState: AppState = {
  baseUrl: 'http://localhost:8000',
  status: null,
  logs: [],
  bridgeCands: [],
  bridgeMode: 'auto',
  bridgeSel: undefined,
  bridgeMeta: null,
  gasPrices: {},
  portfolio: null,
  portfolioLoading: false,
  orderbook: null,
  orderbookLoading: false,
  tgeAlerts: [],
  monitorData: null,
  monitorLoading: false,
  monitorAuto: false,
  monitorIntervalSec: 30,
  predictionSummary: null,
  caseMatches: [],
  historyItems: [],
  guides: null,
  riskInfo: null,
};

export const AppStateProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(initialState);

  const actions: AppActions = {
    setBaseUrl: useCallback((url: string) => {
      setState((prev) => ({ ...prev, baseUrl: url }));
    }, []),

    setStatus: useCallback((status: StatusResponse | null) => {
      setState((prev) => ({ ...prev, status }));
    }, []),

    addLog: useCallback((text: string, tone: LogEntry['tone']) => {
      setState((prev) => ({
        ...prev,
        logs: [...prev.logs.slice(-199), { ts: Date.now(), text, tone }],
      }));
    }, []),

    clearLogs: useCallback(() => {
      setState((prev) => ({ ...prev, logs: [] }));
    }, []),

    setBridgeCands: useCallback((cands: BridgeCandidate[]) => {
      setState((prev) => ({ ...prev, bridgeCands: cands }));
    }, []),

    setBridgeMode: useCallback((mode: string) => {
      setState((prev) => ({ ...prev, bridgeMode: mode }));
    }, []),

    setBridgeSel: useCallback((sel: string | undefined) => {
      setState((prev) => ({ ...prev, bridgeSel: sel }));
    }, []),

    setBridgeMeta: useCallback((meta: { needs_bridge: boolean; notes: string[] }) => {
      setState((prev) => ({ ...prev, bridgeMeta: meta }));
    }, []),

    setGasPrices: useCallback((prices: Record<string, number>) => {
      setState((prev) => ({ ...prev, gasPrices: prices }));
    }, []),

    updateGasPrice: useCallback((chain: string, price: number) => {
      setState((prev) => ({
        ...prev,
        gasPrices: { ...prev.gasPrices, [chain]: price },
      }));
    }, []),

    setPortfolio: useCallback((portfolio: Portfolio | null) => {
      setState((prev) => ({ ...prev, portfolio }));
    }, []),

    setPortfolioLoading: useCallback((loading: boolean) => {
      setState((prev) => ({ ...prev, portfolioLoading: loading }));
    }, []),

    setOrderbook: useCallback((orderbook: OrderbookData | null) => {
      setState((prev) => ({ ...prev, orderbook }));
    }, []),

    setOrderbookLoading: useCallback((loading: boolean) => {
      setState((prev) => ({ ...prev, orderbookLoading: loading }));
    }, []),

    setTgeAlerts: useCallback((alerts: TGEAlert[]) => {
      setState((prev) => ({ ...prev, tgeAlerts: alerts }));
    }, []),

    addTgeAlert: useCallback((alert: TGEAlert) => {
      setState((prev) => ({
        ...prev,
        tgeAlerts: [alert, ...prev.tgeAlerts].slice(0, 20),
      }));
    }, []),

    setMonitorData: useCallback((data: MonitorData | null) => {
      setState((prev) => ({ ...prev, monitorData: data }));
    }, []),

    setMonitorLoading: useCallback((loading: boolean) => {
      setState((prev) => ({ ...prev, monitorLoading: loading }));
    }, []),

    setMonitorAuto: useCallback((auto: boolean) => {
      setState((prev) => ({ ...prev, monitorAuto: auto }));
    }, []),

    setMonitorIntervalSec: useCallback((sec: number) => {
      setState((prev) => ({ ...prev, monitorIntervalSec: sec }));
    }, []),

    setPredictionSummary: useCallback((summary: any) => {
      setState((prev) => ({ ...prev, predictionSummary: summary }));
    }, []),

    setCaseMatches: useCallback((matches: any[]) => {
      setState((prev) => ({ ...prev, caseMatches: matches }));
    }, []),

    setHistoryItems: useCallback((items: any[]) => {
      setState((prev) => ({ ...prev, historyItems: items }));
    }, []),

    setGuides: useCallback((guides: any) => {
      setState((prev) => ({ ...prev, guides }));
    }, []),

    setRiskInfo: useCallback((info: any) => {
      setState((prev) => ({ ...prev, riskInfo: info }));
    }, []),
  };

  return (
    <AppStateContext.Provider value={{ state, actions }}>
      {children}
    </AppStateContext.Provider>
  );
};
