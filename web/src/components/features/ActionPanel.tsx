import React, { useState } from 'react';

export interface ActionStep {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  type: 'buy' | 'sell' | 'bridge' | 'deposit' | 'withdraw' | 'swap' | 'wait';
  details?: {
    exchange?: string;
    network?: string;
    amount?: string;
    price?: string;
    estimatedTime?: string;
    estimatedCost?: string;
    url?: string;
  };
  warnings?: string[];
}

export interface ActionGuide {
  symbol: string;
  route: 'TGE_PREBUY' | 'DEX_PREBUY' | 'FUTURES_HEDGE' | 'CEX_TO_CEX';
  steps: ActionStep[];
  totalEstimatedTime?: string;
  totalEstimatedProfit?: string;
  totalEstimatedProfitPercent?: number;
}

interface ActionPanelProps {
  guide: ActionGuide | null;
  onStepComplete: (stepId: string) => void;
  onStepSkip: (stepId: string) => void;
  isLoading?: boolean;
}

const stepTypeIcons: Record<ActionStep['type'], string> = {
  buy: '💰',
  sell: '💸',
  bridge: '🌉',
  deposit: '📥',
  withdraw: '📤',
  swap: '🔄',
  wait: '⏳',
};

const stepTypeColors: Record<ActionStep['type'], string> = {
  buy: 'text-up',
  sell: 'text-down',
  bridge: 'text-blue-400',
  deposit: 'text-trade-accent',
  withdraw: 'text-orange-400',
  swap: 'text-purple-400',
  wait: 'text-trade-neutral',
};

export const ActionPanel: React.FC<ActionPanelProps> = ({
  guide,
  onStepComplete,
  onStepSkip,
  isLoading,
}) => {
  const [expandedStep, setExpandedStep] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-4">
        <div className="w-8 h-8 border-2 border-trade-accent border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-trade-neutral">실행 가이드 생성 중...</p>
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-4 text-trade-neutral">
        <svg className="w-12 h-12 mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
        <p className="text-sm text-center">토큰을 분석하면<br />실행 가이드가 표시됩니다</p>
      </div>
    );
  }

  const completedSteps = guide.steps.filter(s => s.status === 'completed').length;
  const totalSteps = guide.steps.length;
  const progress = (completedSteps / totalSteps) * 100;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-surface-2">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-trade-accent font-mono font-bold">{guide.symbol}</span>
            <RouteBadge route={guide.route} />
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 bg-surface-3 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-trade-accent to-up rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[10px] text-trade-neutral">{completedSteps}/{totalSteps} 완료</span>
          {guide.totalEstimatedProfit && (
            <span className={`text-[10px] ${(guide.totalEstimatedProfitPercent || 0) > 0 ? 'text-up' : 'text-down'}`}>
              예상 수익: {guide.totalEstimatedProfit} ({guide.totalEstimatedProfitPercent?.toFixed(1)}%)
            </span>
          )}
        </div>
      </div>

      {/* Steps List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {guide.steps.map((step, index) => (
          <StepCard
            key={step.id}
            step={step}
            stepNumber={index + 1}
            isExpanded={expandedStep === step.id}
            onToggle={() => setExpandedStep(expandedStep === step.id ? null : step.id)}
            onComplete={() => onStepComplete(step.id)}
            onSkip={() => onStepSkip(step.id)}
          />
        ))}
      </div>

      {/* Summary */}
      {guide.totalEstimatedTime && (
        <div className="flex-shrink-0 px-4 py-3 border-t border-surface-2 bg-surface-2/50">
          <div className="flex items-center justify-between text-xs">
            <span className="text-trade-neutral">예상 소요 시간</span>
            <span className="text-white">{guide.totalEstimatedTime}</span>
          </div>
        </div>
      )}
    </div>
  );
};

