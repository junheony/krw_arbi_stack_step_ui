import React from 'react';
import { Badge } from '../common/Badge';
import { TGEAlert } from '../../types';

interface TGEContentProps {
  tgeAlerts: TGEAlert[];
  tgeStatus: any;
  isMobile?: boolean;
}

export const TGEContent: React.FC<TGEContentProps> = ({ tgeAlerts, tgeStatus, isMobile = false }) => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2 flex-wrap">
        <Badge
          text={`마지막 동기화: ${
            tgeStatus?.last_sync ? new Date(tgeStatus.last_sync * 1000).toLocaleTimeString() : '-'
          }`}
        />
        <Badge text={`알림 수: ${tgeAlerts.length}`} />
        <Badge text="DexScreener / OKX 검색" tone="info" />
      </div>

      <div className="text-xs text-gray-700">
        CA를 클릭하면 DexScreener.com/search 와 web3.okx.com 검색 결과를 바로 열어 온체인 유동성
        변화를 확인할 수 있습니다.
      </div>

      {tgeAlerts.length === 0 && (
        <div className="text-xs text-gray-600">
          현재 알림이 없습니다. data/tge_watch.json 파일을 업데이트하면 새로운 알림이 나타납니다.
        </div>
      )}

      {tgeAlerts.length > 0 && (
        <div className={`${isMobile ? 'max-h-[220px]' : 'max-h-[260px]'} overflow-auto`}>
          {tgeAlerts.map((alert, idx) => {
            const ca = alert.contract_address || (alert as any).ca || (alert as any).address;
            const hasCA = typeof ca === 'string' && ca.length > 0;
            const encoded = hasCA ? encodeURIComponent(ca) : '';
            return (
              <div
                key={idx}
                className={`py-3 ${
                  idx === tgeAlerts.length - 1 ? '' : 'border-b border-gray-200'
                }`}
              >
                <div className="flex justify-between items-center mb-2">
                  <div className="font-semibold">{alert.symbol || alert.id}</div>
                  <div className="flex gap-2">
                    {alert.network && <Badge text={alert.network} tone="info" />}
                    {alert.source && <Badge text={alert.source} tone="default" />}
                  </div>
                </div>

                <div className="text-xs text-gray-600">
                  {alert.url && (
                    <a
                      href={alert.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {alert.url}
                    </a>
                  )}
                </div>

                {alert.note && <div className="text-xs mt-2">{alert.note}</div>}

                {hasCA ? (
                  <div className="mt-2 text-[11px] flex flex-col gap-1">
                    <div className="flex gap-2 items-center flex-wrap">
                      <span className="font-semibold">CA</span>
                      <code className="bg-gray-100 px-2 py-1 rounded">{ca}</code>
                    </div>
                    <div className="flex gap-3 flex-wrap">
                      <a
                        href={`https://dexscreener.com/search?q=${encoded}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        DexScreener 검색
                      </a>
                      <a
                        href={`https://web3.okx.com/search?keyword=${encoded}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        OKX Web3 검색
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-gray-400 mt-2">
                    contract_address가 없어 외부 검색을 연결할 수 없습니다. data/tge_watch.json에
                    contract_address 필드를 추가하면 링크가 노출됩니다.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TGEContent;
