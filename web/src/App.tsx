import React from 'react';
import { Badge, type BadgeProps } from './components/common/Badge';
import { Card } from './components/common/Card';
import { LogTone, LogEntry } from './types';
import { formatNumber as fmtNum, formatPercent as fmtPct, formatTime as fmt } from './utils/formatters';
import { getToneColors, ToneType } from './utils/colors';

// Wrapper function for backward compatibility
const toneColor = (tone: ToneType) => getToneColors(tone);

// GasPrice component (inline for now)
interface GasPriceProps {
  chain: string;
  price: number;
}
const GasPrice: React.FC<GasPriceProps> = ({ chain, price }) => {
  if (price === null || price === undefined) return null;
  const isHigh = (chain === 'ETH' && price > 35) ||
                 (chain === 'ARB' && price > 0.3) ||
                 (chain === 'BASE' && price > 0.2) ||
                 (chain === 'BSC' && price > 5);
  return <Badge text={`${chain} Gas: ${price.toFixed(1)} Gwei`} tone={isHigh ? 'danger' : 'ok'} />;
};

// BridgeStats component (inline for now)
interface BridgeStatsProps {
  stats: {
    reliability_24h: number;
    reliability_1h: number;
    avg_duration_min: number;
    recent_events?: Array<{
      time: string;
      status: string;
      error?: string;
      duration: number;
    }>;
  };
}
const BridgeStats: React.FC<BridgeStatsProps> = ({ stats }) => {
  if (!stats) return null;
  return (
    <div style={{fontSize:11, color:'#6b7280', marginTop:8, background:'#f9fafb', padding:8, borderRadius:8}}>
      <div style={{marginBottom:4, fontWeight:600}}>최근 통계</div>
      <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8}}>
        <div>24시간 신뢰도: {(stats.reliability_24h * 100).toFixed(1)}%</div>
        <div>1시간 신뢰도: {(stats.reliability_1h * 100).toFixed(1)}%</div>
        <div>평균 소요: {stats.avg_duration_min}분</div>
      </div>
      <div style={{marginTop:4, fontSize:10}}>
        {stats.recent_events?.map((e, i) => (
          <div key={i} style={{color: e.status === 'success' ? '#166534' : '#991b1b'}}>
            {e.time} - {e.status}
            {e.error ? `: ${e.error}` : ''} ({e.duration}s)
          </div>
        ))}
      </div>
    </div>
  );
};

const STEPS = [
  {key:'WATCH',label:'1) Sources Live'},
  {key:'PREPO',label:'2) Preposition Buy'},
  {key:'BRIDGE',label:'3) Bridge/Withdraw'},
  {key:'DEPOSIT',label:'4) Deposit'},
  {key:'LADDER',label:'5) Ladder Selling'},
  {key:'DONE',label:'6) Done'},
];

const chains = ['ETH','SOL','ARB','BASE','BSC','KLAYTN'];

