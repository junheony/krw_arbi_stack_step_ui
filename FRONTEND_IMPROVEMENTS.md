# Frontend Code Improvement Recommendations

## Current State Analysis

The current frontend ([web/src/App.tsx](web/src/App.tsx)) is a single 1620+ line React component. While functional, this monolithic structure has several drawbacks:

### Issues
1. **Maintainability**: Difficult to understand, modify, and test
2. **Reusability**: Components are not modular or reusable
3. **Performance**: Large component causes unnecessary re-renders
4. **Type Safety**: Limited TypeScript type definitions
5. **State Management**: Complex useState calls scattered throughout
6. **Code Organization**: Business logic mixed with UI code

## Recommended Architecture

### Proposed Directory Structure

```
web/src/
├── components/           # Reusable UI components
│   ├── common/
│   │   ├── Badge.tsx
│   │   ├── Card.tsx
│   │   ├── Button.tsx
│   │   └── Input.tsx
│   ├── features/
│   │   ├── NoticeIntake/
│   │   │   ├── NoticeIntakeCard.tsx
│   │   │   └── MonitorControls.tsx
│   │   ├── PipelineFlow/
│   │   │   ├── PipelineFlowCard.tsx
│   │   │   └── StepIndicator.tsx
│   │   ├── BridgeDesk/
│   │   │   ├── BridgeDeskCard.tsx
│   │   │   ├── BridgeStats.tsx
│   │   │   └── GasPrice.tsx
│   │   ├── Portfolio/
│   │   │   ├── PortfolioCard.tsx
│   │   │   ├── CEXHoldings.tsx
│   │   │   └── DEXWallets.tsx
│   │   ├── Monitor/
│   │   │   ├── ListingMonitor.tsx
│   │   │   ├── PriceMonitor.tsx
│   │   │   └── Orderbook.tsx
│   │   ├── Guides/
│   │   │   ├── ExecutionGuidesCard.tsx
│   │   │   ├── DEXGuide.tsx
│   │   │   ├── SellGuide.tsx
│   │   │   └── TravelRuleGuide.tsx
│   │   ├── History/
│   │   │   ├── PastCasesCard.tsx
│   │   │   └── LogsCard.tsx
│   │   └── TGE/
│   │       └── TGECard.tsx
│   └── layout/
│       ├── Header.tsx
│       ├── MainLayout.tsx
│       └── Sidebar.tsx
├── hooks/               # Custom React hooks
│   ├── useWebSocket.ts
│   ├── useAPI.ts
│   ├── usePortfolio.ts
│   ├── useOrderbook.ts
│   ├── useMonitoring.ts
│   └── useBackendConnection.ts
├── services/           # API & external services
│   ├── api.ts
│   ├── websocket.ts
│   └── constants.ts
├── types/             # TypeScript type definitions
│   ├── api.ts
│   ├── state.ts
│   └── components.ts
├── utils/            # Utility functions
│   ├── formatters.ts
│   ├── colors.ts
│   └── helpers.ts
├── context/          # React Context providers
│   ├── AppStateContext.tsx
│   └── WebSocketContext.tsx
├── App.tsx          # Main app component (much smaller)
└── main.tsx        # Entry point
```

## Specific Improvements

### 1. Extract Common Components

**Current:**
```tsx
const Badge: React.FC<BadgeProps> = ({text, tone='default'}) => { ... }
const Card: React.FC<CardProps> = ({title, right=null, children}) => { ... }
```

**Recommended:**
```tsx
// components/common/Badge.tsx
export interface BadgeProps {
  text: string;
  tone?: 'ok' | 'warn' | 'danger' | 'info' | 'default';
}

export const Badge: React.FC<BadgeProps> = ({ text, tone = 'default' }) => {
  const colors = useBadgeColors(tone);
  return (
    <span className="badge" style={colors}>
      {text}
    </span>
  );
};

// components/common/Card.tsx
export interface CardProps {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}

export const Card: React.FC<CardProps> = ({ title, right, children }) => {
  return (
    <div className="card">
      <div className="card-header">
        <h3>{title}</h3>
        {right}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
};
```

### 2. Create Custom Hooks

**Extract WebSocket logic:**
```tsx
// hooks/useWebSocket.ts
export const useWebSocket = (url: string) => {
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const ws = useRef<WebSocket | null>(null);

  const subscribe = useCallback((handler: (data: any) => void) => {
    // WebSocket message handling
  }, []);

  return { status, subscribe };
};
```

**Extract API calls:**
```tsx
// hooks/useAPI.ts
export const useAPI = () => {
  const [baseUrl, setBaseUrl] = useState('http://localhost:8000');

  const fetchJSON = useCallback(async (path: string, options?: RequestInit) => {
    // Fetch logic with error handling and reconnection
  }, [baseUrl]);

  return { fetchJSON, baseUrl, setBaseUrl };
};
```

**Extract portfolio logic:**
```tsx
// hooks/usePortfolio.ts
export const usePortfolio = (symbol?: string) => {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(false);
  const { fetchJSON } = useAPI();

  const load = useCallback(async (symbolOverride?: string) => {
    setLoading(true);
    // Load portfolio data
    setLoading(false);
  }, [symbol]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [load]);

  return { portfolio, loading, reload: load };
};
```

### 3. Define TypeScript Types

