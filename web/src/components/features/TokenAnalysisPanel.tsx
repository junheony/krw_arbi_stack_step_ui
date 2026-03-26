import React from 'react';

export interface TokenAnalysis {
  symbol: string;
  name?: string;
  // CEX availability
  cex: {
    upbit: { available: boolean; pair?: string; depositEnabled?: boolean; withdrawEnabled?: boolean };
    bithumb: { available: boolean; pair?: string };
    binance: { available: boolean; pair?: string; futuresAvailable?: boolean };
    bybit: { available: boolean; pair?: string; futuresAvailable?: boolean };
    coinbase: { available: boolean; pair?: string };
  };
  // DEX liquidity
  dex: {
    jupiter?: { liquidity: number; slippage1k?: number; network: 'SOL' };
    uniswap?: { liquidity: number; slippage1k?: number; network: 'ETH' };
    pancakeswap?: { liquidity: number; slippage1k?: number; network: 'BSC' };
    raydium?: { liquidity: number; slippage1k?: number; network: 'SOL' };
  };
  // TGE/Airdrop info
  tge?: {
    active: boolean;
    platform?: string;
    startDate?: string;
    endDate?: string;
    type: 'launchpad' | 'launchpool' | 'airdrop' | 'ido' | 'ieo';
  };
  // Supply info
  supply?: {
    circulating: number;
    total: number;
    maxSupply?: number;
    circulatingRatio: number;
  };
  // Risk assessment
  riskScore: number; // 0-100
  riskFactors: string[];
  // Recommended route
  recommendedRoute: 'TGE_PREBUY' | 'DEX_PREBUY' | 'FUTURES_HEDGE' | 'CEX_TO_CEX';
  loading?: boolean;
}

interface TokenAnalysisPanelProps {
  analysis: TokenAnalysis | null;
  isLoading?: boolean;
  onRefresh?: () => void;
}

const formatNumber = (num: number | null | undefined): string => {
  if (num == null) return '-';
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return num.toFixed(2);
};

const formatUSD = (num: number | null | undefined): string => {
  if (num == null) return '-';
  return '$' + formatNumber(num);
};

