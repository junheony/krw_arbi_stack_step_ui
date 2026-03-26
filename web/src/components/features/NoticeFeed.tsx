import React, { useEffect, useRef, useState } from 'react';

export interface Notice {
  id: string;
  source: 'upbit' | 'bithumb' | 'binance' | 'telegram';
  title: string;
  symbol?: string;
  type: 'listing' | 'delisting' | 'maintenance' | 'airdrop' | 'tge' | 'other';
  timestamp: number;
  url?: string;
  analyzed?: boolean;
}

interface NoticeFeedProps {
  notices: Notice[];
  onAnalyze: (notice: Notice) => void;
  onNoticeClick: (notice: Notice) => void;
  isConnected: boolean;
}

const sourceColors: Record<Notice['source'], string> = {
  upbit: 'bg-blue-500',
  bithumb: 'bg-orange-500',
  binance: 'bg-trade-accent',
  telegram: 'bg-sky-500',
};

const sourceLabels: Record<Notice['source'], string> = {
  upbit: 'Upbit',
  bithumb: 'Bithumb',
  binance: 'Binance',
  telegram: 'Telegram',
};

const typeIcons: Record<Notice['type'], string> = {
  listing: '📈',
  delisting: '📉',
  maintenance: '🔧',
  airdrop: '🎁',
  tge: '🚀',
  other: '📢',
};

const typeLabels: Record<Notice['type'], string> = {
  listing: '상장',
  delisting: '상장폐지',
  maintenance: '점검',
  airdrop: '에어드랍',
  tge: 'TGE',
  other: '공지',
};

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return `${seconds}초 전`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
}

export const NoticeFeed: React.FC<NoticeFeedProps> = ({
  notices,
  onAnalyze,
  onNoticeClick,
  isConnected,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Auto-scroll to top when new notice arrives
  useEffect(() => {
    if (autoScroll && containerRef.current && notices.length > 0) {
      containerRef.current.scrollTop = 0;
    }
  }, [notices, autoScroll]);

  const handleScroll = () => {
    if (containerRef.current) {
      setAutoScroll(containerRef.current.scrollTop < 50);
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 px-4 py-3 border-b border-surface-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-white">실시간 공지</h2>
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-up animate-pulse' : 'bg-down'}`} />
          </div>
          <span className="text-xs text-trade-neutral">{notices.length}개</span>
        </div>
      </div>

      {/* Notice List */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto"
      >
        {notices.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-trade-neutral">
            <svg className="w-12 h-12 mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <p className="text-sm">새로운 공지를 기다리는 중...</p>
          </div>
        ) : (
          <div className="divide-y divide-surface-2">
            {notices.map((notice, index) => (
              <NoticeCard
                key={notice.id}
                notice={notice}
                onAnalyze={onAnalyze}
                onClick={onNoticeClick}
                isNew={index === 0}
              />
            ))}
          </div>
        )}
      </div>

      {/* Auto-scroll indicator */}
      {!autoScroll && notices.length > 0 && (
        <button
          onClick={() => {
            setAutoScroll(true);
            containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-trade-accent text-surface-3 text-xs font-medium rounded-full shadow-lg hover:bg-trade-yellow transition-colors"
        >
          ↑ 최신 공지 보기
        </button>
      )}
    </div>
  );
};

const NoticeCard: React.FC<{
  notice: Notice;
  onAnalyze: (notice: Notice) => void;
  onClick: (notice: Notice) => void;
  isNew?: boolean;
}> = ({ notice, onAnalyze, isNew }) => {
  return (
    <div
      className={`p-3 hover:bg-surface-2/50 transition-colors cursor-pointer ${
        isNew ? 'bg-surface-2/30 animate-fade-in' : ''
      }`}
      onClick={() => onAnalyze(notice)}
    >
      {/* Top row: Source + Time */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded ${sourceColors[notice.source]} text-white`}>
            {sourceLabels[notice.source]}
          </span>
          <span className="text-[10px] px-1.5 py-0.5 bg-surface-3 rounded text-trade-neutral">
            {typeIcons[notice.type]} {typeLabels[notice.type]}
          </span>
        </div>
        <span className="text-[10px] text-trade-neutral">
          {formatTimeAgo(notice.timestamp)}
        </span>
      </div>

      {/* Title */}
      <p className="text-sm text-gray-200 mb-2 line-clamp-2">
        {notice.symbol && (
          <span className="text-trade-accent font-mono font-bold mr-1">
            [{notice.symbol}]
          </span>
        )}
        {notice.title}
      </p>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onAnalyze(notice);
          }}
          className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
            notice.analyzed
              ? 'bg-up/20 text-up'
              : 'bg-trade-accent/20 text-trade-accent hover:bg-trade-accent/30'
          }`}
        >
          {notice.analyzed ? '분석 완료' : '분석하기'}
        </button>
        {notice.url && (
          <a
            href={notice.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="px-2.5 py-1 text-[11px] font-medium rounded bg-surface-3 text-trade-neutral hover:text-white transition-colors"
          >
            원문 보기
          </a>
        )}
      </div>
    </div>
  );
};

export default NoticeFeed;
