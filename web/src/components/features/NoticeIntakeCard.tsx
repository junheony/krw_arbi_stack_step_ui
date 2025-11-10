import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface NoticeIntakeCardProps {
  symbol: string;
  noticeUrl: string;
  onSymbolChange: (symbol: string) => void;
  onNoticeUrlChange: (url: string) => void;
  onMonitor: () => void;
  onPredict: () => void;
  monitorAuto: boolean;
  onMonitorAutoChange: (auto: boolean) => void;
  monitorIntervalSec: number;
  onMonitorIntervalChange: (seconds: number) => void;
  monitorLoading?: boolean;
  isMobile?: boolean;
}

export const NoticeIntakeCard: React.FC<NoticeIntakeCardProps> = ({
  symbol,
  noticeUrl,
  onSymbolChange,
  onNoticeUrlChange,
  onMonitor,
  onPredict,
  monitorAuto,
  onMonitorAutoChange,
  monitorIntervalSec,
  onMonitorIntervalChange,
  monitorLoading = false,
  isMobile = false,
}) => {
  return (
    <Card title="Notice Intake" right={<Badge text={`심볼: ${symbol || '-'}`} tone="info" />}>
      <div className="flex flex-col gap-3">
        <div>
          <div className="text-xs text-gray-600 mb-1">공지 상세 URL (Upbit/Bithumb)</div>
          <input
            className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="https://upbit.com/service_center/..."
            value={noticeUrl}
            onChange={(e) => onNoticeUrlChange(e.target.value)}
          />
        </div>

        <div className={`grid gap-3 ${isMobile ? 'grid-cols-1' : 'grid-cols-[1fr_auto]'}`}>
          <div>
            <div className="text-xs text-gray-600 mb-1">Symbol Override</div>
            <input
              className="w-full px-2 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={symbol}
              onChange={(e) => onSymbolChange(e.target.value.toUpperCase())}
            />
          </div>
          <div className={`flex items-end gap-2 ${isMobile ? 'flex-col' : 'flex-row'}`}>
            <Button
              variant="default"
              onClick={onMonitor}
              disabled={monitorLoading}
              style={{ opacity: monitorLoading ? 0.7 : 1, width: isMobile ? '100%' : 120 }}
            >
              {monitorLoading ? '모니터링 중…' : '모니터'}
            </Button>
            <Button
              variant="primary"
              onClick={onPredict}
              style={{ width: isMobile ? '100%' : 140 }}
            >
              예측 실행
            </Button>
          </div>
        </div>

        <div className={`flex gap-3 items-center ${isMobile ? 'flex-col items-start' : 'flex-row'}`}>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={monitorAuto}
              onChange={(e) => onMonitorAutoChange(e.target.checked)}
              className="cursor-pointer"
            />
            자동 반복 모니터링
          </label>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-600">주기 (초)</span>
            <select
              className="px-2 py-1 border border-gray-300 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              value={monitorIntervalSec}
              onChange={(e) => onMonitorIntervalChange(Number(e.target.value))}
              disabled={!monitorAuto}
            >
              {[10, 15, 30, 45, 60, 90, 120].map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>
          {monitorAuto && (
            <div className="text-xs text-blue-600">자동 모니터링 활성화됨</div>
          )}
        </div>
      </div>
    </Card>
  );
};
