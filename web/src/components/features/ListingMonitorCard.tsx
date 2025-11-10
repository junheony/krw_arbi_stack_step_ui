import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { MonitorData } from '../../types';
import { formatNumber as fmtNum, formatPercent as fmtPct } from '../../utils/formatters';

interface ListingMonitorCardProps {
  monitorData: MonitorData | null;
  symbol: string;
  monitorAuto: boolean;
  monitorError?: string | null;
  isMobile?: boolean;
}

export const ListingMonitorCard: React.FC<ListingMonitorCardProps> = ({
  monitorData,
  symbol,
  monitorAuto,
  monitorError,
  isMobile = false,
}) => {
  if (!monitorData) return null;

  const lastUpdate = (() => {
    const ts = monitorData.orderbooks?.find((ob: any) => ob.data?.timestamp)?.data?.timestamp;
    return ts ? new Date(ts).toLocaleTimeString() : '-';
  })();

  return (
    <Card
      title="Listing Monitor"
      right={
        <div className="flex gap-2">
          <Badge text={monitorData.notice?.symbol || symbol || '-'} tone="info" />
          <Badge text={monitorAuto ? 'Auto ON' : 'Manual'} tone={monitorAuto ? 'info' : 'default'} />
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {monitorError && <div className="text-xs text-red-600">{monitorError}</div>}

        <div className="text-[11px] text-gray-500">마지막 갱신: {lastUpdate}</div>

        <div className="flex gap-3 flex-wrap">
          <Badge
            text={`마켓 ${(monitorData.notice?.markets || []).join(' / ') || '-'}`}
            tone="default"
          />
          <Badge
            text={`네트워크 ${(monitorData.notice?.networks || []).join(', ') || '-'}`}
            tone="info"
          />
          <Badge
            text={monitorData.notice?.tge_detected ? 'TGE 관련' : '일반 상장'}
            tone={monitorData.notice?.tge_detected ? 'warn' : 'default'}
          />
        </div>

        {monitorData.notice?.contract_addresses && monitorData.notice.contract_addresses.length > 0 && (
          <div className="text-xs">
            <div className="font-semibold mb-1">컨트랙트</div>
            <div className="flex flex-col gap-1">
              {monitorData.notice.contract_addresses!.map((addr: string) => (
                <code key={addr} className="bg-gray-100 px-2 py-1 rounded text-[10px]">
                  {addr}
                </code>
              ))}
            </div>
          </div>
        )}

        {monitorData.cmc?.premium &&
          monitorData.cmc.premium.pairs &&
          monitorData.cmc.premium.pairs.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <div className="font-semibold">프리미엄 모니터</div>
                <div className="text-xs text-gray-500">
                  기준가 {fmtNum(monitorData.cmc.premium.reference, 6)}{' '}
                  {monitorData.monitor_quote || 'USDT'}
                </div>
              </div>
              <div className="max-h-[180px] overflow-auto border border-gray-200 rounded-lg">
                <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2 px-3 py-2 text-[11px] text-gray-500 bg-gray-50">
                  <div>거래소 / 마켓</div>
                  <div className="text-right">가격</div>
                  <div className="text-right">편차</div>
                </div>
                {monitorData.cmc.premium.pairs
                  .slice()
                  .sort((a: any, b: any) => Math.abs(b.deviation ?? 0) - Math.abs(a.deviation ?? 0))
                  .slice(0, 8)
                  .map((row: any, idx: number) => (
                    <div
                      key={idx}
                      className={`grid grid-cols-[1.4fr_1fr_1fr] gap-2 px-3 py-2 text-xs ${
                        idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <div>
                        <div className="font-semibold">{row.exchange}</div>
                        <div className="text-[11px] text-gray-500">{row.pair}</div>
                      </div>
                      <div className="text-right">{fmtNum(row.price, 6)}</div>
                      <div
                        className={`text-right ${
                          (row.deviation ?? 0) >= 0 ? 'text-red-600' : 'text-green-700'
                        }`}
                      >
                        {row.deviation !== undefined ? fmtPct(row.deviation) : '-'}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-2'}`}>
          <div className="text-xs">
            <div className="font-semibold mb-1">가스 스냅샷</div>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(monitorData.gas || {}).map(([chain, value]: [string, any]) => (
                <Badge
                  key={chain}
                  text={`${chain}: ${typeof value === 'number' ? value.toFixed(1) : value} Gwei`}
                  tone="default"
                />
              ))}
            </div>
          </div>
          <div className="text-xs">
            <div className="font-semibold mb-1">브릿지 힌트</div>
            <div>네트워크: {(monitorData.bridge_hint?.networks || []).join(', ') || '-'}</div>
            <div>
              브릿지 필요 여부:{' '}
              {monitorData.bridge_hint?.needs_bridge ? '필요 가능성 있음' : '직접 입금 가능'}
            </div>
          </div>
        </div>

        {monitorData.orderbooks && monitorData.orderbooks.length > 0 && (
          <div>
            <div className="font-semibold mb-2">업비트 오더북 스냅샷</div>
            <div className="flex flex-col gap-3">
              {monitorData.orderbooks.slice(0, 2).map((ob: any, idx: number) => (
                <div key={idx} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex justify-between mb-1">
                    <span className="font-semibold">{ob.market}</span>
                    {ob.data?.timestamp && (
                      <span className="text-[11px] text-gray-500">
                        {new Date(ob.data.timestamp).toLocaleTimeString()}
                      </span>
                    )}
                  </div>
                  {ob.error && <div className="text-xs text-red-500">{ob.error}</div>}
                  {ob.data?.units && ob.data.units.length > 0 && (
                    <>
                      <div className="grid grid-cols-4 gap-2 text-[11px] text-gray-500 mb-1">
                        <div className="text-right">매도수량</div>
                        <div className="text-right">매도가</div>
                        <div className="text-left">매수가</div>
                        <div className="text-left">매수수량</div>
                      </div>
                      {ob.data.units.slice(0, 5).map((u: any, i: number) => (
                        <div key={i} className="grid grid-cols-4 gap-2 text-xs">
                          <div className="text-right text-red-700">{fmtNum(u.ask_size, 3)}</div>
                          <div className="text-right text-red-700">{fmtNum(u.ask_price, 8)}</div>
                          <div className="text-left text-green-700">{fmtNum(u.bid_price, 8)}</div>
                          <div className="text-left text-green-700">{fmtNum(u.bid_size, 3)}</div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
