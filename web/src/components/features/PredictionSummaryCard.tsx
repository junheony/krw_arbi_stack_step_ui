import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { ToneType } from '../../utils/colors';

interface PredictionSummaryCardProps {
  predictionSummary: any;
  dexOps: any[];
  caseMatches: any[];
}

const shortText = (text?: string, limit = 160): string => {
  if (!text) return '';
  const trimmed = text.trim();
  return trimmed.length > limit ? `${trimmed.slice(0, limit)}…` : trimmed;
};

export const PredictionSummaryCard: React.FC<PredictionSummaryCardProps> = ({
  predictionSummary,
  dexOps,
  caseMatches,
}) => {
  if (!predictionSummary) return null;

  const sum = predictionSummary;
  const badgeTone: ToneType = sum.has_tge ? 'danger' : sum.has_dex ? 'info' : 'default';
  const headline = sum.has_tge ? 'TGE 감지' : sum.has_dex ? 'DEX 기회' : '일반 흐름';

  return (
    <Card title="예측 요약" right={<Badge text={headline} tone={badgeTone} />}>
      <div className="flex flex-col gap-3">
        <div className="flex gap-2 flex-wrap">
          <Badge text={`네트워크: ${sum.network}`} />
          <Badge text={`속도: ${sum.speed}`} />
          <Badge
            text={sum.has_dex ? 'DEX 후보 존재' : 'DEX 없음'}
            tone={sum.has_dex ? 'info' : 'default'}
          />
          <Badge
            text={sum.has_tge ? 'TGE 관련' : 'TGE 미감지'}
            tone={sum.has_tge ? 'danger' : 'default'}
          />
        </div>

        {sum.tge_terms?.length > 0 && (
          <div className="text-xs">
            <b>TGE 키워드:</b> {sum.tge_terms.join(', ')}
          </div>
        )}

        {sum.notes?.length > 0 && (
          <div className="text-xs text-gray-600">
            {sum.notes.map((n: string, idx: number) => (
              <div key={idx}>- {n}</div>
            ))}
          </div>
        )}

        {dexOps.length > 0 && (
          <div>
            <div className="font-semibold mb-1">DEX 후보</div>
            {dexOps.map((d, idx) => (
              <div key={idx} className="text-xs mb-1">
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {d.name}
                </a>{' '}
                · {d.network}
              </div>
            ))}
          </div>
        )}

        {caseMatches.length > 0 && (
          <div>
            <div className="font-semibold mb-2">유사 복기 사례</div>
            <div className="flex flex-col gap-3">
              {caseMatches.map((item, idx) => {
                const sections = item.sections || {};
                return (
                  <div key={idx} className="border border-gray-200 rounded-lg p-3 text-xs">
                    <div className="flex justify-between gap-2 flex-wrap mb-2">
                      <div className="flex flex-col">
                        <span className="font-semibold">{item.title}</span>
                        {item.created && (
                          <span className="text-[11px] text-gray-500">{item.created}</span>
                        )}
                      </div>
                      <div className="flex gap-2 flex-wrap items-center">
                        {(item.networks || []).map((net: string) => (
                          <Badge key={net} text={net} tone="info" />
                        ))}
                        {(item.exchanges || []).map((ex: string) => (
                          <Badge key={ex} text={ex} tone="default" />
                        ))}
                      </div>
                    </div>

                    {item.source && (
                      <div className="text-[11px] mb-2">
                        <a
                          href={item.source}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          원문 보기
                        </a>
                      </div>
                    )}

                    {sections.bridge && (
                      <div className="mb-1">
                        <span className="font-semibold">브릿지:</span> {shortText(sections.bridge, 200)}
                      </div>
                    )}

                    {sections.strategy && (
                      <div className="mb-1">
                        <span className="font-semibold">전략:</span>{' '}
                        {shortText(sections.strategy, 200)}
                      </div>
                    )}

                    {sections.risk && (
                      <div className="mb-1">
                        <span className="font-semibold">리스크/단상:</span>{' '}
                        {shortText(sections.risk, 200)}
                      </div>
                    )}

                    {sections.timeline && (
                      <div className="text-[11px] text-gray-500">
                        {shortText(sections.timeline, 180)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
