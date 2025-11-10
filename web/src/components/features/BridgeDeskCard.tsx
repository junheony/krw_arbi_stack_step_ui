import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { BridgeCandidate } from '../../types';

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
    <div className="text-xs text-gray-600 mt-2 bg-gray-50 p-2 rounded">
      <div className="mb-1 font-semibold">최근 통계</div>
      <div className="grid grid-cols-3 gap-2">
        <div>24시간 신뢰도: {(stats.reliability_24h * 100).toFixed(1)}%</div>
        <div>1시간 신뢰도: {(stats.reliability_1h * 100).toFixed(1)}%</div>
        <div>평균 소요: {stats.avg_duration_min}분</div>
      </div>
      <div className="mt-1 text-[11px]">
        {stats.recent_events?.map((e, i) => (
          <div key={i} className={e.status === 'success' ? 'text-green-800' : 'text-red-800'}>
            {e.time} - {e.status}
            {e.error ? `: ${e.error}` : ''} ({e.duration}s)
          </div>
        ))}
      </div>
    </div>
  );
};

const CHAINS = ['ETH', 'SOL', 'ARB', 'BASE', 'BSC', 'KLAYTN'];

interface BridgeDeskCardProps {
  bridgeMode: string;
  bridgeSel?: string;
  bridgeCands: BridgeCandidate[];
  srcChain: string;
  dstChain: string;
  token: string;
  gasOK: boolean;
  gasPrices: Record<string, number>;
  bridgeMeta?: any;
  bridgeStats: Record<string, any>;
  onBridgeModeChange: (mode: string) => void;
  onBridgeSelChange: (sel: string) => void;
  onSrcChainChange: (chain: string) => void;
  onDstChainChange: (chain: string) => void;
  onTokenChange: (token: string) => void;
  onGasOKChange: (ok: boolean) => void;
  onRefreshCandidates: () => void;
  onApplyBridgeMode: () => void;
  isMobile?: boolean;
}

export const BridgeDeskCard: React.FC<BridgeDeskCardProps> = ({
  bridgeMode,
  bridgeSel,
  bridgeCands,
  srcChain,
  dstChain,
  token,
  gasOK,
  gasPrices,
  bridgeMeta,
  bridgeStats,
  onBridgeModeChange,
  onBridgeSelChange,
  onSrcChainChange,
  onDstChainChange,
  onTokenChange,
  onGasOKChange,
  onRefreshCandidates,
  onApplyBridgeMode,
  isMobile = false,
}) => {
  return (
    <Card title="Bridge Desk">
      {bridgeMeta && (
        <div className="mb-3 flex gap-2 flex-wrap text-xs">
          <Badge
            text={bridgeMeta.needs_bridge ? '브릿지 필요' : '브릿지 불필요'}
            tone={bridgeMeta.needs_bridge ? 'warn' : 'ok'}
          />
          {(bridgeMeta.notes || []).map((note: string, idx: number) => (
            <Badge key={idx} text={note} tone="info" />
          ))}
        </div>
      )}

      <div className={`grid gap-3 mb-3 ${isMobile ? 'grid-cols-2' : 'grid-cols-6'}`}>
        <div>
          <div className="text-xs text-gray-600 mb-1">모드</div>
          <select
            className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm"
            value={bridgeMode}
            onChange={(e) => onBridgeModeChange(e.target.value)}
          >
            <option value="auto">Auto (추천)</option>
            <option value="manual">Manual</option>
          </select>
        </div>

        <div>
          <div className="text-xs text-gray-600 mb-1">선택 (Manual)</div>
          <select
            className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm disabled:opacity-50"
            disabled={bridgeMode === 'auto'}
            value={bridgeSel || ''}
            onChange={(e) => onBridgeSelChange(e.target.value)}
          >
            <option value="" disabled>
              — 후보 선택 —
            </option>
            {bridgeCands.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} (score {c.score})
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="text-xs text-gray-600 mb-1">출발 체인</div>
          <select
            className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm"
            value={srcChain}
            onChange={(e) => onSrcChainChange(e.target.value)}
          >
            {CHAINS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {gasPrices[srcChain] && (
            <div
              className={`text-[11px] mt-1 ${
                gasPrices[srcChain] > 35 ? 'text-red-600' : 'text-green-600'
              }`}
            >
              Gas: {gasPrices[srcChain].toFixed(1)} Gwei
            </div>
          )}
        </div>

        <div>
          <div className="text-xs text-gray-600 mb-1">도착 체인</div>
          <select
            className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm"
            value={dstChain}
            onChange={(e) => onDstChainChange(e.target.value)}
          >
            {CHAINS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="text-xs text-gray-600 mb-1">토큰</div>
          <input
            className="w-full px-2 py-2 border border-gray-300 rounded-lg text-sm"
            value={token}
            onChange={(e) => onTokenChange(e.target.value.toUpperCase())}
          />
        </div>

        <div>
          <div className="text-xs text-gray-600 mb-1">가스 여력</div>
          <div className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              checked={gasOK}
              onChange={(e) => onGasOKChange(e.target.checked)}
              className="cursor-pointer"
            />
            <span className="text-sm">충분</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <Button variant="default" onClick={onRefreshCandidates}>
          후보 갱신
        </Button>
        <Button variant="primary" onClick={onApplyBridgeMode}>
          적용
        </Button>
      </div>

      {bridgeCands.length > 0 && (
        <div className="mt-3">
          <div className="mb-2 font-semibold">브릿지 후보</div>
          {bridgeCands.map((c) => (
            <div key={c.name} className="bg-gray-50 p-3 rounded-lg mb-2">
              <div className="flex justify-between items-center mb-1">
                <div className="font-semibold">{c.name}</div>
                <Badge
                  text={`Score: ${c.score}`}
                  tone={c.score > 0.8 ? 'ok' : c.score > 0.6 ? 'warn' : 'default'}
                />
              </div>
              <div className="text-xs text-gray-600">
                <div>
                  ETA: {c.eta_min}분 · Fee: ${c.fee_usd} · Trust: {c.trust}/5
                </div>
                {c.score_detail && (
                  <div className="mt-1 text-gray-500">
                    {c.score_detail.map((d: string, i: number) => (
                      <span key={i}>
                        {i > 0 ? ' · ' : ''}
                        {d}
                      </span>
                    ))}
                  </div>
                )}
                {c.supported_chains && (
                  <div className="mt-1 text-[11px] text-gray-700">
                    지원 체인: {c.supported_chains.join(', ')}
                  </div>
                )}
                {c.supported_tokens && (
                  <div className="text-[11px] text-gray-700">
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
  );
};
