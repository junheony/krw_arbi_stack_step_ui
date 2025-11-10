import React from 'react';

interface HistoryContentProps {
  historyItems: any[];
  isMobile?: boolean;
}

export const HistoryContent: React.FC<HistoryContentProps> = ({ historyItems, isMobile = false }) => {
  const filteredHistory = historyItems.filter((item) => item.type !== 'tge_alert');

  return (
    <div>
      {filteredHistory.length === 0 && (
        <div className="text-xs text-gray-600">
          기록이 없습니다. (TGE 알림은 별도 카드로 이동했습니다.)
        </div>
      )}

      {filteredHistory.length > 0 && (
        <div
          className={`flex flex-col gap-3 ${isMobile ? 'max-h-[200px]' : 'max-h-[260px]'} overflow-auto`}
        >
          {filteredHistory.slice(0, 6).map((item, idx) => {
            const entries = Object.entries(item.payload || {});
            const preview = entries.slice(0, 4);
            return (
              <div
                key={idx}
                className="bg-gray-50 border border-gray-200 rounded-xl p-3"
              >
                <div className="flex justify-between text-xs mb-2">
                  <span className="font-semibold">{item.type}</span>
                  <span className="text-gray-600">
                    {new Date(item.ts * 1000).toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-col gap-2 text-[11px]">
                  {preview.length === 0 && (
                    <div className="text-gray-500">세부 정보 없음</div>
                  )}
                  {preview.map(([k, v], i) => (
                    <div key={i} className="flex gap-2">
                      <span className="w-20 text-gray-500">{k}</span>
                      <span className="flex-1 font-medium">
                        {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                      </span>
                    </div>
                  ))}
                  {entries.length > preview.length && (
                    <div className="text-gray-400">+{entries.length - preview.length} more…</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HistoryContent;
