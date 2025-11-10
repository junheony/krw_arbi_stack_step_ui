import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { StatusResponse } from '../../types';
import { getToneColors, ToneType } from '../../utils/colors';

interface Step {
  key: string;
  label: string;
}

const STEPS: Step[] = [
  { key: 'WATCH', label: '1) Sources Live' },
  { key: 'PREPO', label: '2) Preposition Buy' },
  { key: 'BRIDGE', label: '3) Bridge/Withdraw' },
  { key: 'DEPOSIT', label: '4) Deposit' },
  { key: 'LADDER', label: '5) Ladder Selling' },
  { key: 'DONE', label: '6) Done' },
];

interface PipelineFlowCardProps {
  status: StatusResponse | null;
  isMobile?: boolean;
}

export const PipelineFlowCard: React.FC<PipelineFlowCardProps> = ({ status, isMobile = false }) => {
  const stepOrder = STEPS.map((s) => s.key);
  const currentStep = status?.step || 'WATCH';
  const currentStepIndex = Math.max(0, stepOrder.indexOf(currentStep));
  const completionRatio =
    stepOrder.length > 1 ? Math.min(1, currentStepIndex / (stepOrder.length - 1)) : 0;

  const stepTone = (key: string): ToneType => {
    const idx = stepOrder.indexOf(status?.step || 'WATCH');
    const me = stepOrder.indexOf(key);
    if (me < 0) return 'default';
    if (me < idx) return 'ok'; // Past step -> green
    if (me === idx) return status?.running ? 'info' : 'warn'; // Current: running -> blue, idle -> yellow
    return 'default'; // Waiting -> gray
  };

  const stepSubtext = (tone: ToneType) => {
    if (tone === 'ok') return '완료';
    if (tone === 'info') return '실행중';
    if (tone === 'warn') return '대기(현재)';
    return '대기';
  };

  return (
    <Card
      title="Pipeline Flow"
      right={
        <Badge text={status?.running ? 'Live' : 'Idle'} tone={status?.running ? 'info' : 'default'} />
      }
    >
      <div className={`grid gap-3 mb-4 ${isMobile ? 'grid-cols-2' : 'grid-cols-6'}`}>
        {STEPS.map((s) => {
          const tone = stepTone(s.key);
          const { bg, fg } = getToneColors(tone);
          const subt = stepSubtext(tone);
          return (
            <div
              key={s.key}
              className="border border-gray-200 rounded-xl p-3 flex flex-col justify-between"
              style={{ background: bg, color: fg }}
            >
              <div className="font-bold text-sm">{s.label}</div>
              <div className="text-xs opacity-90 mt-2 font-semibold">{subt}</div>
            </div>
          );
        })}
      </div>

      <div>
        <div className="flex gap-2 items-center mb-2">
          <div className="text-xs text-gray-500">Progress</div>
          <Badge text={`${Math.round(completionRatio * 100)}%`} tone="info" />
        </div>
        <div className="flex h-3 rounded-full overflow-hidden border border-gray-200 bg-gray-100">
          {STEPS.map((step, idx) => {
            const tone = stepTone(step.key);
            const { bg } = getToneColors(tone);
            return (
              <div
                key={step.key}
                className="flex-1 relative transition-opacity duration-300"
                style={{
                  background: bg,
                  opacity: idx <= currentStepIndex ? 1 : 0.4,
                }}
                title={step.label}
              >
                {idx < STEPS.length - 1 && (
                  <div className="absolute top-0 right-[-1px] w-[2px] h-full bg-gray-100" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};