export default function App() {
  const [baseUrl,setBaseUrl] = React.useState('http://localhost:8000');
  const [symbol,setSymbol] = React.useState('FF');
  const [status,setStatus] = React.useState<any>(null);
  const [logs,setLogs] = React.useState<LogEntry[]>([]);
  const [noticeUrl,setNoticeUrl] = React.useState('');
  const [srcChain,setSrcChain] = React.useState('ETH');
  const [dstChain,setDstChain] = React.useState('ETH');
  const [token,setToken] = React.useState('USDT');
  const [gasOK,setGasOK] = React.useState(true);
  const [bridgeMode, setBridgeMode] = React.useState("auto");
  const [bridgeSel, setBridgeSel] = React.useState<string|undefined>(undefined);
  const [bridgeCands, setBridgeCands] = React.useState<any[]>([]);
  const [gasPrices, setGasPrices] = React.useState<Record<string, number>>({});
  const [bridgeStats, setBridgeStats] = React.useState<Record<string, any>>({});
  const [predictionSummary, setPredictionSummary] = React.useState<any>(null);
  const [dexOps, setDexOps] = React.useState<any[]>([]);
  const [historyItems, setHistoryItems] = React.useState<any[]>([]);
  const [tgeStatus, setTgeStatus] = React.useState<any>({alerts:[], last_sync: null});
  const [tgeAlerts, setTgeAlerts] = React.useState<any[]>([]);
  const [bridgeMeta, setBridgeMeta] = React.useState<any|null>(null);
  const defaultWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
  const [isMobile, setIsMobile] = React.useState<boolean>(defaultWidth < 960 && defaultWidth > 0);
  const [isWide, setIsWide] = React.useState<boolean>(defaultWidth >= 1400);
  const [orderbook, setOrderbook] = React.useState<any|null>(null);
  const [orderbookLoading, setOrderbookLoading] = React.useState(false);
  const lastOrderbookRef = React.useRef<{market?: string, ts?: number}>({});
  const [portfolio, setPortfolio] = React.useState<any|null>(null);
  const [portfolioLoading, setPortfolioLoading] = React.useState(false);
  const [guides, setGuides] = React.useState<any|null>(null);
  const [riskInfo, setRiskInfo] = React.useState<any|null>(null);
  const [guideTab, setGuideTab] = React.useState<'dex'|'sell'|'travel'>('dex');
  const [rightPanelTab, setRightPanelTab] = React.useState<'guides'|'tge'|'history'|'logs'>('guides');
  const [caseMatches, setCaseMatches] = React.useState<any[]>([]);
  const [monitorData, setMonitorData] = React.useState<any|null>(null);
  const [monitorLoading, setMonitorLoading] = React.useState<boolean>(false);
  const [monitorAuto, setMonitorAuto] = React.useState<boolean>(false);
  const [monitorIntervalSec, setMonitorIntervalSec] = React.useState<number>(30);
  const [monitorError, setMonitorError] = React.useState<string|null>(null);
  const monitorTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const resize = () => {
      const w = window.innerWidth;
      setIsMobile(w < 960);
      setIsWide(w >= 1400);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  
  // WebSocket 메시지 처리
  const handleWsMessage = (data: any) => {
    switch(data.type) {
      case 'status_update':
        setStatus(data.data);
        loadOrderbook(data.data?.market);
        break;
      case 'gas_update':
        setGasPrices(prev => ({...prev, ...data.data}));
        break;
      case 'bridge_event':
        {
          const evt = data.data || {};
          const statusLabel = evt.status === 'preview' ? 'Preview' : evt.status;
          const expected = evt.expected_result ? ` → 예상 ${evt.expected_result}` : '';
          const dur = evt.duration_hint ? ` (${evt.duration_hint}s)` : '';
          const note = evt.message ? ` — ${evt.message}` : '';
          const tone: LogTone =
            evt.status === 'preview' ? 'info'
            : evt.status === 'success' ? 'success'
            : evt.status === 'fail' ? 'warn'
            : 'info';
          push(`Bridge ${evt.bridge || '-'}: ${statusLabel}${expected}${dur}${note}`, tone);
        }
        // 통계 갱신을 위해 bridge/status 호출
        jf('/api/bridge/status', undefined, {quietNetwork:true, label:'bridge/status'}).then(r => {
          if (r?.stats) setBridgeStats(prev => ({...prev, ...r.stats}));
          if (r?.meta) setBridgeMeta(r.meta);
        });
        break;
      case 'tge_alert':
        push(`TGE Alert ${data.data.symbol || ''} via ${data.data.source || ''}`, 'warn');
        setTgeAlerts(prev => [data.data, ...prev].slice(0, 20));
        loadHistory();
        loadTgeStatus();
        break;
    }
  };

  // WebSocket 연결 설정
  React.useEffect(() => {
    const wsUrl = `ws://${baseUrl.replace('http://', '')}/ws`;
    const ws = new WebSocket(wsUrl);

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleWsMessage(data);
      } catch (e) {
        console.error('WebSocket message parse error:', e);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket closed');
    };

    return () => {
      ws.close();
    };
  }, [baseUrl]);

  // 유틸리티 함수들
  const push = (text: string, tone: LogTone = 'info') =>
    setLogs(l => [...l.slice(-199), {ts: Date.now(), text, tone}]);
  
  async function ensureBackendConnection(preferred?: string) {
    const candidates = Array.from(new Set([
      preferred,
      baseUrl,
      'http://localhost:8000',
      'http://127.0.0.1:8000',
      'http://0.0.0.0:8000',
      'http://localhost:8001',
      'http://127.0.0.1:8001',
      'http://localhost:8002',
      'http://127.0.0.1:8002',
      'http://0.0.0.0:8002'
    ].filter(Boolean))) as string[];
    for (const url of candidates) {
      try {
        const res = await fetch(url + '/api/status');
        if (res.ok) {
          if (url !== baseUrl) {
            setBaseUrl(url);
            push(`Reconnected → ${url}`, 'success');
          }
          return url;
        }
      } catch {}
    }
    return null;
  }
  
  async function jf(
    p: string,
    i?: RequestInit,
    opts: {quietCodes?: number[]; quietNetwork?: boolean; label?: string} = {},
    attempt = 0
  ) {
    try {
      const r = await fetch(baseUrl+p, i);
      if (!r.ok) {
        if (opts.quietCodes?.includes(r.status)) return null;
        const label = opts.label || p;
        push(`${label} → ${r.status} ${r.statusText}`, 'error');
        return null;
      }
      return await r.json();
    } catch(e) {
      if (attempt === 0) {
        const recovered = await ensureBackendConnection();
        if (recovered) {
          return await jf(p, i, opts, attempt + 1);
        }
      }
      if (!opts.quietNetwork) {
        const label = opts.label || p;
        push(`ERR ${label}: ${e instanceof Error ? e.message : String(e)}`, 'error');
      }
      return null;
    }
  }

  async function loadHistory() {
    const h = await jf(`/api/history/recent?limit=30`, undefined, {quietCodes:[404], quietNetwork:true, label:'history'});
    if (h?.items) setHistoryItems(h.items);
  }

  async function loadTgeStatus() {
    const s = await jf('/api/tge/status', undefined, {quietNetwork:true, label:'tge'});
    if (s) {
      setTgeStatus(s);
      if (Array.isArray(s.alerts)) {
        setTgeAlerts(s.alerts.slice().reverse());
      }
    }
  }
  
  async function loadOrderbook(market?: string) {
    const target = market || status?.market;
    if (!target) return;
    const now = Date.now();
    if (lastOrderbookRef.current.market === target && lastOrderbookRef.current.ts && now - lastOrderbookRef.current.ts < 3000) {
      return;
    }
    setOrderbookLoading(true);
    const data = await jf(`/api/market/orderbook?market=${encodeURIComponent(target)}&depth=15`, undefined, {
      label: 'orderbook',
      quietNetwork: true
    });
    setOrderbookLoading(false);
    if (data?.units) {
      setOrderbook(data);
      lastOrderbookRef.current = {market: data.market, ts: Date.now()};
    }
  }

  async function loadPortfolio(symbolOverride?: string) {
    setPortfolioLoading(true);
    const sym = (symbolOverride || status?.symbol || '').trim();
    const query = sym ? `?symbol=${encodeURIComponent(sym)}` : '';
    const data = await jf(`/api/portfolio/overview${query}`, undefined, {
      label: 'portfolio',
      quietNetwork: true
    });
    setPortfolioLoading(false);
    if (data?.ok) {
      setPortfolio({
        cex: data.cex || [],
        dex: data.dex || [],
        tickers: data.tickers || []
      });
    }
  }

  async function loadGuides() {
    const data = await jf('/api/guides', undefined, {label:'guides', quietNetwork:true});
    if (data?.ok) {
      setGuides(data);
    }
  }

  async function loadRisk() {
    const data = await jf('/api/health/risk', undefined, {label: 'risk', quietNetwork: true, quietCodes: [404]});
    if (data?.risk) {
      setRiskInfo(data.risk);
    } else if (data) {
      setRiskInfo(data);
    }
  }
  
  async function refresh() {
    const s = await jf('/api/status', undefined, {quietNetwork:true, label:'status'});
    if (s) setStatus(s);
  }

  async function start() {
    const j = await jf('/api/start', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({dry_run: true})
    }, {label:'start'});
    if (j) push('Start ✓ 실행', 'success');
    await refresh();
  }
  
  async function stop() {
    const j = await jf('/api/stop', {method: 'POST'}, {label:'stop'});
    if (j) push('Stop 요청 처리', 'warn');
    await refresh();
  }
  
  async function predict() {
    if (!noticeUrl) {
      push('공지 URL을 입력하세요', 'warn');
      return;
    }
    const j = await jf('/api/notice/predict', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({symbol, upstream_url: noticeUrl})
    }, {label:'predict'});
    if (j) {
      const route = j.prediction?.route;
      const net = j.prediction?.summary?.network;
      push(`Predict ✓ ${route || '-'} @ ${net || '-'}`, 'success');
    }
    if (j?.features?.symbol) {
      setSymbol(String(j.features.symbol).toUpperCase());
    }
    const summary = j?.prediction?.summary;
    if (summary) {
      setPredictionSummary(summary);
      setDexOps(summary.dex_candidates || []);
    }
    setCaseMatches(j?.prediction?.cases || []);
    const nextMarket =
      j?.settings?.general?.market ||
      summary?.market ||
      j?.features?.markets?.[0] ||
      status?.market;
    await loadPortfolio(summary?.symbol || symbol);
    await loadOrderbook(nextMarket);
    await loadHistory();
    await refresh();
  }
  
  async function monitor() {
    if (monitorLoading) return;
    if (!noticeUrl) {
      push('공지 URL을 입력하세요', 'warn');
      return;
    }
    setMonitorLoading(true);
    setMonitorError(null);
    const payload: any = {notice_url: noticeUrl};
    if (symbol) payload.cmc_slug = symbol.toLowerCase();
    const res = await jf('/api/monitor/check', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    }, {label: 'monitor'});
    setMonitorLoading(false);
    if (res) {
      push(`모니터링 완료: ${res.notice?.symbol || symbol || '-'}`, 'info');
      setMonitorData(res);
    } else {
      setMonitorError('모니터링에 실패했습니다. 네트워크 상태를 확인하세요.');
    }
  }
  
  async function bridge() {
    const j = await jf('/api/bridge/suggest', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({src_chain: srcChain, dst_chain: dstChain, token, gas_ok: gasOK})
    }, {label:'bridge/suggest'});
    if (j) {
      push(`Bridge 후보 → ${j.choice || '-'} (${j.needs_bridge ? '브릿지 필요' : '직행 가능'})`, 'info');
      setBridgeCands(j.candidates || []);
      setBridgeSel(j.selected);
      if (j.gas_prices) setGasPrices(prev => ({...prev, ...j.gas_prices}));
      if (j.meta) setBridgeMeta(j.meta);
      if (j.needs_bridge !== undefined || j.notes) {
        setBridgeMeta({
          needs_bridge: j.needs_bridge,
          notes: j.notes || []
        });
      }
      // 통계 업데이트
      if (j.candidates) {
        const stats: Record<string, any> = {};
        j.candidates.forEach((c: any) => {
          if (c.reliability) stats[c.name] = c.reliability;
        });
        setBridgeStats(prev => ({...prev, ...stats}));
      }
    }
    await loadHistory();
  }
  
  async function applyBridgeMode() {
    const j = await jf('/api/bridge/set', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({mode: bridgeMode, name: bridgeMode==='manual' ? bridgeSel : null})
    }, {label:'bridge/set'});
    if (j) push(`Bridge 모드: ${j.mode} → ${j.selected || 'auto 선택'}`, 'success');
  }
  
  // 초기 연결
  React.useEffect(() => {
    (async () => {
      const url = await ensureBackendConnection(baseUrl);
      if (!url) {
        push('Backend 연결 확인 필요', 'warn');
      }
      await refresh();
      await Promise.all([
        loadHistory(),
        loadTgeStatus(),
        loadPortfolio(),
        loadGuides(),
        loadRisk()
      ]);
      if (status?.market) await loadOrderbook(status.market);
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  // 주기적 상태 갱신
  React.useEffect(() => {
    const h = setInterval(refresh, 2000);
    return () => clearInterval(h);
  }, [baseUrl]);
  
  React.useEffect(() => {
    const h = setInterval(loadPortfolio, 30000);
    return () => clearInterval(h);
  }, [baseUrl]);

  React.useEffect(() => {
    const h = setInterval(loadGuides, 45000);
    return () => clearInterval(h);
  }, [baseUrl]);

  React.useEffect(() => {
    loadRisk();
  }, [baseUrl]);

  React.useEffect(() => {
    if (status?.symbol) {
      loadPortfolio(status.symbol);
    }
  }, [status?.symbol]);

  
  React.useEffect(() => {
    if (status?.market) {
      loadOrderbook(status.market);
    }
  }, [status?.market]);

  React.useEffect(() => {
    if (!monitorAuto) {
      if (monitorTimerRef.current) {
        clearInterval(monitorTimerRef.current);
        monitorTimerRef.current = null;
      }
      return;
    }
    monitor();
    const id = window.setInterval(() => {
      monitor();
    }, Math.max(5, monitorIntervalSec) * 1000);
    monitorTimerRef.current = id;
    return () => {
      if (monitorTimerRef.current) {
        clearInterval(monitorTimerRef.current);
        monitorTimerRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monitorAuto, monitorIntervalSec]);
  
  const input = {padding:8, border:'1px solid #ddd', borderRadius:10, width:'100%'};
  const small = {fontSize:12, color:'#555'};
  const btn = (t: 'primary' | 'default' = 'default') => ({
    padding: '10px 14px',
    borderRadius: 12,
    border: '1px solid #e5e7eb',
    background: t === 'primary' ? '#111827' : '#fff',
    color: t === 'primary' ? '#fff' : '#111',
    cursor: 'pointer'
  });
  const guideTabBtn = (active: boolean) => ({
    padding: '8px 14px',
    borderRadius: 999,
    border: active ? '1px solid #111827' : '1px solid #e5e7eb',
    background: active ? '#111827' : '#fff',
    color: active ? '#fff' : '#111827',
    fontSize: 12,
    cursor: 'pointer'
  });
  const shortText = (text?: string, limit = 160) => {
    if (!text) return '';
    const trimmed = text.trim();
    return trimmed.length > limit ? `${trimmed.slice(0, limit)}…` : trimmed;
  };
  
  const stepTone = (key: string) => {
    const ord = STEPS.map(s => s.key);
    const idx = ord.indexOf(status?.step || 'WATCH');
    const me = ord.indexOf(key);
    if (me < 0) return 'default';
    if (me < idx) return 'ok'; // 지난 스텝 -> 초록
    if (me === idx) return status?.running ? 'info' : 'warn'; // 현재: 실행중 -> 파랑(info), 아니면 노랑(warn)
    return 'default'; // 대기 -> 회색
  };
  const stepOrder = STEPS.map(s => s.key);
  const travelGuide = guides?.travel_rule || {};
  const travelRuleRisk = riskInfo?.travel_rule || riskInfo?.risk?.travel_rule;
  const travelRuleCap = travelRuleRisk?.per_tx_krw_cap ?? travelGuide.per_tx_krw_cap;
  const registeredWallets = Array.isArray(travelGuide.registered_wallets) ? travelGuide.registered_wallets : [];
  const filteredHistory = historyItems.filter(item => item.type !== 'tge_alert');
  // Listing reviews (unused - will be refactored to feature component)
  // const listingReviews = guides?.listing_reviews || {};
  // const listingGroupLabels: Record<string, string> = {
  //   notion: 'Notion',
  //   telegram: 'Telegram',
  //   twitter: 'X / Twitter',
  //   misc: '기타'
  // };
  // const listingReviewKeys = Object.keys(listingReviews).filter(key => Array.isArray(listingReviews[key]) && listingReviews[key].length > 0);
  const currentStep = status?.step || 'WATCH';
  const currentStepIndex = Math.max(0, stepOrder.indexOf(currentStep));
  const completionRatio = stepOrder.length > 1 ? Math.min(1, currentStepIndex / (stepOrder.length - 1)) : 0;
  
  const layoutMain: React.CSSProperties = {
    display:'grid',
    gridTemplateColumns: isMobile
      ? '1fr'
      : isWide
        ? 'minmax(0,2.5fr) minmax(0,1.5fr) minmax(0,1.4fr)'
        : 'minmax(0,2.8fr) minmax(0,1.8fr)',
    gap: isMobile ? 12 : 18,
    alignItems:'flex-start'
  };
  const columnStack: React.CSSProperties = {display:'flex', flexDirection:'column', gap:isMobile ? 10 : 14};
  const tertiaryStack: React.CSSProperties = {display:'flex', flexDirection:'column', gap:isMobile ? 10 : 14};
  const statusSnapshot = [
    {label:'Route', value: status?.route ?? '-'},
    {label:'Market', value: status?.market ?? '-'},
    {label:'Running', value: status?.running ? 'Live' : 'Idle'},
    {label:'Step', value: status?.step ?? '-'},
    {label:'Bridge Mode', value: status?.bridge?.mode ?? '-'},
    {label:'Bridge Pick', value: status?.bridge?.selected ?? '-'},
    {label:'Last Action', value: status?.last_action ?? '-'},
    {label:'Updated', value: status?.last_ts ? fmt(status.last_ts) : '-'},
    {label:'Forecast', value: predictionSummary?.network ? `${predictionSummary.network}/${predictionSummary.speed}` : '-'}
  ];
  const logPalette: Record<LogTone, {bg: string; fg: string}> = {
    info: {bg:'#1e293b', fg:'#f8fafc'},
    warn: {bg:'#78350f', fg:'#fef3c7'},
    error: {bg:'#7f1d1d', fg:'#fee2e2'},
    success: {bg:'#14532d', fg:'#bbf7d0'},
  };

  const executionGuidesCard = (guides?.dex_order || guides?.sell_guide || Object.keys(travelGuide).length > 0 || travelRuleRisk) ? (
    <Card
      title="Execution Guides"
      right={<Badge text={guideTab === 'travel' ? 'Travel Rule' : guideTab === 'sell' ? 'Sell Plan' : 'DEX Plan'} tone='info' />}
    >
      <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:12}}>
        <button style={guideTabBtn(guideTab === 'dex')} onClick={() => setGuideTab('dex')}>DEX</button>
        <button style={guideTabBtn(guideTab === 'sell')} onClick={() => setGuideTab('sell')}>Sell</button>
        <button style={guideTabBtn(guideTab === 'travel')} onClick={() => setGuideTab('travel')}>Travel Rule</button>
      </div>

      {guideTab === 'dex' && (
        guides?.dex_order ? (
          <div style={{display:'flex', flexDirection:'column', gap:12}}>
            <div style={{fontSize:12, color:'#6b7280'}}>
              DEX 주문 전에 체크해야 할 사항만 모았습니다.
            </div>
            <div>
              <div style={{fontWeight:600, marginBottom:4}}>체크리스트</div>
              <ul style={{margin:0, paddingLeft:16}}>
                {(guides.dex_order.checklist || []).map((item: string, idx: number) => (
                  <li key={idx} style={{fontSize:12, marginBottom:2}}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <div style={{fontWeight:600, marginBottom:4}}>추천 라우트</div>
              <div style={{display:'flex', flexDirection:'column', gap:6, maxHeight:300, overflowY:'auto'}}>
                {(guides.dex_order.routes || []).map((route: any, idx: number) => (
                  <div key={idx} style={{border:'1px solid #e2e8f0', borderRadius:10, padding:10, fontSize:12}}>
                    <div style={{display:'flex', justifyContent:'space-between', marginBottom:4}}>
                      <span style={{fontWeight:600}}>{route.dex} · {route.chain}</span>
                      {route.link && <a href={route.link} target="_blank" rel="noreferrer" style={{fontSize:11}}>열기</a>}
                    </div>
                    <div style={{color:'#4b5563', fontSize:11}}>Pools: {(route.pools || []).join(', ') || '-'}</div>
                    <div style={{marginTop:4, color:'#6b7280', fontSize:11}}>{route.note || ''}</div>
                  </div>
                ))}
              </div>
            </div>
            {(guides.dex_order.gas_watch || []).length > 0 && (
              <div>
                <div style={{fontWeight:600, marginBottom:4}}>가스 감시</div>
                <div style={{display:'flex', flexDirection:'column', gap:4}}>
                  {(guides.dex_order.gas_watch || []).map((gw: any, idx: number) => (
                    <div key={idx} style={{fontSize:12}}>
                      <Badge text={gw.chain} tone='info' /> threshold {gw.threshold_gwei} Gwei - {gw.note}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{fontSize:12, color:'#6b7280'}}>DEX 가이드 데이터가 없습니다.</div>
        )
      )}

      {guideTab === 'sell' && (
        guides?.sell_guide ? (
          <div style={{display:'flex', flexDirection:'column', gap:12}}>
            <div style={{display:'flex', alignItems:'center', gap:8, fontSize:12}}>
              <Badge text="시장가 제한 주의" tone='warn' />
              <span>상장 직후 시장가 매도는 차단될 수 있어 지정가/최우선 호가 기반으로 진행합니다.</span>
            </div>
            <div>
              <div style={{fontWeight:600, marginBottom:4}}>체크리스트</div>
              <ul style={{margin:0, paddingLeft:16}}>
                {(guides.sell_guide.checklist || []).map((item: string, idx: number) => (
                  <li key={idx} style={{fontSize:12, marginBottom:2}}>{item}</li>
                ))}
              </ul>
            </div>
            {guides.sell_guide.ladder?.enabled && (
              <div>
                <div style={{fontWeight:600, marginBottom:4}}>분할 매도 계획</div>
                <div style={{display:'flex', flexDirection:'column', gap:6}}>
                  {(guides.sell_guide.ladder.steps || []).map((step: any, idx: number) => (
                    <div key={idx} style={{fontSize:12, border:'1px dashed #cbd5f5', borderRadius:8, padding:8}}>
                      <div>+{step.price_offset_pct}% · {step.size_pct}% 분할</div>
                      <div style={{color:'#6b7280'}}>{step.note || ''}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{fontSize:12, color:'#6b7280'}}>매도 가이드 데이터가 없습니다.</div>
        )
      )}

      {guideTab === 'travel' && (
        <div style={{display:'flex', flexDirection:'column', gap:12}}>
          <div style={{fontSize:12, color:'#374151'}}>
            {travelGuide.summary || travelGuide.note || '등록 지갑과 트래블룰 한도를 확인하세요.'}
          </div>
          <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
            {travelRuleCap && <Badge text={`무서류 한도 ${fmtNum(travelRuleCap, 0)} KRW`} tone='warn' />}
            {travelRuleRisk?.min_interval_sec && (
              <Badge text={`전송 최소 인터벌 ${travelRuleRisk.min_interval_sec}s`} tone='default' />
            )}
            {travelRuleRisk?.on === false && <Badge text="트래블룰 OFF" tone='info' />}
          </div>
          <div>
            <div style={{fontWeight:600, marginBottom:6}}>등록 지갑</div>
            {registeredWallets.length === 0 ? (
              <div style={{fontSize:12, color:'#6b7280'}}>
                등록된 지갑이 없습니다. API 연동으로 자동 동기화하거나 config/exchange_guides.yaml을 업데이트하세요.
              </div>
            ) : (
              <div style={{display:'flex', flexDirection:'column', gap:8}}>
                {registeredWallets.map((wallet: any, idx: number) => (
                  <div key={idx} style={{border:'1px solid #e5e7eb', borderRadius:10, padding:10, fontSize:12}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4}}>
                      <span style={{fontWeight:600}}>{wallet.exchange} · {wallet.label || '지갑'}</span>
                      <Badge text={wallet.status || '확인 필요'} tone={wallet.status === '등록완료' ? 'ok' : 'warn'} />
                    </div>
                    <div style={{display:'flex', flexDirection:'column', gap:4, color:'#374151'}}>
                      <span>Network: {wallet.network || '-'}</span>
                      <span>Address: {wallet.address || '-'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  ) : null;

  // Listing reviews card (unused - will be refactored to feature component)
  // const listingReviewsCard = listingReviewKeys.length > 0 ? (
  //   <Card title="Listing Replay Library">
  //     <div style={{display:'flex', flexDirection:'column', gap:12}}>
  //       {listingReviewKeys.map((key) => (
  //         <div key={key} style={{display:'flex', flexDirection:'column', gap:6}}>
  //           <div style={{display:'flex', alignItems:'center', gap:8}}>
  //             <Badge text={listingGroupLabels[key] || key} tone='info' />
  //             <span style={{fontSize:12, color:'#6b7280'}}>{listingReviews[key].length}개 링크</span>
  //           </div>
  //           <div style={{display:'flex', flexDirection:'column', gap:6}}>
  //             {(listingReviews[key] || []).map((item: any, idx: number) => (
  //               <a
  //                 key={idx}
  //                 href={item.url}
  //                 target="_blank"
  //                 rel="noreferrer"
  //                 style={{fontSize:12, color:'#2563eb', textDecoration:'none'}}
  //               >
  //                 {item.title || item.url}
  //               </a>
  //             ))}
  //           </div>
  //         </div>
  //       ))}
  //     </div>
  //   </Card>
  // ) : null;

  const tgeCard = (
    <Card title="TGE 감시">
      <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:8}}>
        <Badge text={`마지막 동기화: ${tgeStatus?.last_sync ? new Date(tgeStatus.last_sync*1000).toLocaleTimeString() : '-'}`} />
        <Badge text={`알림 수: ${tgeAlerts.length}`} />
        <Badge text="DexScreener / OKX 검색" tone='info' />
      </div>
      <div style={{fontSize:12, color:'#4b5563', marginBottom:8}}>
        CA를 클릭하면 DexScreener.com/search 와 web3.okx.com 검색 결과를 바로 열어 온체인 유동성 변화를 확인할 수 있습니다.
      </div>
      {tgeAlerts.length === 0 && (
        <div style={{fontSize:12, color:'#666'}}>현재 알림이 없습니다. data/tge_watch.json 파일을 업데이트하면 새로운 알림이 나타납니다.</div>
      )}
      {tgeAlerts.length > 0 && (
        <div style={{maxHeight:isMobile ? 220 : 260, overflow:'auto'}}>
          {tgeAlerts.map((alert, idx) => {
            const ca = alert.contract_address || alert.ca || alert.address;
            const hasCA = typeof ca === 'string' && ca.length > 0;
            const encoded = hasCA ? encodeURIComponent(ca) : '';
            return (
              <div key={idx} style={{padding:'12px 0', borderBottom:idx === tgeAlerts.length-1 ? 'none' : '1px solid #eee'}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6}}>
                  <div style={{fontWeight:600}}>{alert.symbol || alert.id}</div>
                  <div style={{display:'flex', gap:6}}>
                    {alert.network && <Badge text={alert.network} tone='info' />}
                    {alert.source && <Badge text={alert.source} tone='default' />}
                  </div>
                </div>
                <div style={{fontSize:12, color:'#666'}}>
                  {alert.url && <a href={alert.url} target="_blank" rel="noreferrer">{alert.url}</a>}
                </div>
                {alert.note && (
                  <div style={{fontSize:12, marginTop:6}}>{alert.note}</div>
                )}
                {hasCA ? (
                  <div style={{marginTop:8, fontSize:11, display:'flex', flexDirection:'column', gap:4}}>
                    <div style={{display:'flex', gap:6, alignItems:'center', flexWrap:'wrap'}}>
                      <span style={{fontWeight:600}}>CA</span>
                      <code style={{background:'#f3f4f6', padding:'2px 6px', borderRadius:6}}>{ca}</code>
                    </div>
                    <div style={{display:'flex', gap:12, flexWrap:'wrap'}}>
                      <a href={`https://dexscreener.com/search?q=${encoded}`} target="_blank" rel="noreferrer">DexScreener 검색</a>
                      <a href={`https://web3.okx.com/search?keyword=${encoded}`} target="_blank" rel="noreferrer">OKX Web3 검색</a>
                    </div>
                  </div>
                ) : (
                  <div style={{fontSize:11, color:'#9ca3af', marginTop:6}}>
                    contract_address가 없어 외부 검색을 연결할 수 없습니다. data/tge_watch.json에 contract_address 필드를 추가하면 링크가 노출됩니다.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );

  const pastCasesCard = (
    <Card title="Past Cases">
      {filteredHistory.length === 0 && (
        <div style={{fontSize:12, color:'#666'}}>기록이 없습니다. (TGE 알림은 별도 카드로 이동했습니다.)</div>
      )}
      {filteredHistory.length > 0 && (
        <div style={{display:'flex', flexDirection:'column', gap:10, maxHeight:isMobile ? 200 : 260, overflow:'auto'}}>
          {filteredHistory.slice(0, 6).map((item, idx) => {
            const entries = Object.entries(item.payload || {});
            const preview = entries.slice(0, 4);
            return (
              <div key={idx} style={{background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:12, padding:12}}>
                <div style={{display:'flex', justifyContent:'space-between', fontSize:12, marginBottom:6}}>
                  <span style={{fontWeight:600}}>{item.type}</span>
                  <span style={{color:'#64748b'}}>{new Date(item.ts*1000).toLocaleString()}</span>
                </div>
                <div style={{display:'grid', gap:6, fontSize:11}}>
                  {preview.length === 0 && <div style={{color:'#6b7280'}}>세부 정보 없음</div>}
                  {preview.map(([k, v], i) => (
                    <div key={i} style={{display:'flex', gap:8}}>
                      <span style={{width:80, color:'#6b7280'}}>{k}</span>
                      <span style={{flex:1, fontWeight:500}}>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                    </div>
                  ))}
                  {entries.length > preview.length && (
                    <div style={{color:'#9ca3af'}}>+{entries.length - preview.length} more…</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );

  const logsCard = (
    <Card title="Logs">
      <div style={{background:'#0f172a', color:'#f8fafc',
                   borderRadius:12, padding:12, height:isMobile ? 200 : 260, overflow:'auto',
                   fontFamily:'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize:12}}>
        {logs.length === 0 && (
          <div style={{opacity:0.7}}>로그가 없습니다.</div>
        )}
        {logs.map((entry,i) => {
          const palette = logPalette[entry.tone] || logPalette.info;
          return (
            <div key={i} style={{
              display:'flex',
              alignItems:'center',
              gap:10,
              background:palette.bg,
              color:palette.fg,
              padding:'6px 10px',
              borderRadius:8,
              marginBottom:8
            }}>
              <span style={{opacity:0.7, fontVariant:'tabular-nums'}}>{new Date(entry.ts).toLocaleTimeString()}</span>
              <span style={{flex:1}}>{entry.text}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
  
  return (<div style={{padding:18, background:'#f7f7fb', color:'#111'}}>
    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:12}}>
      <div style={{display:'flex', gap:10, alignItems:'center', flexWrap:'wrap'}}>
        <div style={{fontSize:isMobile ? 18 : 22, fontWeight:800}}>⚡ KRW Arbi Control</div>
        <Badge text={status?.running ? 'Running' : (status ? 'Idle' : 'Disconnected')}
               tone={status?.running ? 'info' : (status ? 'default' : 'danger')} />
        {!isMobile && <Badge text={`${status?.symbol ?? '-'}`} tone='info' />}
        {!isMobile && status?.route && <Badge text={status.route} tone='default' />}
      </div>
      <div style={{display:'flex', gap:8, alignItems:'center', fontSize:12, flexWrap:'wrap'}}>
        {!isMobile && <button style={btn()} onClick={refresh}>Refresh</button>}
        <button style={{...btn('primary'), minWidth:isMobile ? 80 : 100}} onClick={predict}>Predict</button>
        <button style={{...btn(), minWidth:isMobile ? 60 : 80}} onClick={start}>Start</button>
        <button style={{...btn(), minWidth:isMobile ? 60 : 80}} onClick={stop}>Stop</button>
      </div>
    </div>

    <div style={layoutMain}>
      <div style={{display:'flex', flexDirection:'column', gap:isMobile ? 10 : 14}}>
        <Card title="Notice Intake" right={<Badge text={`심볼: ${symbol || '-'}`} tone='info' />}>
          <div style={{display:'grid', gap:12}}>
            <div>
              <div style={small}>공지 상세 URL (Upbit/Bithumb)</div>
              <input style={input} placeholder='https://upbit.com/service_center/...'
                     value={noticeUrl} onChange={e => setNoticeUrl(e.target.value)} />
            </div>
            <div style={{display:'grid', gap:12, gridTemplateColumns:isMobile ? '1fr' : '1fr auto'}}>
              <div>
                <div style={small}>Symbol Override</div>
                <input style={input} value={symbol}
                       onChange={e => setSymbol(e.target.value.toUpperCase())} />
              </div>
              <div style={{display:'flex', alignItems:'flex-end', gap:8, flexWrap:'wrap', justifyContent:isMobile ? 'stretch' : 'flex-end'}}>
                <button
                  style={{...btn(), width:isMobile ? '100%' : 120, opacity:monitorLoading ? 0.7 : 1}}
                  onClick={monitor}
                  disabled={monitorLoading}
                >
                  {monitorLoading ? '모니터링 중…' : '모니터'}
                </button>
                <button
                  style={{...btn('primary'), width:isMobile ? '100%' : 140}}
                  onClick={predict}
                >
                  예측 실행
                </button>
              </div>
            </div>
            <div style={{display:'flex', flexDirection:isMobile ? 'column' : 'row', gap:12, alignItems:isMobile ? 'flex-start' : 'center'}}>
              <label style={{display:'flex', alignItems:'center', gap:6, fontSize:12}}>
                <input
                  type="checkbox"
                  checked={monitorAuto}
                  onChange={e => setMonitorAuto(e.target.checked)}
                />
                자동 반복 모니터링
              </label>
              <div style={{display:'flex', alignItems:'center', gap:8}}>
                <span style={small}>주기 (초)</span>
                <select
                  style={{padding:8, border:'1px solid #ddd', borderRadius:10}}
                  value={monitorIntervalSec}
                  onChange={e => setMonitorIntervalSec(Number(e.target.value))}
                  disabled={!monitorAuto}
                >
                  {[10, 15, 30, 45, 60, 90, 120].map(sec => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>
              {monitorAuto && (
                <div style={{fontSize:12, color:'#2563eb'}}>
                  자동 모니터링 활성화됨
                </div>
              )}
            </div>
          </div>
        </Card>

        {monitorData && (
          <Card
            title="Listing Monitor"
            right={
              <div style={{display:'flex', gap:6}}>
                <Badge text={monitorData.notice?.symbol || symbol || '-'} tone='info' />
                <Badge text={monitorAuto ? 'Auto ON' : 'Manual'} tone={monitorAuto ? 'info' : 'default'} />
              </div>
            }
          >
            <div style={{display:'flex', flexDirection:'column', gap:12}}>
              {monitorError && (
                <div style={{fontSize:12, color:'#dc2626'}}>{monitorError}</div>
              )}
              <div style={{fontSize:11, color:'#6b7280'}}>
                마지막 갱신: {(() => {
                  const ts = monitorData.orderbooks?.find((ob: any) => ob.data?.timestamp)?.data?.timestamp;
                  return ts ? new Date(ts).toLocaleTimeString() : '-';
                })()}
              </div>
              <div style={{display:'flex', gap:12, flexWrap:'wrap'}}>
                <Badge text={`마켓 ${ (monitorData.notice?.markets || []).join(' / ') || '-' }`} tone='default' />
                <Badge text={`네트워크 ${ (monitorData.notice?.networks || []).join(', ') || '-' }`} tone='info' />
                <Badge text={monitorData.notice?.tge_detected ? 'TGE 관련' : '일반 상장'} tone={monitorData.notice?.tge_detected ? 'warn' : 'default'} />
              </div>
              {monitorData.notice?.contract_addresses?.length > 0 && (
                <div style={{fontSize:12}}>
                  <div style={{fontWeight:600, marginBottom:4}}>컨트랙트</div>
                  <div style={{display:'flex', flexDirection:'column', gap:4}}>
                    {monitorData.notice.contract_addresses.map((addr: string) => (
                      <code key={addr} style={{background:'#f3f4f6', padding:'4px 8px', borderRadius:6}}>{addr}</code>
                    ))}
                  </div>
                </div>
              )}
              {monitorData.cmc?.premium && monitorData.cmc.premium.pairs && monitorData.cmc.premium.pairs.length > 0 && (
                <div>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6}}>
                    <div style={{fontWeight:600}}>프리미엄 모니터</div>
                    <div style={{fontSize:12, color:'#6b7280'}}>기준가 {fmtNum(monitorData.cmc.premium.reference, 6)} {monitorData.monitor_quote || 'USDT'}</div>
                  </div>
                  <div style={{maxHeight:180, overflow:'auto', border:'1px solid #e5e7eb', borderRadius:10}}>
                    <div style={{display:'grid', gridTemplateColumns:'1.4fr 1fr 1fr', gap:6, padding:'6px 10px', fontSize:11, color:'#6b7280', background:'#f8fafc'}}>
                      <div>거래소 / 마켓</div>
                      <div style={{textAlign:'right'}}>가격</div>
                      <div style={{textAlign:'right'}}>편차</div>
                    </div>
                    {monitorData.cmc.premium.pairs
                      .slice()
                      .sort((a: any, b: any) => Math.abs((b.deviation ?? 0)) - Math.abs((a.deviation ?? 0)))
                      .slice(0, 8)
                      .map((row: any, idx: number) => (
                        <div key={idx} style={{display:'grid', gridTemplateColumns:'1.4fr 1fr 1fr', gap:6, padding:'8px 10px', fontSize:12, background: idx % 2 === 0 ? '#fff' : '#f9fafb'}}>
                          <div>
                            <div style={{fontWeight:600}}>{row.exchange}</div>
                            <div style={{fontSize:11, color:'#6b7280'}}>{row.pair}</div>
                          </div>
                          <div style={{textAlign:'right'}}>{fmtNum(row.price, 6)}</div>
                          <div style={{textAlign:'right', color: (row.deviation ?? 0) >= 0 ? '#dc2626' : '#15803d'}}>
                            {row.deviation !== undefined ? fmtPct(row.deviation) : '-'}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
              <div style={{display:'grid', gap:12, gridTemplateColumns:isMobile ? '1fr' : 'repeat(2, minmax(0,1fr))'}}>
                <div style={{fontSize:12}}>
                  <div style={{fontWeight:600, marginBottom:4}}>가스 스냅샷</div>
                  <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                    {Object.entries(monitorData.gas || {}).map(([chain, value]: [string, any]) => (
                      <Badge key={chain} text={`${chain}: ${typeof value === 'number' ? value.toFixed(1) : value} Gwei`} tone='default' />
                    ))}
                  </div>
                </div>
                <div style={{fontSize:12}}>
                  <div style={{fontWeight:600, marginBottom:4}}>브릿지 힌트</div>
                  <div>네트워크: {(monitorData.bridge_hint?.networks || []).join(', ') || '-'}</div>
                  <div>브릿지 필요 여부: {monitorData.bridge_hint?.needs_bridge ? '필요 가능성 있음' : '직접 입금 가능'}</div>
                </div>
              </div>
              {monitorData.orderbooks && monitorData.orderbooks.length > 0 && (
                <div>
                  <div style={{fontWeight:600, marginBottom:6}}>업비트 오더북 스냅샷</div>
                  <div style={{display:'flex', flexDirection:'column', gap:10}}>
                    {monitorData.orderbooks.slice(0, 2).map((ob: any, idx: number) => (
                      <div key={idx} style={{border:'1px solid #e5e7eb', borderRadius:10, padding:10}}>
                        <div style={{display:'flex', justifyContent:'space-between', marginBottom:4}}>
                          <span style={{fontWeight:600}}>{ob.market}</span>
                          {ob.data?.timestamp && (
                            <span style={{fontSize:11, color:'#6b7280'}}>{new Date(ob.data.timestamp).toLocaleTimeString()}</span>
                          )}
                        </div>
                        {ob.error && (
                          <div style={{fontSize:12, color:'#ef4444'}}>{ob.error}</div>
                        )}
                        {ob.data?.units && ob.data.units.length > 0 && (
                          <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6, fontSize:11, color:'#6b7280', marginBottom:4}}>
                            <div style={{textAlign:'right'}}>매도수량</div>
                            <div style={{textAlign:'right'}}>매도가</div>
                            <div style={{textAlign:'left'}}>매수가</div>
                            <div style={{textAlign:'left'}}>매수수량</div>
                          </div>
                        )}
                        {ob.data?.units?.slice(0,5).map((u: any, i: number) => (
                          <div key={i} style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6, fontSize:12}}>
                            <div style={{textAlign:'right', color:'#b91c1c'}}>{fmtNum(u.ask_size, 3)}</div>
                            <div style={{textAlign:'right', color:'#b91c1c'}}>{fmtNum(u.ask_price, 8)}</div>
                            <div style={{textAlign:'left', color:'#047857'}}>{fmtNum(u.bid_price, 8)}</div>
                            <div style={{textAlign:'left', color:'#047857'}}>{fmtNum(u.bid_size, 3)}</div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        <Card title="Pipeline Flow" right={<Badge text={status?.running ? 'Live' : 'Idle'} tone={status?.running ? 'info' : 'default'} />}>
          <div style={{display:'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0,1fr))' : 'repeat(6,1fr)', gap:12}}>
            {STEPS.map(s => {
              const tone = stepTone(s.key);
              const c = toneColor(tone);
              let subt = '';
              if (tone === 'ok') subt = '완료';
              else if (tone === 'info') subt = '실행중';
              else if (tone === 'warn') subt = '대기(현재)';
              else subt = '대기';
              return (
                <div key={s.key} style={{background:c.bg, color:c.fg, border:'1px solid #e5e7eb',
                                        borderRadius:12, padding:12, display:'flex',
                                        flexDirection:'column', justifyContent:'space-between'}}>
                  <div style={{fontWeight:700}}>{s.label}</div>
                  <div style={{fontSize:12, opacity:.9, marginTop:6, fontWeight:600}}>{subt}</div>
                </div>
              );
            })}
          </div>
          <div style={{marginTop:16}}>
            <div style={{display:'flex', gap:6, alignItems:'center', marginBottom:6}}>
              <div style={{fontSize:12, color:'#6b7280'}}>Progress</div>
              <Badge text={`${Math.round(completionRatio*100)}%`} tone='info' />
            </div>
            <div style={{display:'flex', height:12, borderRadius:999, overflow:'hidden', border:'1px solid #e5e7eb', background:'#f3f4f6'}}>
              {STEPS.map((step, idx) => {
                const tone = stepTone(step.key);
                const {bg} = toneColor(tone);
                return (
                  <div
                    key={step.key}
                    style={{
                      flex:1,
                      background:bg,
                      position:'relative',
                      opacity: idx <= currentStepIndex ? 1 : 0.4,
                      transition:'opacity 0.3s ease'
                    }}
                    title={step.label}
                  >
                    {idx < STEPS.length-1 && (
                      <div style={{position:'absolute', top:0, right:-1, width:2, height:'100%', background:'#f3f4f6'}}/>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card title="Status Board" right={<Badge text={status?.step || '-'} tone={status?.running ? 'info' : 'default'} />}>
          <div style={{display:'grid', gap:12}}>
            <div>
              <div style={small}>Backend Base URL</div>
              <input style={input} value={baseUrl} onChange={e => setBaseUrl(e.target.value)} />
            </div>
            <div style={{display:'grid', gap:12, gridTemplateColumns: isMobile ? 'repeat(2,minmax(0,1fr))' : 'repeat(4,minmax(0,1fr))'}}>
              {statusSnapshot.map((item, idx) => (
                <div key={idx} style={{background:'#fff', border:'1px solid #e5e7eb', borderRadius:12, padding:12}}>
                  <div style={{fontSize:11, color:'#6b7280', marginBottom:4}}>{item.label}</div>
                  <div style={{fontWeight:700, fontSize:14}}>{item.value}</div>
                </div>
              ))}
            </div>
            {Object.keys(gasPrices).length > 0 && (
              <div style={{marginTop:12}}>
                <div style={{fontSize:12, fontWeight:600, marginBottom:6, color:'#6b7280'}}>가스 가격 (Gwei)</div>
                <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                  {Object.entries(gasPrices).map(([chain, price]) => (
                    <GasPrice key={chain} chain={chain} price={price} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card title="Bridge Desk">
          {bridgeMeta && (
            <div style={{marginBottom:12, display:'flex', gap:8, flexWrap:'wrap', fontSize:12}}>
              <Badge text={bridgeMeta.needs_bridge ? '브릿지 필요' : '브릿지 불필요'} tone={bridgeMeta.needs_bridge ? 'warn' : 'ok'} />
              {(bridgeMeta.notes || []).map((note: string, idx: number) => (
                <Badge key={idx} text={note} tone='info' />
              ))}
            </div>
          )}
          <div style={{display:'grid', gridTemplateColumns: isMobile ? 'repeat(2, minmax(0,1fr))' : 'repeat(6, 1fr)', gap:12}}>
            <div>
              <div style={small}>모드</div>
              <select style={input} value={bridgeMode}
                      onChange={e => setBridgeMode(e.target.value)}>
                <option value="auto">Auto (추천)</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <div>
              <div style={small}>선택 (Manual)</div>
              <select style={input}
                      disabled={bridgeMode==="auto"}
                      value={bridgeSel||""}
                      onChange={e => setBridgeSel(e.target.value)}>
                <option value="" disabled>— 후보 선택 —</option>
                {bridgeCands.map(c => (
                  <option key={c.name} value={c.name}>
                    {c.name} (score {c.score})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div style={small}>출발 체인</div>
              <select style={input}
                      value={srcChain}
                      onChange={e => setSrcChain(e.target.value)}>
                {chains.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              {gasPrices[srcChain] && (
                <div style={{fontSize:11, marginTop:4,
                            color: gasPrices[srcChain] > 35 ? '#dc2626' : '#059669'}}>
                  Gas: {gasPrices[srcChain].toFixed(1)} Gwei
                </div>
              )}
            </div>
            <div>
              <div style={small}>도착 체인</div>
              <select style={input}
                      value={dstChain}
                      onChange={e => setDstChain(e.target.value)}>
                {chains.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <div style={small}>토큰</div>
              <input style={input}
                     value={token}
                     onChange={e => setToken(e.target.value.toUpperCase())} />
            </div>
            <div>
              <div style={small}>가스 여력</div>
              <div style={{display:'flex', alignItems:'center', gap:8}}>
                <input type='checkbox'
                       checked={gasOK}
                       onChange={e => setGasOK(e.target.checked)} />
                <span>충분</span>
              </div>
            </div>
          </div>
          <div style={{display:'flex', gap:8, marginTop:10, flexWrap:'wrap'}}>
            <button style={btn()} onClick={bridge}>후보 갱신</button>
            <button style={btn('primary')} onClick={applyBridgeMode}>적용</button>
          </div>
          {bridgeCands.length > 0 && (
            <div style={{marginTop:12}}>
              <div style={{marginBottom:8}}><b>브릿지 후보</b></div>
              {bridgeCands.map(c => (
                <div key={c.name} style={{background:'#fafafa', padding:12,
                                        borderRadius:8, marginBottom:8}}>
                  <div style={{display:'flex', justifyContent:'space-between',
                              alignItems:'center', marginBottom:4}}>
                    <div style={{fontWeight:600}}>{c.name}</div>
                    <Badge text={`Score: ${c.score}`}
                          tone={c.score > 0.8 ? 'ok' : c.score > 0.6 ? 'warn' : 'default'} />
                  </div>
                  <div style={{fontSize:12, color:'#666'}}>
                    <div>ETA: {c.eta_min}분 · Fee: ${c.fee_usd} · Trust: {c.trust}/5</div>
                    {c.score_detail && (
                      <div style={{marginTop:4, color:'#888'}}>
                        {c.score_detail.map((d: string, i: number) => (
                          <span key={i}>{i>0 ? ' · ' : ''}{d}</span>
                        ))}
                      </div>
                    )}
                    {c.supported_chains && (
                      <div style={{marginTop:4, fontSize:11, color:'#4b5563'}}>
                        지원 체인: {c.supported_chains.join(', ')}
                      </div>
                    )}
                    {c.supported_tokens && (
                      <div style={{fontSize:11, color:'#4b5563'}}>
                        지원 토큰: {c.supported_tokens.join(', ')}
                      </div>
                    )}
                  </div>
                  {bridgeStats[c.name] && <BridgeStats stats={bridgeStats[c.name]} />}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div style={columnStack}>
        {portfolio && (
          <Card title="Portfolio Overview" right={<Badge text={`CEX ${portfolio.cex.length} · DEX ${portfolio.dex.length}`} tone='default' />}>
            <div style={{display:'grid', gap:12}}>
              <div>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6}}>
                  <div style={{fontWeight:600, fontSize:13}}>CEX Holdings</div>
                  <button style={{...btn(), opacity: portfolioLoading ? 0.6 : 1}} disabled={portfolioLoading} onClick={() => loadPortfolio()}>
                    {portfolioLoading ? '갱신 중…' : '새로고침'}
                  </button>
                </div>
                {portfolio.cex.length === 0 && <div style={{fontSize:12, color:'#6b7280'}}>등록된 CEX 계정이 없습니다.</div>}
                {portfolio.cex.length > 0 && (
                  <div style={{display:'flex', flexDirection:'column', gap:8}}>
                    {portfolio.cex.map((ex: any, idx: number) => (
                      <div key={idx} style={{border:'1px solid #e2e8f0', borderRadius:10, padding:12}}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
                          <div style={{display:'flex', flexDirection:'column'}}>
                            <span style={{fontWeight:600}}>{ex.name}</span>
                            <span style={{fontSize:11, color:'#6b7280'}}>잔고 {ex.balances?.length || 0}종</span>
                          </div>
                          <div style={{display:'flex', gap:6, alignItems:'center'}}>
                            <Badge text={ex.api_configured ? 'API 연결' : 'API 필요'} tone={ex.api_configured ? 'ok' : 'warn'} />
                            {ex.link && <a href={ex.link} target="_blank" rel="noreferrer" style={{fontSize:12}}>거래소 이동</a>}
                          </div>
                        </div>
                        <div style={{display:'grid', gap:6, fontSize:12}}>
                          {(ex.balances || []).map((bal: any, bidx: number) => (
                            <div key={bidx} style={{display:'flex', justifyContent:'space-between'}}>
                              <span>{bal.asset}</span>
                              <span>{fmtNum(bal.available, 4)}<span style={{color:'#9ca3af'}}> {bal.locked ? `(+${fmtNum(bal.locked,4)} locked)` : ''}</span></span>
                            </div>
                          ))}
                          {(ex.balances || []).length === 0 && (
                            <div style={{textAlign:'center', color:'#6b7280'}}>잔고 정보 없음</div>
                          )}
                        </div>
                        {ex.withdraw && (
                          <div style={{marginTop:8, fontSize:11, color:'#6b7280', display:'flex', gap:8, flexWrap:'wrap'}}>
                            <span>일일 {fmtNum(ex.withdraw.limit_daily,0)}</span>
                            <span>단건 {fmtNum(ex.withdraw.limit_single,0)}</span>
                            <span>상태 {ex.withdraw.status || '-'}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div style={{fontWeight:600, fontSize:13, marginBottom:6}}>DEX Wallets</div>
                {portfolio.dex.length === 0 && <div style={{fontSize:12, color:'#6b7280'}}>등록된 지갑이 없습니다.</div>}
                {portfolio.dex.length > 0 && (
                  <div style={{display:'flex', flexDirection:'column', gap:8}}>
                    {portfolio.dex.map((wallet: any, idx: number) => (
                      <div key={idx} style={{border:'1px solid #e2e8f0', borderRadius:10, padding:12}}>
                        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
                          <div>
                            <div style={{fontWeight:600}}>{wallet.name}</div>
                            <div style={{fontSize:11, color:'#6b7280'}}>
                              {wallet.chain && <Badge text={wallet.chain} tone='info' />} {wallet.address ? `${wallet.address.slice(0,6)}...${wallet.address.slice(-4)}` : '주소 미입력'}
                            </div>
                          </div>
                          {wallet.link && <a href={wallet.link} target="_blank" rel="noreferrer" style={{fontSize:12}}>Explorer</a>}
                        </div>
                        <div style={{display:'grid', gap:6, fontSize:12}}>
                          {(wallet.tokens || []).map((tok: any, tidx: number) => (
                            <div key={tidx} style={{display:'flex', justifyContent:'space-between'}}>
                              <span>{tok.symbol}</span>
                              <span>{fmtNum(tok.balance, 4)}</span>
                            </div>
                          ))}
                          {(wallet.tokens || []).length === 0 && (
                            <div style={{textAlign:'center', color:'#6b7280'}}>토큰 정보 없음</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}

        {predictionSummary && (() => {
          const sum = predictionSummary;
          const badgeTone: BadgeProps['tone'] = sum.has_tge ? 'danger' : (sum.has_dex ? 'info' : 'default');
          const headline = sum.has_tge ? 'TGE 감지' : (sum.has_dex ? 'DEX 기회' : '일반 흐름');
          return (
            <Card title="예측 요약" right={<Badge text={headline} tone={badgeTone} />}>
              <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:8}}>
                <Badge text={`네트워크: ${sum.network}`} />
                <Badge text={`속도: ${sum.speed}`} />
                <Badge text={sum.has_dex ? 'DEX 후보 존재' : 'DEX 없음'} tone={sum.has_dex ? 'info' : 'default'} />
                <Badge text={sum.has_tge ? 'TGE 관련' : 'TGE 미감지'} tone={sum.has_tge ? 'danger' : 'default'} />
              </div>
              {sum.tge_terms?.length > 0 && (
                <div style={{fontSize:12, marginBottom:8}}>
                  <b>TGE 키워드:</b> {sum.tge_terms.join(', ')}
                </div>
              )}
              {sum.notes?.length > 0 && (
                <div style={{fontSize:12, color:'#555', marginBottom:8}}>
                  {sum.notes.map((n: string, idx: number) => (
                    <div key={idx}>- {n}</div>
                  ))}
                </div>
              )}
              {dexOps.length > 0 && (
                <div>
                  <div style={{fontWeight:600, marginBottom:4}}>DEX 후보</div>
                  {dexOps.map((d, idx) => (
                    <div key={idx} style={{fontSize:12, marginBottom:4}}>
                      <a href={d.url} target="_blank" rel="noreferrer">{d.name}</a> · {d.network}
                    </div>
                  ))}
                </div>
              )}
              {caseMatches.length > 0 && (
                <div style={{marginTop:12}}>
                  <div style={{fontWeight:600, marginBottom:6}}>유사 복기 사례</div>
                  <div style={{display:'flex', flexDirection:'column', gap:10}}>
                    {caseMatches.map((item, idx) => {
                      const sections = item.sections || {};
                      return (
                        <div key={idx} style={{border:'1px solid #e5e7eb', borderRadius:10, padding:10, fontSize:12}}>
                          <div style={{display:'flex', justifyContent:'space-between', gap:8, flexWrap:'wrap', marginBottom:6}}>
                            <div style={{display:'flex', flexDirection:'column'}}>
                              <span style={{fontWeight:600}}>{item.title}</span>
                              {item.created && <span style={{fontSize:11, color:'#6b7280'}}>{item.created}</span>}
                            </div>
                            <div style={{display:'flex', gap:6, flexWrap:'wrap', alignItems:'center'}}>
                              {(item.networks || []).map((net: string) => (
                                <Badge key={net} text={net} tone='info' />
                              ))}
                              {(item.exchanges || []).map((ex: string) => (
                                <Badge key={ex} text={ex} tone='default' />
                              ))}
                            </div>
                          </div>
                          {item.source && (
                            <div style={{fontSize:11, marginBottom:6}}>
                              <a href={item.source} target="_blank" rel="noreferrer">원문 보기</a>
                            </div>
                          )}
                          {sections.bridge && (
                            <div style={{marginBottom:4}}>
                              <span style={{fontWeight:600}}>브릿지:</span> {shortText(sections.bridge, 200)}
                            </div>
                          )}
                          {sections.strategy && (
                            <div style={{marginBottom:4}}>
                              <span style={{fontWeight:600}}>전략:</span> {shortText(sections.strategy, 200)}
                            </div>
                          )}
                          {sections.risk && (
                            <div style={{marginBottom:4}}>
                              <span style={{fontWeight:600}}>리스크/단상:</span> {shortText(sections.risk, 200)}
                            </div>
                          )}
                          {sections.timeline && (
                            <div style={{fontSize:11, color:'#6b7280'}}>
                              {shortText(sections.timeline, 180)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          );
        })()}

        <Card title="Price Monitor" right={<Badge text={`${portfolio?.tickers?.length || 0} symbols`} tone='info' />}>
          {portfolioLoading && <div style={{fontSize:12, color:'#6b7280'}}>가격 정보를 갱신하는 중입니다…</div>}
          {(!portfolio?.tickers || portfolio.tickers.length === 0) && (
            <div style={{fontSize:12, color:'#6b7280'}}>모니터링 대상 티커가 없습니다.</div>
          )}
          {portfolio?.tickers?.length > 0 && (
            <div style={{maxHeight:260, overflow:'auto', border:'1px solid #e5e7eb', borderRadius:12}}>
              <div style={{display:'grid', gridTemplateColumns:'1.5fr 1fr 1fr 1fr', gap:6, padding:'8px 12px', fontSize:11, color:'#6b7280', background:'#f8fafc'}}>
                <div>Symbol</div>
                <div style={{textAlign:'right'}}>CEX Price</div>
                <div style={{textAlign:'right'}}>DEX Price</div>
                <div style={{textAlign:'right'}}>Deviation</div>
              </div>
              {portfolio.tickers.map((row: any, idx: number) => {
                const diffColor = row.diff === null || row.diff === undefined ? '#6b7280' : row.diff > 0 ? '#dc2626' : row.diff < 0 ? '#16a34a' : '#111827';
                const cexLabel = row.cex?.type ? row.cex.type.toUpperCase() : 'CEX';
                const dexLabel = row.dex?.source ? String(row.dex.source).toUpperCase() : 'DEX';
                return (
                  <div key={idx} style={{display:'grid', gridTemplateColumns:'1.5fr 1fr 1fr 1fr', gap:6, padding:'10px 12px', fontSize:12, background: idx % 2 === 0 ? '#fff' : '#f9fafb'}}>
                    <div style={{display:'flex', flexDirection:'column', gap:4}}>
                      <span style={{fontWeight:600}}>{row.symbol}</span>
                      <span style={{fontSize:11, display:'flex', gap:6, flexWrap:'wrap'}}>
                        <Badge text={cexLabel} tone='default' />
                        <Badge text={dexLabel} tone='info' />
                        {row.cex?.link && <a href={row.cex.link} target="_blank" rel="noreferrer">CEX 링크</a>}
                        {row.dex?.link && <a href={row.dex.link} target="_blank" rel="noreferrer">DEX 링크</a>}
                      </span>
                      {row.note && <span style={{fontSize:10, color:'#9ca3af'}}>{row.note}</span>}
                    </div>
                    <div style={{textAlign:'right', color:'#111827'}}>{row.cex?.price ? fmtNum(row.cex.price, 4) : '-'}</div>
                    <div style={{textAlign:'right', color:'#111827'}}>{row.dex?.price ? fmtNum(row.dex.price, 4) : '-'}</div>
                    <div style={{textAlign:'right', color: diffColor}}>
                      {row.diff !== null && row.diff !== undefined ? fmtNum(row.diff, 4) : '-'}
                      {row.diff_pct !== null && row.diff_pct !== undefined ? ` (${fmtNum(row.diff_pct,2)}%)` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card title="Upbit Orderbook" right={<Badge text={orderbook?.market || status?.market || '-'} tone='default' />}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:8}}>
            <div style={{fontSize:12, color:'#6b7280'}}>
              총 호가량 Ask {fmtNum(orderbook?.total_ask_size, 3)} · Bid {fmtNum(orderbook?.total_bid_size, 3)}
            </div>
            <button
              style={{...btn(), opacity: orderbookLoading ? 0.6 : 1}}
              onClick={() => loadOrderbook()}
              disabled={orderbookLoading}
            >
              {orderbookLoading ? '불러오는 중…' : '새로고침'}
            </button>
          </div>
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:6, fontSize:11, color:'#6b7280', marginBottom:4}}>
            <div style={{textAlign:'right'}}>Ask Size</div>
            <div style={{textAlign:'right'}}>Ask Price</div>
            <div style={{textAlign:'left'}}>Bid Price</div>
            <div style={{textAlign:'left'}}>Bid Size</div>
          </div>
          <div style={{maxHeight:220, overflow:'auto', border:'1px solid #e5e7eb', borderRadius:10}}>
            {(orderbook?.units || []).slice(0,12).map((unit: any, idx: number) => (
              <div key={idx} style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:6, padding:'6px 10px',
                background: idx % 2 === 0 ? '#fafafa' : '#fff', fontSize:12}}>
                <div style={{textAlign:'right', color:'#b91c1c'}}>{fmtNum(unit.ask_size,3)}</div>
                <div style={{textAlign:'right', color:'#b91c1c'}}>{fmtNum(unit.ask_price,1)}</div>
                <div style={{textAlign:'left', color:'#047857'}}>{fmtNum(unit.bid_price,1)}</div>
                <div style={{textAlign:'left', color:'#047857'}}>{fmtNum(unit.bid_size,3)}</div>
              </div>
            ))}
            {(!orderbook?.units || orderbook.units.length === 0) && (
              <div style={{padding:12, textAlign:'center', color:'#6b7280', fontSize:12}}>
                오더북 데이터를 불러오지 못했습니다.
              </div>
            )}
          </div>
          {orderbook?.timestamp && (
            <div style={{marginTop:6, fontSize:11, color:'#9ca3af'}}>
              업데이트: {new Date(orderbook.timestamp).toLocaleTimeString()}
            </div>
          )}
        </Card>

        {!isWide && (
          <Card
            title="정보 패널"
            right={<Badge text={rightPanelTab === 'guides' ? '가이드' : rightPanelTab === 'tge' ? 'TGE' : rightPanelTab === 'history' ? '히스토리' : '로그'} tone='info' />}
          >
            <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:16}}>
              <button
                style={guideTabBtn(rightPanelTab === 'guides')}
                onClick={() => setRightPanelTab('guides')}
              >
                실행 가이드
              </button>
              <button
                style={guideTabBtn(rightPanelTab === 'tge')}
                onClick={() => setRightPanelTab('tge')}
              >
                TGE 감시
              </button>
              <button
                style={guideTabBtn(rightPanelTab === 'history')}
                onClick={() => setRightPanelTab('history')}
              >
                과거 케이스
              </button>
              <button
                style={guideTabBtn(rightPanelTab === 'logs')}
                onClick={() => setRightPanelTab('logs')}
              >
                로그
              </button>
            </div>
            {rightPanelTab === 'guides' && executionGuidesCard && <div style={{marginTop:-16}}>{executionGuidesCard.props.children}</div>}
            {rightPanelTab === 'tge' && <div style={{marginTop:-16}}>{tgeCard.props.children}</div>}
            {rightPanelTab === 'history' && pastCasesCard && <div style={{marginTop:-16}}>{pastCasesCard.props.children}</div>}
            {rightPanelTab === 'logs' && <div style={{marginTop:-16}}>{logsCard.props.children}</div>}
          </Card>
        )}
      </div>
      {(!isMobile && isWide) && (
        <div style={tertiaryStack}>
          <Card
            title="정보 패널"
            right={<Badge text={rightPanelTab === 'guides' ? '가이드' : rightPanelTab === 'tge' ? 'TGE' : rightPanelTab === 'history' ? '히스토리' : '로그'} tone='info' />}
          >
            <div style={{display:'flex', gap:8, flexWrap:'wrap', marginBottom:16}}>
              <button
                style={guideTabBtn(rightPanelTab === 'guides')}
                onClick={() => setRightPanelTab('guides')}
              >
                실행 가이드
              </button>
              <button
                style={guideTabBtn(rightPanelTab === 'tge')}
                onClick={() => setRightPanelTab('tge')}
              >
                TGE 감시
              </button>
              <button
                style={guideTabBtn(rightPanelTab === 'history')}
                onClick={() => setRightPanelTab('history')}
              >
                과거 케이스
              </button>
              <button
                style={guideTabBtn(rightPanelTab === 'logs')}
                onClick={() => setRightPanelTab('logs')}
              >
                로그
              </button>
            </div>
            {rightPanelTab === 'guides' && executionGuidesCard && <div style={{marginTop:-16}}>{executionGuidesCard.props.children}</div>}
            {rightPanelTab === 'tge' && <div style={{marginTop:-16}}>{tgeCard.props.children}</div>}
            {rightPanelTab === 'history' && pastCasesCard && <div style={{marginTop:-16}}>{pastCasesCard.props.children}</div>}
            {rightPanelTab === 'logs' && <div style={{marginTop:-16}}>{logsCard.props.children}</div>}
          </Card>
        </div>
      )}
    </div>
  </div>);

}