```tsx
// types/api.ts
export interface StatusResponse {
  running: boolean;
  dry_run: boolean;
  market: string;
  route: string;
  symbol: string;
  last_action: string;
  last_ts: number;
  step: string;
  bridge: {
    mode: string;
    selected: string | null;
  };
}

export interface PredictRequest {
  symbol: string;
  upstream_url: string;
  prefer?: string;
}

export interface BridgeCandidate {
  name: string;
  score: number;
  eta_min: number;
  fee_usd: number;
  trust: number;
  score_detail?: string[];
  supported_chains?: string[];
  supported_tokens?: string[];
}

// types/state.ts
export interface AppState {
  status: StatusResponse | null;
  logs: LogEntry[];
  bridgeCands: BridgeCandidate[];
  gasPrices: Record<string, number>;
  // ... other state
}

export interface LogEntry {
  ts: number;
  text: string;
  tone: 'info' | 'warn' | 'error' | 'success';
}
```

### 4. Create Feature Components

**Notice Intake Card:**
```tsx
// components/features/NoticeIntake/NoticeIntakeCard.tsx
export const NoticeIntakeCard: React.FC = () => {
  const [noticeUrl, setNoticeUrl] = useState('');
  const [symbol, setSymbol] = useState('FF');
  const { predict, monitor } = useNoticeAPI();

  return (
    <Card title="Notice Intake" right={<Badge text={`심볼: ${symbol}`} tone="info" />}>
      {/* Card content */}
    </Card>
  );
};
```

**Bridge Desk Card:**
```tsx
// components/features/BridgeDesk/BridgeDeskCard.tsx
export const BridgeDeskCard: React.FC = () => {
  const {
    candidates,
    mode,
    selected,
    suggest,
    setMode
  } = useBridge();

  return (
    <Card title="Bridge Desk">
      {/* Bridge configuration UI */}
    </Card>
  );
};
```

### 5. Implement Context for Global State

```tsx
// context/AppStateContext.tsx
interface AppStateContextType {
  state: AppState;
  actions: {
    updateStatus: (status: StatusResponse) => void;
    addLog: (text: string, tone: LogTone) => void;
    // ... other actions
  };
}

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(initialState);

  const actions = useMemo(() => ({
    updateStatus: (status: StatusResponse) => {
      setState(prev => ({ ...prev, status }));
    },
    addLog: (text: string, tone: LogTone) => {
      setState(prev => ({
        ...prev,
        logs: [...prev.logs.slice(-199), { ts: Date.now(), text, tone }]
      }));
    },
  }), []);

  return (
    <AppStateContext.Provider value={{ state, actions }}>
      {children}
    </AppStateContext.Provider>
  );
};
```

### 6. Refactored Main App Component

```tsx
// App.tsx
export default function App() {
  return (
    <AppStateProvider>
      <WebSocketProvider>
        <MainLayout>
          <Header />
          <div className="grid-layout">
            <div className="column-main">
              <NoticeIntakeCard />
              <ListingMonitor />
              <PipelineFlowCard />
              <StatusBoard />
              <BridgeDeskCard />
            </div>
            <div className="column-side">
              <PortfolioCard />
              <PredictionSummary />
              <PriceMonitor />
              <OrderbookCard />
            </div>
            <div className="column-tertiary">
              <ExecutionGuidesCard />
              <ListingReviewsCard />
              <TGECard />
              <PastCasesCard />
              <LogsCard />
            </div>
          </div>
        </MainLayout>
      </WebSocketProvider>
    </AppStateProvider>
  );
}
```

## Implementation Strategy

### Phase 1: Foundation (Week 1)
1. Create directory structure
2. Set up TypeScript types
3. Extract utility functions
4. Create common components (Badge, Card, Button)

### Phase 2: Custom Hooks (Week 2)
1. Extract WebSocket logic → `useWebSocket`
2. Extract API calls → `useAPI`
3. Create domain-specific hooks (`usePortfolio`, `useOrderbook`, etc.)

### Phase 3: Feature Components (Week 3-4)
1. Break down App.tsx into feature components
2. Move each "card" into its own component
3. Implement proper prop types and interfaces

### Phase 4: State Management (Week 5)
1. Implement React Context for global state
2. Replace prop drilling with context
3. Optimize re-renders

### Phase 5: Polish & Optimization (Week 6)
1. Add proper error boundaries
2. Implement loading states
3. Add unit tests
4. Performance optimization

## Benefits

After refactoring:
- **Maintainability**: Each component has a single responsibility
- **Testability**: Smaller components are easier to test
- **Reusability**: Components can be used across the application
- **Performance**: React can optimize re-renders better
- **Type Safety**: Comprehensive TypeScript types catch errors early
- **Developer Experience**: Easier to onboard new developers

## Quick Wins (Can implement immediately)

1. **Extract formatters:**
   - Move `fmt`, `fmtNum`, `fmtPct` to `utils/formatters.ts`

2. **Extract color utilities:**
   - Move `toneColor` to `utils/colors.ts`

3. **Extract constants:**
   - Move `chains`, `STEPS`, etc. to `services/constants.ts`

4. **Create Badge component:**
   - Extract `Badge` to `components/common/Badge.tsx`

5. **Create Card component:**
   - Extract `Card` to `components/common/Card.tsx`

## Additional Recommendations

### Add ESLint & Prettier
```bash
npm install -D eslint prettier eslint-config-prettier eslint-plugin-react eslint-plugin-react-hooks
```

### Add Testing
```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom
```

### Consider State Management Library
For complex state, consider:
- **Zustand**: Lightweight, simple API
- **Jotai**: Atomic state management
- **Redux Toolkit**: If you need time-travel debugging

### Add CSS Organization
Consider:
- **CSS Modules**: Scoped styles
- **Tailwind CSS**: Utility-first CSS
- **Styled Components**: CSS-in-JS

## Conclusion

The current codebase is functional but would benefit significantly from modularization. Start with quick wins (extracting utilities and common components) and gradually work towards a fully modular architecture.

The proposed structure will make the codebase more maintainable, testable, and scalable for future features.
