import { useState, useEffect, useRef, useCallback } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import { useAppState } from './context/AppStateContext';
import { useAPI } from './hooks/useAPI';

// Layouts
import { DashboardLayout, MobileDashboardLayout } from './layouts/DashboardLayout';
import { Header, MobileHeader } from './layouts/Header';

// New Dashboard Components
import { NoticeFeed, Notice } from './components/features/NoticeFeed';
import { TokenAnalysisPanel, TokenAnalysis } from './components/features/TokenAnalysisPanel';
import { ActionPanel, ActionGuide } from './components/features/ActionPanel';
import { PriceChart, OHLCData } from './components/charts/PriceChart';

// Legacy components (still used in bottom panel)
import { RightPanel } from './components/features';

export default function App() {
  const { state, actions } = useAppState();
  const { fetchJSON, baseUrl } = useAPI();

  // Dashboard state
  const [currentSymbol, setCurrentSymbol] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'connecting' | 'disconnected'>('connecting');
  const [notificationCount, setNotificationCount] = useState(0);
  const [_showSettings, setShowSettings] = useState(false);

  // Notice feed state
  const [notices, setNotices] = useState<Notice[]>([]);

  // Token analysis state
  const [tokenAnalysis, setTokenAnalysis] = useState<TokenAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);

  // Action guide state
  const [actionGuide, setActionGuide] = useState<ActionGuide | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);

  // Chart state
  const [chartData, setChartData] = useState<OHLCData[]>([]);
  const [dexPriceData, setDexPriceData] = useState<{ time: number; value: number }[]>([]);
  const [_spreadData, _setSpreadData] = useState<{ time: number; spread: number; spreadPercent: number }[]>([]);
  const [chartTimeframe, setChartTimeframe] = useState('15m');

  // Right panel tab (logs are now in right panel)
  const [rightPanelTab, setRightPanelTab] = useState<'guides' | 'tge' | 'history' | 'logs'>('logs');

  // Responsive
  const [isMobile, setIsMobile] = useState(false);
  const [mobileTab, setMobileTab] = useState<'notices' | 'main' | 'actions' | 'info'>('main');

  // WebSocket ref
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | null>(null);
  const pingIntervalRef = useRef<number | null>(null);
  const pongTimeoutRef = useRef<number | null>(null);
  const reconnectAttempts = useRef(0);
  const handleWsMessageRef = useRef<((data: any) => void) | null>(null);

  // WebSocket message handler
  const handleWsMessage = useCallback((data: any) => {
    switch (data.type) {
      case 'notice':
        // New notice from aggregator
        const notice: Notice = {
          id: data.data.id,
          source: data.data.source,
          title: data.data.title,
          symbol: data.data.symbol,
          type: data.data.type || 'other',
          timestamp: data.data.timestamp,
          url: data.data.url,
        };
        setNotices(prev => [notice, ...prev.slice(0, 99)]);
        setNotificationCount(prev => prev + 1);

        // Play sound and show notification
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`[${notice.source}] ${notice.title}`, {
            body: notice.symbol ? `심볼: ${notice.symbol}` : undefined,
          });
        }
        toast(`새 공지: ${notice.title.slice(0, 30)}...`, {
          icon: '📢',
          duration: 4000,
          position: 'top-right',
        });
        break;

      case 'status_update':
        actions.setStatus(data.data);
        if (data.data?.symbol) setCurrentSymbol(data.data.symbol);
        break;

      case 'gas_update':
        actions.setGasPrices(data.data);
        break;

      case 'price_update':
        // Real-time price update
        if (data.data.ohlc) {
          setChartData(prev => {
            const newData = [...prev];
            const lastIndex = newData.length - 1;
            if (lastIndex >= 0 && newData[lastIndex].time === data.data.ohlc.time) {
              newData[lastIndex] = data.data.ohlc;
            } else {
              newData.push(data.data.ohlc);
            }
            return newData.slice(-500); // Keep last 500 candles
          });
        }
        if (data.data.dex_price) {
          setDexPriceData(prev => [...prev, data.data.dex_price].slice(-500));
        }
        break;

      case 'tge_alert':
        actions.addLog(`TGE Alert: ${data.data.symbol} via ${data.data.source}`, 'warn');
        actions.addTgeAlert(data.data);
        break;
    }
  }, [actions]);

  // Keep ref updated
  handleWsMessageRef.current = handleWsMessage;

  // Responsive layout
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 960);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // WebSocket connection with heartbeat
  useEffect(() => {
    let isUnmounting = false;

    const clearTimers = () => {
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
        pingIntervalRef.current = null;
      }
      if (pongTimeoutRef.current) {
        clearTimeout(pongTimeoutRef.current);
        pongTimeoutRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    const startHeartbeat = (ws: WebSocket) => {
      // Send ping every 15 seconds
      pingIntervalRef.current = window.setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send('ping');
          // Expect pong within 5 seconds
          pongTimeoutRef.current = window.setTimeout(() => {
            console.log('Pong timeout - closing connection');
            ws.close();
          }, 5000);
        }
      }, 15000);
    };

    const connectWs = () => {
      if (isUnmounting) return;

      setConnectionStatus('connecting');
      const wsUrl = `ws://${baseUrl.replace('http://', '')}/ws`;

      try {
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          setConnectionStatus('connected');
          reconnectAttempts.current = 0; // Reset on successful connection
          startHeartbeat(ws);
        };

        ws.onmessage = (event) => {
          // Clear pong timeout on any message (including pong)
          if (pongTimeoutRef.current) {
            clearTimeout(pongTimeoutRef.current);
            pongTimeoutRef.current = null;
          }

          // Handle pong response
          if (event.data === 'pong') {
            return; // Just a heartbeat response
          }

          try {
            const data = JSON.parse(event.data);
            handleWsMessageRef.current?.(data);
          } catch (e) {
            console.error('WebSocket parse error:', e);
          }
        };

        ws.onerror = (error) => {
          console.error('WebSocket error:', error);
        };

        ws.onclose = () => {
          clearTimers();
          setConnectionStatus('disconnected');

          if (!isUnmounting) {
            // Exponential backoff: 1s, 2s, 4s, 8s, max 30s
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
            reconnectAttempts.current += 1;
            console.log(`WebSocket closed. Reconnecting in ${delay/1000}s...`);
            reconnectTimeoutRef.current = window.setTimeout(connectWs, delay);
          }
        };

        wsRef.current = ws;
      } catch (error) {
        console.error('WebSocket connection error:', error);
        setConnectionStatus('disconnected');
      }
    };

    connectWs();

    return () => {
      isUnmounting = true;
      clearTimers();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [baseUrl]);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Analyze notice handler
  const handleAnalyzeNotice = useCallback(async (notice: Notice) => {
    if (!notice.symbol) {
      toast.error('심볼을 추출할 수 없습니다');
      return;
    }

    setCurrentSymbol(notice.symbol);
    setAnalysisLoading(true);
    setGuideLoading(true);

    try {
      // Fetch token analysis
      const analysis = await fetchJSON(`/api/token/${notice.symbol}/analysis`, undefined, { quietNetwork: true });
      if (analysis) {
        setTokenAnalysis({
          symbol: notice.symbol,
          cex: analysis.cex || {},
          dex: analysis.dex || {},
          tge: analysis.tge,
          supply: analysis.supply,
          riskScore: analysis.risk_score || 50,
          riskFactors: analysis.risk_factors || [],
          recommendedRoute: analysis.recommended_route || 'CEX_TO_CEX',
        });

        // Mark notice as analyzed
        setNotices(prev => prev.map(n =>
          n.id === notice.id ? { ...n, analyzed: true } : n
        ));
      }

      // Fetch action guide
      const guide = await fetchJSON(`/api/guides/${notice.symbol}`, undefined, { quietNetwork: true });
      if (guide) {
        setActionGuide({
          symbol: notice.symbol,
          route: guide.route || 'CEX_TO_CEX',
          steps: guide.steps || [],
          totalEstimatedTime: guide.estimated_time,
          totalEstimatedProfit: guide.estimated_profit,
          totalEstimatedProfitPercent: guide.estimated_profit_percent,
        });
      }

      // Fetch chart data
      const chartResponse = await fetchJSON(
        `/api/prices/${notice.symbol}/history?timeframe=${chartTimeframe}`,
        undefined,
        { quietNetwork: true }
      );
      if (chartResponse?.data) {
        setChartData(chartResponse.data);
      }

      toast.success(`${notice.symbol} 분석 완료`);
    } catch (error) {
      toast.error('분석 중 오류 발생');
    } finally {
      setAnalysisLoading(false);
      setGuideLoading(false);
    }
  }, [fetchJSON, chartTimeframe]);

  // Symbol search handler
  const handleSymbolSearch = useCallback(async (symbol: string) => {
    setCurrentSymbol(symbol);
    setAnalysisLoading(true);
    setGuideLoading(true);

    try {
      const analysis = await fetchJSON(`/api/token/${symbol}/analysis`, undefined, { quietNetwork: true });
      if (analysis) {
        setTokenAnalysis({
          symbol,
          cex: analysis.cex || {},
          dex: analysis.dex || {},
          tge: analysis.tge,
          supply: analysis.supply,
          riskScore: analysis.risk_score || 50,
          riskFactors: analysis.risk_factors || [],
          recommendedRoute: analysis.recommended_route || 'CEX_TO_CEX',
        });
      }

      const guide = await fetchJSON(`/api/guides/${symbol}`, undefined, { quietNetwork: true });
      if (guide) {
        setActionGuide({
          symbol,
          route: guide.route || 'CEX_TO_CEX',
          steps: guide.steps || [],
          totalEstimatedTime: guide.estimated_time,
          totalEstimatedProfit: guide.estimated_profit,
          totalEstimatedProfitPercent: guide.estimated_profit_percent,
        });
      }

      toast.success(`${symbol} 검색 완료`);
    } catch (error) {
      toast.error('검색 중 오류 발생');
    } finally {
      setAnalysisLoading(false);
      setGuideLoading(false);
    }
  }, [fetchJSON]);

  // Action step handlers
  const handleStepComplete = useCallback((stepId: string) => {
    setActionGuide(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        steps: prev.steps.map(s =>
          s.id === stepId ? { ...s, status: 'completed' as const } : s
        ),
      };
    });
  }, []);

  const handleStepSkip = useCallback((stepId: string) => {
    setActionGuide(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        steps: prev.steps.map(s =>
          s.id === stepId ? { ...s, status: 'skipped' as const } : s
        ),
      };
    });
  }, []);

  // Notice click handler
  const handleNoticeClick = useCallback((notice: Notice) => {
    if (notice.url) {
      window.open(notice.url, '_blank');
    }
  }, []);

  // Load initial data
  useEffect(() => {
    (async () => {
      // Load recent notices
      const noticesRes = await fetchJSON('/api/notices/recent', undefined, { quietNetwork: true });
      if (noticesRes?.notices && noticesRes.notices.length > 0) {
        setNotices(noticesRes.notices);

        // Auto-load first token (WET)
        const firstNotice = noticesRes.notices[0];
        if (firstNotice?.symbol) {
          setCurrentSymbol(firstNotice.symbol);

          // Load chart data
          const chartResponse = await fetchJSON(
            `/api/prices/${firstNotice.symbol}/history?timeframe=15m`,
            undefined,
            { quietNetwork: true }
          );
          if (chartResponse?.data) {
            setChartData(chartResponse.data);
          }

          // Load token analysis
          const analysis = await fetchJSON(`/api/token/${firstNotice.symbol}/analysis`, undefined, { quietNetwork: true });
          if (analysis) {
            setTokenAnalysis({
              symbol: firstNotice.symbol,
              cex: analysis.cex || {},
              dex: analysis.dex || {},
              tge: analysis.tge,
              supply: analysis.supply,
              riskScore: analysis.risk_score || 50,
              riskFactors: analysis.risk_factors || [],
              recommendedRoute: analysis.recommended_route || 'CEX_TO_CEX',
            });
          }

          // Load action guide
          const guide = await fetchJSON(`/api/guides/${firstNotice.symbol}`, undefined, { quietNetwork: true });
          if (guide) {
            setActionGuide({
              symbol: firstNotice.symbol,
              route: guide.route || 'CEX_TO_CEX',
              steps: guide.steps || [],
              totalEstimatedTime: guide.estimated_time,
            });
          }

          // Mark as analyzed
          setNotices(prev => prev.map(n =>
            n.id === firstNotice.id ? { ...n, analyzed: true } : n
          ));
        }
      }

      // Load history
      const history = await fetchJSON('/api/history/recent?limit=30', undefined, { quietNetwork: true });
      if (history?.items) actions.setHistoryItems(history.items);

      // Load TGE status
      const tge = await fetchJSON('/api/tge/status', undefined, { quietNetwork: true });
      if (tge?.alerts) actions.setTgeAlerts(tge.alerts);

      // Load guides
      const guides = await fetchJSON('/api/guides', undefined, { quietNetwork: true });
      if (guides?.ok) actions.setGuides(guides);
    })();
  }, []);

  // Render header
  const headerContent = isMobile ? (
    <MobileHeader
      currentSymbol={currentSymbol}
      connectionStatus={connectionStatus}
    />
  ) : (
    <Header
      currentSymbol={currentSymbol}
      onSymbolSearch={handleSymbolSearch}
      connectionStatus={connectionStatus}
      notificationCount={notificationCount}
      onNotificationClick={() => setNotificationCount(0)}
      onSettingsClick={() => setShowSettings(true)}
    />
  );

  // Render left panel (Notice Feed)
  const leftPanelContent = (
    <NoticeFeed
      notices={notices}
      onAnalyze={handleAnalyzeNotice}
      onNoticeClick={handleNoticeClick}
      isConnected={connectionStatus === 'connected'}
    />
  );

  // Render main content (Analysis first, Chart secondary)
  const [showChart, setShowChart] = useState(false);

  const mainContent = (
    <div className="h-full flex flex-col">
      {/* Token Analysis Panel - Main Focus */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <TokenAnalysisPanel
          analysis={tokenAnalysis}
          isLoading={analysisLoading}
          onRefresh={() => currentSymbol && handleSymbolSearch(currentSymbol)}
        />
      </div>

      {/* Chart Toggle Button */}
      <div className="flex-shrink-0 border-t border-surface-2">
        <button
          onClick={() => setShowChart(!showChart)}
          className="w-full px-4 py-2 flex items-center justify-between text-xs text-trade-neutral hover:bg-surface-2 transition-colors"
        >
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
            </svg>
            {currentSymbol ? `${currentSymbol}/KRW 차트` : '차트'}
          </span>
          <svg className={`w-4 h-4 transition-transform ${showChart ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Collapsible Chart */}
        {showChart && currentSymbol && chartData.length > 0 && (
          <div className="h-[250px] border-t border-surface-2">
            <PriceChart
              symbol={currentSymbol}
              data={chartData}
              dexPriceData={dexPriceData}
              height={250}
              currentTimeframe={chartTimeframe}
              onTimeframeChange={setChartTimeframe}
            />
          </div>
        )}
      </div>
    </div>
  );

  // Render right panel (Action Guides)
  const rightPanelContent = (
    <ActionPanel
      guide={actionGuide}
      onStepComplete={handleStepComplete}
      onStepSkip={handleStepSkip}
      isLoading={guideLoading}
    />
  );


  // Mobile layout
  if (isMobile) {
    const mobileContent = {
      notices: leftPanelContent,
      main: mainContent,
      actions: rightPanelContent,
      info: (
        <RightPanel
          activeTab={rightPanelTab}
          onTabChange={setRightPanelTab}
          guides={state.guides}
          riskInfo={state.riskInfo}
          tgeAlerts={state.tgeAlerts}
          historyItems={state.historyItems}
          logs={state.logs}
          isMobile
        />
      ),
    };

    return (
      <div data-theme="arbidark">
        <Toaster />
        <MobileDashboardLayout
          activeTab={mobileTab}
          onTabChange={setMobileTab}
          header={headerContent}
          content={mobileContent[mobileTab]}
        />
      </div>
    );
  }

  // Desktop layout
  return (
    <div data-theme="arbidark">
      <Toaster />
      <DashboardLayout
        header={headerContent}
        leftPanel={leftPanelContent}
        mainContent={mainContent}
        rightPanel={rightPanelContent}
      />
    </div>
  );
}

// Tab button component
const TabButton: React.FC<{
  active: boolean;
  onClick: () => void;
  label: string;
}> = ({ active, onClick, label }) => (
  <button
    onClick={onClick}
    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
      active
        ? 'bg-surface-3 text-white'
        : 'text-trade-neutral hover:text-white'
    }`}
  >
    {label}
  </button>
);
