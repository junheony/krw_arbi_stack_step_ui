import React from 'react';

interface DashboardLayoutProps {
  header: React.ReactNode;
  leftPanel: React.ReactNode;
  mainContent: React.ReactNode;
  rightPanel: React.ReactNode;
  bottomPanel?: React.ReactNode; // Optional - can be removed
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  header,
  leftPanel,
  mainContent,
  rightPanel,
  bottomPanel,
}) => {
  return (
    <div className="h-screen w-screen overflow-hidden bg-surface-3 text-gray-100 flex flex-col">
      {/* Header */}
      <header className="h-14 bg-surface-1 border-b border-surface-2 flex-shrink-0">
        {header}
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Notice Feed */}
        <aside className="w-80 bg-surface-1 border-r border-surface-2 flex-shrink-0 overflow-hidden flex flex-col">
          {leftPanel}
        </aside>

        {/* Center - Main Chart & Price */}
        <main className="flex-1 bg-surface-3 overflow-hidden flex flex-col">
          {mainContent}
        </main>

        {/* Right Panel - Action Guides */}
        <aside className="w-96 bg-surface-1 border-l border-surface-2 flex-shrink-0 overflow-hidden flex flex-col">
          {rightPanel}
        </aside>
      </div>

      {/* Bottom Panel - Optional */}
      {bottomPanel && (
        <footer className="h-48 bg-surface-1 border-t border-surface-2 flex-shrink-0 overflow-hidden">
          {bottomPanel}
        </footer>
      )}
    </div>
  );
};

// Mobile-responsive version
export const MobileDashboardLayout: React.FC<{
  activeTab: 'notices' | 'main' | 'actions' | 'info';
  onTabChange: (tab: 'notices' | 'main' | 'actions' | 'info') => void;
  header: React.ReactNode;
  content: React.ReactNode;
}> = ({ activeTab, onTabChange, header, content }) => {
  return (
    <div className="h-screen w-screen overflow-hidden bg-surface-3 text-gray-100 flex flex-col">
      {/* Header */}
      <header className="h-12 bg-surface-1 border-b border-surface-2 flex-shrink-0">
        {header}
      </header>

      {/* Content */}
      <main className="flex-1 overflow-auto">
        {content}
      </main>

      {/* Bottom Navigation */}
      <nav className="h-14 bg-surface-1 border-t border-surface-2 flex-shrink-0">
        <div className="h-full flex items-center justify-around">
          <TabButton
            active={activeTab === 'notices'}
            onClick={() => onTabChange('notices')}
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            }
            label="공지"
          />
          <TabButton
            active={activeTab === 'main'}
            onClick={() => onTabChange('main')}
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
              </svg>
            }
            label="차트"
          />
          <TabButton
            active={activeTab === 'actions'}
            onClick={() => onTabChange('actions')}
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            }
            label="실행"
          />
          <TabButton
            active={activeTab === 'info'}
            onClick={() => onTabChange('info')}
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
            label="정보"
          />
        </div>
      </nav>
    </div>
  );
};

const TabButton: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}> = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center px-4 py-1 transition-colors ${
      active ? 'text-trade-accent' : 'text-trade-neutral hover:text-gray-300'
    }`}
  >
    {icon}
    <span className="text-xs mt-1">{label}</span>
  </button>
);

export default DashboardLayout;