export const TokenAnalysisPanel: React.FC<TokenAnalysisPanelProps> = ({
  analysis,
  isLoading,
  onRefresh,
}) => {
  if (isLoading) {
    return (
      <div className="p-4 flex flex-col items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-trade-accent border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-trade-neutral">토큰 분석 중...</p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="p-4 flex flex-col items-center justify-center h-64 text-trade-neutral">
        <svg className="w-12 h-12 mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <p className="text-sm">공지를 선택하면 토큰 분석이 시작됩니다</p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 overflow-y-auto">
      {/* Header with symbol and risk score */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-white">{analysis.symbol}</h3>
          {analysis.name && <p className="text-xs text-trade-neutral">{analysis.name}</p>}
        </div>
        <div className="flex items-center gap-2">
          <RiskBadge score={analysis.riskScore} />
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-1.5 hover:bg-surface-2 rounded transition-colors"
            >
              <svg className="w-4 h-4 text-trade-neutral" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Recommended Route */}
      <div className="p-3 bg-surface-2 rounded-lg">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs text-trade-neutral">추천 경로</span>
        </div>
        <RouteBadge route={analysis.recommendedRoute} />
      </div>

      {/* CEX Availability Matrix */}
      <div>
        <h4 className="text-xs font-medium text-trade-neutral mb-2">CEX 거래소</h4>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(analysis.cex).map(([exchange, data]) => (
            <div
              key={exchange}
              className={`p-2 rounded-lg border ${
                data.available ? 'border-up/30 bg-up/5' : 'border-surface-3 bg-surface-2'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium capitalize">{exchange}</span>
                {data.available ? (
                  <svg className="w-4 h-4 text-up" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-trade-neutral" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
              </div>
              {data.available && (
                <div className="mt-1 flex gap-1 flex-wrap">
                  {data.pair && (
                    <span className="text-[10px] px-1 py-0.5 bg-surface-3 rounded text-trade-neutral">{data.pair}</span>
                  )}
                  {'futuresAvailable' in data && data.futuresAvailable && (
                    <span className="text-[10px] px-1 py-0.5 bg-trade-accent/20 rounded text-trade-accent">선물</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* DEX Liquidity */}
      <div>
        <h4 className="text-xs font-medium text-trade-neutral mb-2">DEX 유동성</h4>
        <div className="space-y-2">
          {Object.entries(analysis.dex).map(([dex, data]) => data && (
            <div key={dex} className="p-2 bg-surface-2 rounded-lg">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium capitalize">{dex}</span>
                  <span className="text-[10px] px-1 py-0.5 bg-surface-3 rounded text-trade-neutral">{data.network}</span>
                </div>
                <span className="text-xs text-trade-accent">{formatUSD(data.liquidity)}</span>
              </div>
              {/* Liquidity bar */}
              <div className="h-1.5 bg-surface-3 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-trade-accent to-up rounded-full"
                  style={{ width: `${Math.min((data.liquidity / 1000000) * 100, 100)}%` }}
                />
              </div>
              {data.slippage1k != null && (
                <div className="mt-1 text-[10px] text-trade-neutral">
                  $1K 슬리피지: {(data.slippage1k ?? 0).toFixed(2)}%
                </div>
              )}
            </div>
          ))}
          {Object.keys(analysis.dex).length === 0 && (
            <div className="p-3 bg-surface-2 rounded-lg text-center text-xs text-trade-neutral">
              DEX 유동성 없음
            </div>
          )}
        </div>
      </div>

      {/* TGE Info */}
      {analysis.tge && (
        <div className="p-3 bg-trade-accent/10 border border-trade-accent/30 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-trade-accent">🚀</span>
            <span className="text-sm font-medium text-trade-accent">TGE 감지</span>
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-trade-neutral">유형</span>
              <span className="text-white capitalize">{analysis.tge.type}</span>
            </div>
            {analysis.tge.platform && (
              <div className="flex justify-between">
                <span className="text-trade-neutral">플랫폼</span>
                <span className="text-white">{analysis.tge.platform}</span>
              </div>
            )}
            {analysis.tge.startDate && (
              <div className="flex justify-between">
                <span className="text-trade-neutral">시작일</span>
                <span className="text-white">{analysis.tge.startDate}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Supply Info */}
      {analysis.supply && (
        <div>
          <h4 className="text-xs font-medium text-trade-neutral mb-2">공급량</h4>
          <div className="p-3 bg-surface-2 rounded-lg space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-trade-neutral">유통량</span>
              <span className="text-white">{formatNumber(analysis.supply.circulating)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-trade-neutral">총 공급량</span>
              <span className="text-white">{formatNumber(analysis.supply.total)}</span>
            </div>
            {analysis.supply.circulatingRatio != null && (
              <div className="flex justify-between text-xs">
                <span className="text-trade-neutral">유통 비율</span>
                <span className={(analysis.supply.circulatingRatio ?? 0) > 0.5 ? 'text-up' : 'text-down'}>
                  {((analysis.supply.circulatingRatio ?? 0) * 100).toFixed(1)}%
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Risk Factors */}
      {analysis.riskFactors.length > 0 && (
        <div>
          <h4 className="text-xs font-medium text-trade-neutral mb-2">위험 요소</h4>
          <div className="space-y-1">
            {analysis.riskFactors.map((factor, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <span className="text-down">⚠</span>
                <span className="text-gray-300">{factor}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const RiskBadge: React.FC<{ score: number }> = ({ score }) => {
  const color = score <= 30 ? 'text-up bg-up/10' : score <= 60 ? 'text-trade-accent bg-trade-accent/10' : 'text-down bg-down/10';
  const label = score <= 30 ? '저위험' : score <= 60 ? '중위험' : '고위험';

  return (
    <div className={`px-2 py-1 rounded text-xs font-medium ${color}`}>
      {label} ({score})
    </div>
  );
};

const RouteBadge: React.FC<{ route: TokenAnalysis['recommendedRoute'] }> = ({ route }) => {
  const routeConfig = {
    TGE_PREBUY: { label: 'TGE 선매수', color: 'text-trade-accent bg-trade-accent/20', icon: '🚀' },
    DEX_PREBUY: { label: 'DEX 선매수', color: 'text-up bg-up/20', icon: '💎' },
    FUTURES_HEDGE: { label: '선물 헤지', color: 'text-blue-400 bg-blue-400/20', icon: '📊' },
    CEX_TO_CEX: { label: 'CEX 간 차익', color: 'text-trade-neutral bg-surface-3', icon: '🔄' },
  };

  const config = routeConfig[route];

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${config.color}`}>
      <span>{config.icon}</span>
      <span className="text-sm font-medium">{config.label}</span>
    </div>
  );
};

export default TokenAnalysisPanel;
