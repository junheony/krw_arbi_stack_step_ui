import React, { useState, useCallback } from 'react';

interface HeaderProps {
  currentSymbol: string | null;
  onSymbolSearch: (symbol: string) => void;
  connectionStatus: 'connected' | 'connecting' | 'disconnected';
  notificationCount: number;
  onNotificationClick: () => void;
  onSettingsClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentSymbol,
  onSymbolSearch,
  connectionStatus,
  notificationCount,
  onNotificationClick,
  onSettingsClick,
}) => {
  const [searchValue, setSearchValue] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const handleSearch = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (searchValue.trim()) {
      onSymbolSearch(searchValue.trim().toUpperCase());
      setSearchValue('');
    }
  }, [searchValue, onSymbolSearch]);

  const statusColors = {
    connected: 'bg-up',
    connecting: 'bg-trade-accent',
    disconnected: 'bg-down',
  };

  const statusLabels = {
    connected: '연결됨',
    connecting: '연결 중...',
    disconnected: '연결 끊김',
  };

  return (
    <div className="h-full flex items-center justify-between px-4">
      {/* Logo & Brand */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-trade-accent to-trade-yellow flex items-center justify-center">
            <span className="text-surface-3 font-bold text-sm">K</span>
          </div>
          <span className="font-bold text-lg text-white">KRW Arbi</span>
        </div>

        {/* Current Symbol Display */}
        {currentSymbol && (
          <div className="flex items-center gap-2 px-3 py-1 bg-surface-2 rounded-lg">
            <span className="text-trade-accent font-mono font-bold">{currentSymbol}</span>
            <span className="text-trade-neutral text-sm">/KRW</span>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="flex-1 max-w-md mx-8">
        <div className={`relative transition-all ${isSearchFocused ? 'ring-2 ring-trade-accent/50' : ''}`}>
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value.toUpperCase())}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            placeholder="심볼 검색 (예: BTC, ETH, XRP)"
            className="w-full h-9 pl-10 pr-4 bg-surface-2 border border-surface-3 rounded-lg text-sm text-white placeholder-trade-neutral focus:outline-none focus:border-trade-accent"
          />
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-trade-neutral"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </form>

      {/* Right Actions */}
      <div className="flex items-center gap-4">
        {/* Connection Status */}
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${statusColors[connectionStatus]}`} />
          <span className="text-xs text-trade-neutral">{statusLabels[connectionStatus]}</span>
        </div>

        {/* Notification Bell */}
        <button
          onClick={onNotificationClick}
          className="relative p-2 hover:bg-surface-2 rounded-lg transition-colors"
        >
          <svg className="w-5 h-5 text-trade-neutral hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          {notificationCount > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-down text-white text-xs font-bold rounded-full flex items-center justify-center">
              {notificationCount > 9 ? '9+' : notificationCount}
            </span>
          )}
        </button>

        {/* Settings */}
        <button
          onClick={onSettingsClick}
          className="p-2 hover:bg-surface-2 rounded-lg transition-colors"
        >
          <svg className="w-5 h-5 text-trade-neutral hover:text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </div>
  );
};

// Mobile Header (simplified)
export const MobileHeader: React.FC<{
  currentSymbol: string | null;
  connectionStatus: 'connected' | 'connecting' | 'disconnected';
}> = ({ currentSymbol, connectionStatus }) => {
  const statusColors = {
    connected: 'bg-up',
    connecting: 'bg-trade-accent',
    disconnected: 'bg-down',
  };

  return (
    <div className="h-full flex items-center justify-between px-3">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-trade-accent to-trade-yellow flex items-center justify-center">
          <span className="text-surface-3 font-bold text-xs">K</span>
        </div>
        {currentSymbol && (
          <span className="text-trade-accent font-mono font-bold text-sm">{currentSymbol}</span>
        )}
      </div>
      <div className={`w-2 h-2 rounded-full ${statusColors[connectionStatus]}`} />
    </div>
  );
};

export default Header;
