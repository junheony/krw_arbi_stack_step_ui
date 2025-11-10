import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Portfolio } from '../../types';
import { formatNumber as fmtNum } from '../../utils/formatters';

interface PriceMonitorCardProps {
  portfolio: Portfolio | null;
  portfolioLoading: boolean;
}

export const PriceMonitorCard: React.FC<PriceMonitorCardProps> = ({
  portfolio,
  portfolioLoading,
}) => {
  return (
    <Card title="Price Monitor" right={<Badge text={`${portfolio?.tickers?.length || 0} symbols`} tone="info" />}>
      {portfolioLoading && (
        <div className="text-xs text-gray-500">가격 정보를 갱신하는 중입니다…</div>
      )}

      {(!portfolio?.tickers || portfolio.tickers.length === 0) && !portfolioLoading && (
        <div className="text-xs text-gray-500">모니터링 대상 티커가 없습니다.</div>
      )}

      {portfolio?.tickers && portfolio.tickers.length > 0 && (
        <div className="max-h-[260px] overflow-auto border border-gray-200 rounded-xl">
          <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr] gap-2 px-3 py-2 text-[11px] text-gray-500 bg-gray-50 sticky top-0">
            <div>Symbol</div>
            <div className="text-right">CEX Price</div>
            <div className="text-right">DEX Price</div>
            <div className="text-right">Deviation</div>
          </div>

          {portfolio.tickers.map((row: any, idx: number) => {
            const diffColor =
              row.diff === null || row.diff === undefined
                ? 'text-gray-500'
                : row.diff > 0
                ? 'text-red-600'
                : row.diff < 0
                ? 'text-green-600'
                : 'text-gray-900';
            const cexLabel = row.cex?.type ? row.cex.type.toUpperCase() : 'CEX';
            const dexLabel = row.dex?.source ? String(row.dex.source).toUpperCase() : 'DEX';

            return (
              <div
                key={idx}
                className={`grid grid-cols-[1.5fr_1fr_1fr_1fr] gap-2 px-3 py-3 text-xs ${
                  idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                }`}
              >
                <div className="flex flex-col gap-1">
                  <span className="font-semibold">{row.symbol}</span>
                  <span className="text-[11px] flex gap-2 flex-wrap">
                    <Badge text={cexLabel} tone="default" />
                    <Badge text={dexLabel} tone="info" />
                    {row.cex?.link && (
                      <a
                        href={row.cex.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        CEX 링크
                      </a>
                    )}
                    {row.dex?.link && (
                      <a
                        href={row.dex.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        DEX 링크
                      </a>
                    )}
                  </span>
                  {row.note && <span className="text-[10px] text-gray-400">{row.note}</span>}
                </div>

                <div className="text-right text-gray-900">
                  {row.cex?.price ? fmtNum(row.cex.price, 4) : '-'}
                </div>

                <div className="text-right text-gray-900">
                  {row.dex?.price ? fmtNum(row.dex.price, 4) : '-'}
                </div>

                <div className={`text-right ${diffColor}`}>
                  {row.diff !== null && row.diff !== undefined ? fmtNum(row.diff, 4) : '-'}
                  {row.diff_pct !== null && row.diff_pct !== undefined
                    ? ` (${fmtNum(row.diff_pct, 2)}%)`
                    : ''}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
