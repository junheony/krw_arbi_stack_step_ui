import React, { useState } from 'react';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';

interface RightPanelProps {
  executionGuidesContent?: React.ReactNode;
  tgeContent?: React.ReactNode;
  historyContent?: React.ReactNode;
  logsContent?: React.ReactNode;
}

export const RightPanel: React.FC<RightPanelProps> = ({
  executionGuidesContent,
  tgeContent,
  historyContent,
  logsContent,
}) => {
  const [activeTab, setActiveTab] = useState<'guides' | 'tge' | 'history' | 'logs'>('guides');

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
          onClick={() => setActiveTab('guides')}
        >
          실행 가이드
        </button>
        <button
          style={tabButtonStyle(activeTab === 'tge')}
          onClick={() => setActiveTab('tge')}
        >
          TGE 감시
        </button>
        <button
          style={tabButtonStyle(activeTab === 'history')}
          onClick={() => setActiveTab('history')}
        >
          과거 케이스
        </button>
        <button style={tabButtonStyle(activeTab === 'logs')} onClick={() => setActiveTab('logs')}>
          로그
        </button>
      </div>

      {/* Tab content with animation */}
      <div className="tab-content">
        {activeTab === 'guides' && executionGuidesContent}
        {activeTab === 'tge' && tgeContent}
        {activeTab === 'history' && historyContent}
        {activeTab === 'logs' && logsContent}
      </div>
    </Card>
  );
};
