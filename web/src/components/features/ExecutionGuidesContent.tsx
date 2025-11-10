import React from 'react';
import { Badge } from '../common/Badge';
import { formatNumber as fmtNum } from '../../utils/formatters';

interface ExecutionGuidesContentProps {
  guides: any;
  riskInfo: any;
}

export const ExecutionGuidesContent: React.FC<ExecutionGuidesContentProps> = ({
  guides,
  riskInfo,
}) => {
  const [guideTab, setGuideTab] = React.useState<'dex' | 'sell' | 'travel'>('dex');

  const guideTabBtn = (active: boolean) => ({
    padding: '8px 14px',
    borderRadius: 999,
    border: active ? '1px solid #111827' : '1px solid #e5e7eb',
    background: active ? '#111827' : '#fff',
    color: active ? '#fff' : '#111827',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  });

  const travelGuide = guides?.travel_rule || {};
  const travelRuleRisk = riskInfo?.travel_rule || riskInfo?.risk?.travel_rule;
  const travelRuleCap = travelRuleRisk?.per_tx_krw_cap ?? travelGuide.per_tx_krw_cap;
  const registeredWallets = Array.isArray(travelGuide.registered_wallets)
    ? travelGuide.registered_wallets
    : [];

  if (
    !guides?.dex_order &&
    !guides?.sell_guide &&
    Object.keys(travelGuide).length === 0 &&
    !travelRuleRisk
  ) {
    return <div className="text-xs text-gray-500">실행 가이드가 없습니다.</div>;
  }

  return (
    <div>
      <div className="flex gap-2 flex-wrap mb-3">
        <button style={guideTabBtn(guideTab === 'dex')} onClick={() => setGuideTab('dex')}>
          DEX
        </button>
        <button style={guideTabBtn(guideTab === 'sell')} onClick={() => setGuideTab('sell')}>
          Sell
        </button>
        <button style={guideTabBtn(guideTab === 'travel')} onClick={() => setGuideTab('travel')}>
          Travel Rule
        </button>
      </div>

      {guideTab === 'dex' &&
        (guides?.dex_order ? (
          <div className="flex flex-col gap-3 text-xs">
            <div className="text-gray-600">
              DEX 주문 전에 체크해야 할 사항만 모았습니다.
            </div>
            <div>
              <div className="font-semibold mb-1">체크리스트</div>
              <ul className="m-0 pl-4">
                {(guides.dex_order.checklist || []).map((item: string, idx: number) => (
                  <li key={idx} className="mb-0.5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold mb-1">추천 라우트</div>
              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
                {(guides.dex_order.routes || []).map((route: any, idx: number) => (
                  <div key={idx} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex justify-between mb-1">
                      <span className="font-semibold">
                        {route.dex} · {route.chain}
                      </span>
                      {route.link && (
                        <a
                          href={route.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-blue-600 hover:underline"
                        >
                          열기
                        </a>
                      )}
                    </div>
                    <div className="text-gray-700 text-[11px]">
                      Pools: {(route.pools || []).join(', ') || '-'}
                    </div>
                    <div className="mt-1 text-gray-600 text-[11px]">{route.note || ''}</div>
                  </div>
                ))}
              </div>
            </div>
            {(guides.dex_order.gas_watch || []).length > 0 && (
              <div>
                <div className="font-semibold mb-1">가스 감시</div>
                <div className="flex flex-col gap-1">
                  {(guides.dex_order.gas_watch || []).map((gw: any, idx: number) => (
                    <div key={idx}>
                      <Badge text={gw.chain} tone="info" /> threshold {gw.threshold_gwei} Gwei -{' '}
                      {gw.note}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-gray-500">DEX 가이드 데이터가 없습니다.</div>
        ))}

      {guideTab === 'sell' &&
        (guides?.sell_guide ? (
          <div className="flex flex-col gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Badge text="시장가 제한 주의" tone="warn" />
              <span>
                상장 직후 시장가 매도는 차단될 수 있어 지정가/최우선 호가 기반으로 진행합니다.
              </span>
            </div>
            <div>
              <div className="font-semibold mb-1">체크리스트</div>
              <ul className="m-0 pl-4">
                {(guides.sell_guide.checklist || []).map((item: string, idx: number) => (
                  <li key={idx} className="mb-0.5">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            {guides.sell_guide.ladder?.enabled && (
              <div>
                <div className="font-semibold mb-1">분할 매도 계획</div>
                <div className="flex flex-col gap-2">
                  {(guides.sell_guide.ladder.steps || []).map((step: any, idx: number) => (
                    <div key={idx} className="border border-dashed border-blue-300 rounded-lg p-2">
                      <div>
                        +{step.price_offset_pct}% · {step.size_pct}% 분할
                      </div>
                      <div className="text-gray-600">{step.note || ''}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-xs text-gray-500">매도 가이드 데이터가 없습니다.</div>
        ))}

      {guideTab === 'travel' && (
        <div className="flex flex-col gap-3 text-xs">
          <div className="text-gray-700">
            {travelGuide.summary ||
              travelGuide.note ||
              '등록 지갑과 트래블룰 한도를 확인하세요.'}
          </div>
          <div className="flex gap-2 flex-wrap">
            {travelRuleCap && (
              <Badge text={`무서류 한도 ${fmtNum(travelRuleCap, 0)} KRW`} tone="warn" />
            )}
            {travelRuleRisk?.min_interval_sec && (
              <Badge
                text={`전송 최소 인터벌 ${travelRuleRisk.min_interval_sec}s`}
                tone="default"
              />
            )}
            {travelRuleRisk?.on === false && <Badge text="트래블룰 OFF" tone="info" />}
          </div>
          <div>
            <div className="font-semibold mb-2">등록 지갑</div>
            {registeredWallets.length === 0 ? (
              <div className="text-gray-500">
                등록된 지갑이 없습니다. API 연동으로 자동 동기화하거나 config/exchange_guides.yaml을
                업데이트하세요.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {registeredWallets.map((wallet: any, idx: number) => (
                  <div key={idx} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-semibold">
                        {wallet.exchange} · {wallet.label || '지갑'}
                      </span>
                      <Badge
                        text={wallet.status || '확인 필요'}
                        tone={wallet.status === '등록완료' ? 'ok' : 'warn'}
                      />
                    </div>
                    <div className="flex flex-col gap-1 text-gray-700">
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
    </div>
  );
};

export default ExecutionGuidesContent;
