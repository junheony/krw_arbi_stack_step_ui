import React from 'react';
import { LogEntry, LogTone } from '../../types';

interface LogsContentProps {
  logs: LogEntry[];
  isMobile?: boolean;
}

const logPalette: Record<LogTone, { bg: string; fg: string }> = {
  info: { bg: '#1e293b', fg: '#f8fafc' },
  warn: { bg: '#78350f', fg: '#fef3c7' },
  error: { bg: '#7f1d1d', fg: '#fee2e2' },
  success: { bg: '#14532d', fg: '#bbf7d0' },
};

export const LogsContent: React.FC<LogsContentProps> = ({ logs, isMobile = false }) => {
  return (
    <div
      className={`bg-slate-900 text-gray-100 rounded-xl p-3 font-mono text-xs overflow-auto ${
        isMobile ? 'h-[200px]' : 'h-[260px]'
      }`}
    >
      {logs.length === 0 && <div className="opacity-70">로그가 없습니다.</div>}

      {logs.map((entry, i) => {
        const palette = logPalette[entry.tone] || logPalette.info;
        return (
          <div
            key={i}
            className="flex items-center gap-3 rounded-lg mb-2 px-3 py-2"
            style={{ background: palette.bg, color: palette.fg }}
          >
            <span className="opacity-70 tabular-nums">
              {new Date(entry.ts).toLocaleTimeString()}
            </span>
            <span className="flex-1">{entry.text}</span>
          </div>
        );
      })}
    </div>
  );
};

export default LogsContent;