const StepCard: React.FC<{
  step: ActionStep;
  stepNumber: number;
  isExpanded: boolean;
  onToggle: () => void;
  onComplete: () => void;
  onSkip: () => void;
}> = ({ step, stepNumber, isExpanded, onToggle, onComplete, onSkip }) => {
  const statusStyles = {
    pending: 'border-surface-3 bg-surface-2',
    in_progress: 'border-trade-accent bg-trade-accent/10 animate-pulse',
    completed: 'border-up/50 bg-up/10',
    skipped: 'border-surface-3 bg-surface-2 opacity-50',
  };

  const statusIcons = {
    pending: (
      <div className="w-6 h-6 rounded-full border-2 border-surface-3 flex items-center justify-center">
        <span className="text-xs text-trade-neutral">{stepNumber}</span>
      </div>
    ),
    in_progress: (
      <div className="w-6 h-6 rounded-full border-2 border-trade-accent flex items-center justify-center">
        <div className="w-2 h-2 bg-trade-accent rounded-full animate-pulse" />
      </div>
    ),
    completed: (
      <div className="w-6 h-6 rounded-full bg-up flex items-center justify-center">
        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
    ),
    skipped: (
      <div className="w-6 h-6 rounded-full bg-surface-3 flex items-center justify-center">
        <svg className="w-4 h-4 text-trade-neutral" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
        </svg>
      </div>
    ),
  };

  return (
    <div className={`rounded-lg border ${statusStyles[step.status]} transition-all`}>
      {/* Main row */}
      <div
        className="p-3 cursor-pointer"
        onClick={onToggle}
      >
        <div className="flex items-start gap-3">
          {statusIcons[step.status]}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`${stepTypeColors[step.type]}`}>
                {stepTypeIcons[step.type]}
              </span>
              <span className="text-sm font-medium text-white truncate">{step.title}</span>
            </div>
            <p className="text-xs text-trade-neutral line-clamp-2">{step.description}</p>
          </div>
          <svg
            className={`w-4 h-4 text-trade-neutral transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Expanded details */}
      {isExpanded && (
        <div className="px-3 pb-3 pt-0 space-y-3 border-t border-surface-3 mt-2">
          {/* Details grid */}
          {step.details && (
            <div className="grid grid-cols-2 gap-2 pt-3">
              {step.details.exchange && (
                <DetailItem label="거래소" value={step.details.exchange} />
              )}
              {step.details.network && (
                <DetailItem label="네트워크" value={step.details.network} />
              )}
              {step.details.amount && (
                <DetailItem label="수량" value={step.details.amount} />
              )}
              {step.details.price && (
                <DetailItem label="가격" value={step.details.price} />
              )}
              {step.details.estimatedTime && (
                <DetailItem label="예상 시간" value={step.details.estimatedTime} />
              )}
              {step.details.estimatedCost && (
                <DetailItem label="예상 비용" value={step.details.estimatedCost} />
              )}
            </div>
          )}

          {/* Warnings */}
          {step.warnings && step.warnings.length > 0 && (
            <div className="space-y-1">
              {step.warnings.map((warning, i) => (
                <div key={i} className="flex items-start gap-2 text-xs p-2 bg-down/10 rounded">
                  <span className="text-down">⚠</span>
                  <span className="text-gray-300">{warning}</span>
                </div>
              ))}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-2 pt-2">
            {step.details?.url && (
              <a
                href={step.details.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-3 bg-trade-accent text-surface-3 text-xs font-medium rounded-lg text-center hover:bg-trade-yellow transition-colors"
              >
                실행하기 →
              </a>
            )}
            {step.status !== 'completed' && step.status !== 'skipped' && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onComplete();
                  }}
                  className="py-2 px-3 bg-up/20 text-up text-xs font-medium rounded-lg hover:bg-up/30 transition-colors"
                >
                  완료
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onSkip();
                  }}
                  className="py-2 px-3 bg-surface-3 text-trade-neutral text-xs font-medium rounded-lg hover:bg-surface-3/80 transition-colors"
                >
                  건너뛰기
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const DetailItem: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <span className="text-[10px] text-trade-neutral block">{label}</span>
    <span className="text-xs text-white">{value}</span>
  </div>
);

const RouteBadge: React.FC<{ route: ActionGuide['route'] }> = ({ route }) => {
  const config = {
    TGE_PREBUY: { label: 'TGE', color: 'bg-trade-accent/20 text-trade-accent' },
    DEX_PREBUY: { label: 'DEX', color: 'bg-up/20 text-up' },
    FUTURES_HEDGE: { label: '선물', color: 'bg-blue-400/20 text-blue-400' },
    CEX_TO_CEX: { label: 'CEX', color: 'bg-surface-3 text-trade-neutral' },
  };

  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded ${config[route].color}`}>
      {config[route].label}
    </span>
  );
};

export default ActionPanel;
