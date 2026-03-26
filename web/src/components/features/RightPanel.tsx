import React from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { LogEntry, TGEAlert } from '../../types';
import { ExecutionGuidesContent } from './ExecutionGuidesContent';
import { TGEContent } from './TGEContent';
import { HistoryContent } from './HistoryContent';
import { LogsContent } from './LogsContent';

interface RightPanelProps {
  activeTab: 'guides' | 'tge' | 'history' | 'logs';
  onTabChange: (tab: 'guides' | 'tge' | 'history' | 'logs') => void;
  guides: any;
  riskInfo: any;
  tgeAlerts: TGEAlert[];
  historyItems: any[];
  logs: LogEntry[];
  isMobile?: boolean;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  activeTab,
  onTabChange,
  guides,
  riskInfo,
  tgeAlerts,
  historyItems,
  logs,
  isMobile = false,
}) => {
  const tabLabels = {
    guides: '가이드',
    tge: 'TGE',
    history: '히스토리',
    logs: '로그',
  };

  const tabButtonStyle = (active: boolean) => ({
    padding: '8px 14px',
    borderRadius: 999,
    border: active ? '1px solid #111827' : '1px solid #e5e7eb',
    background: active ? '#111827' : '#fff',
    color: active ? '#fff' : '#111827',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  });

  return (
    <Card title="정보 패널" right={<Badge text={tabLabels[activeTab]} tone="info" />}>
      {/* Tab buttons */}
      <div className="flex gap-2 flex-wrap mb-4">
        <button
          style={tabButtonStyle(activeTab === 'guides')}
          onClick={() => onTabChange('guides')}
        >
          실행 가이드
        </button>
        <button
          style={tabButtonStyle(activeTab === 'tge')}
          onClick={() => onTabChange('tge')}
        >
          TGE 감시
        </button>
        <button
          style={tabButtonStyle(activeTab === 'history')}
          onClick={() => onTabChange('history')}
        >
          과거 케이스
        </button>
        <button
          style={tabButtonStyle(activeTab === 'logs')}
          onClick={() => onTabChange('logs')}
        >
          로그
        </button>
      </div>

      {/* Tab content */}
      <div className="tab-content">
        {activeTab === 'guides' && (
          <ExecutionGuidesContent guides={guides} riskInfo={riskInfo} />
        )}
        {activeTab === 'tge' && (
          <TGEContent tgeAlerts={tgeAlerts} tgeStatus={null} isMobile={isMobile} />
        )}
        {activeTab === 'history' && (
          <HistoryContent historyItems={historyItems} isMobile={isMobile} />
        )}
        {activeTab === 'logs' && (
          <LogsContent logs={logs} isMobile={isMobile} />
        )}
      </div>
    </Card>
  );
};
