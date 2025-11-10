import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { Portfolio } from '../../types';
import { formatNumber as fmtNum } from '../../utils/formatters';

interface PortfolioOverviewCardProps {
  portfolio: Portfolio | null;
  portfolioLoading: boolean;
  onRefresh: () => void;
}

export const PortfolioOverviewCard: React.FC<PortfolioOverviewCardProps> = ({
  portfolio,
  portfolioLoading,
  onRefresh,
}) => {
  if (!portfolio) return null;

  return (
    <Card
      title="Portfolio Overview"
      right={
        <Badge text={`CEX ${portfolio.cex.length} · DEX ${portfolio.dex.length}`} tone="default" />
      }
    >
      <div className="flex flex-col gap-3">
        <div>
          <div className="flex justify-between items-center mb-2">
            <div className="font-semibold text-sm">CEX Holdings</div>
            <Button
              variant="default"
              onClick={onRefresh}
              disabled={portfolioLoading}
              style={{ opacity: portfolioLoading ? 0.6 : 1 }}
            >
              {portfolioLoading ? '갱신 중…' : '새로고침'}
            </Button>
          </div>

          {portfolio.cex.length === 0 && (
            <div className="text-xs text-gray-500">등록된 CEX 계정이 없습니다.</div>
          )}

          {portfolio.cex.length > 0 && (
            <div className="flex flex-col gap-2">
              {portfolio.cex.map((ex: any, idx: number) => (
                <div key={idx} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex flex-col">
                      <span className="font-semibold">{ex.name}</span>
                      <span className="text-[11px] text-gray-500">
                        잔고 {ex.balances?.length || 0}종
                      </span>
                    </div>
                    <div className="flex gap-2 items-center">
                      <Badge
                        text={ex.api_configured ? 'API 연결' : 'API 필요'}
                        tone={ex.api_configured ? 'ok' : 'warn'}
                      />
                      {ex.link && (
                        <a
                          href={ex.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-blue-600 hover:underline"
                        >
                          거래소 이동
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 text-xs">
                    {(ex.balances || []).map((bal: any, bidx: number) => (
                      <div key={bidx} className="flex justify-between">
                        <span>{bal.asset}</span>
                        <span>
                          {fmtNum(bal.available, 4)}
                          {bal.locked && (
                            <span className="text-gray-400">
                              {' '}
                              (+{fmtNum(bal.locked, 4)} locked)
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
                    {(ex.balances || []).length === 0 && (
                      <div className="text-center text-gray-500">잔고 정보 없음</div>
                    )}
                  </div>

                  {ex.withdraw && (
                    <div className="mt-2 text-[11px] text-gray-500 flex gap-2 flex-wrap">
                      <span>일일 {fmtNum(ex.withdraw.limit_daily, 0)}</span>
                      <span>단건 {fmtNum(ex.withdraw.limit_single, 0)}</span>
                      <span>상태 {ex.withdraw.status || '-'}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="font-semibold text-sm mb-2">DEX Wallets</div>
          {portfolio.dex.length === 0 && (
            <div className="text-xs text-gray-500">등록된 지갑이 없습니다.</div>
          )}

          {portfolio.dex.length > 0 && (
            <div className="flex flex-col gap-2">
              {portfolio.dex.map((wallet: any, idx: number) => (
                <div key={idx} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex justify-between items-center mb-2">
                    <div>
                      <div className="font-semibold">{wallet.name}</div>
                      <div className="text-[11px] text-gray-500 flex items-center gap-1">
                        {wallet.chain && <Badge text={wallet.chain} tone="info" />}
                        {wallet.address
                          ? `${wallet.address.slice(0, 6)}...${wallet.address.slice(-4)}`
                          : '주소 미입력'}
                      </div>
                    </div>
                    {wallet.link && (
                      <a
                        href={wallet.link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Explorer
                      </a>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 text-xs">
                    {(wallet.tokens || []).map((tok: any, tidx: number) => (
                      <div key={tidx} className="flex justify-between">
                        <span>{tok.symbol}</span>
                        <span>{fmtNum(tok.balance, 4)}</span>
                      </div>
                    ))}
                    {(wallet.tokens || []).length === 0 && (
                      <div className="text-center text-gray-500">토큰 정보 없음</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
