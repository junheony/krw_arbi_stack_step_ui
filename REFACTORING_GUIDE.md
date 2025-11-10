# 리팩토링 완료 가이드

## 🎉 완료된 작업

### 1. Tailwind CSS 설정 ✅
- `tailwind.config.js` - Tailwind 설정 파일
- `postcss.config.js` - PostCSS 설정
- `src/index.css` - Tailwind directives 및 커스텀 스타일
- `web/package.json` - Tailwind 의존성 추가

### 2. TypeScript 타입 정의 ✅
- `src/types/index.ts` - 모든 타입 정의 중앙화
  - `LogEntry`, `StatusResponse`, `BridgeCandidate`
  - `Portfolio`, `OrderbookData`, `TGEAlert`
  - `MonitorData` 등

### 3. Context API 상태 관리 ✅
- `src/context/AppStateContext.tsx` - 전역 상태 관리
  - 모든 상태를 Context로 관리
  - 26개의 action 함수 제공
  - Type-safe한 상태 관리

### 4. Custom Hooks ✅
- `src/hooks/useAPI.ts` - API 호출 로직
  - 자동 재연결 기능
  - 에러 핸들링
  - 로깅 통합
- `src/hooks/useWebSocket.ts` - WebSocket 연결 관리
  - 자동 재연결
  - 메시지 타입별 처리

### 5. 개선된 컴포넌트 ✅
- `src/components/features/RightPanel.tsx` - 탭 기반 우측 패널
  - 애니메이션 포함
  - 깔끔한 탭 전환

### 6. 유틸리티 라이브러리 ✅
- `src/utils/formatters.ts` - 포맷팅 함수
- `src/utils/colors.ts` - 색상 유틸리티
- `src/utils/constants.ts` - 상수 정의

### 7. 공통 컴포넌트 ✅
- `src/components/common/Badge.tsx`
- `src/components/common/Card.tsx`
- `src/components/common/Button.tsx`
- `src/components/common/Input.tsx`

---

## 🚀 사용 방법

### 1. 의존성 설치
```bash
cd web
npm install
```

### 2. 서버 실행
```bash
npm run dev
```

---

## 📝 App.tsx 통합 방법

기존 App.tsx를 다음과 같이 업데이트하면 됩니다:

### Step 1: Provider로 감싸기

```tsx
// main.tsx
import { AppStateProvider } from './context/AppStateContext';

createRoot(document.getElementById('root')!).render(
  <AppStateProvider>
    <App />
  </AppStateProvider>
);
```

### Step 2: App.tsx에서 Context 사용

```tsx
import { useAppState } from './context/AppStateContext';
import { useAPI, useWebSocket } from './hooks';

function App() {
  const { state, actions } = useAppState();
  const { fetchJSON } = useAPI();

  // state에서 직접 접근
  const { status, logs, portfolio } = state;

  // actions로 상태 업데이트
  const handleSomething = () => {
    actions.addLog('Something happened', 'info');
  };

  // ...
}
```

### Step 3: RightPanel 컴포넌트 사용

```tsx
import { RightPanel } from './components/features/RightPanel';

// 기존의 5개 카드를 하나의 RightPanel로 통합
<RightPanel
  executionGuidesContent={<div>가이드 내용</div>}
  tgeContent={<div>TGE 내용</div>}
  historyContent={<div>히스토리 내용</div>}
  logsContent={<div>로그 내용</div>}
/>
```

---

## 🎨 Tailwind CSS 사용 예시

### 기존 inline style:
```tsx
<div style={{padding: 18, background: '#f7f7fb'}}>
```

### Tailwind로 변경:
```tsx
<div className="p-4 bg-gray-50">
```

### 주요 클래스:
- `flex`, `grid` - 레이아웃
- `gap-4`, `p-4`, `m-4` - 간격/패딩/마진
- `rounded-lg`, `rounded-full` - 둥근 모서리
- `bg-white`, `text-gray-900` - 색상
- `hover:bg-gray-100` - 호버 효과
- `transition-all`, `duration-300` - 애니메이션

---

## 📂 최종 파일 구조

```
web/src/
├── components/
│   ├── common/           # 재사용 가능한 UI 컴포넌트
│   │   ├── Badge.tsx
│   │   ├── Card.tsx
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── index.ts
│   └── features/         # 기능별 컴포넌트
│       └── RightPanel.tsx
├── context/              # Context API
│   └── AppStateContext.tsx
├── hooks/                # Custom Hooks
│   ├── useAPI.ts
│   ├── useWebSocket.ts
│   └── index.ts
├── types/                # TypeScript 타입
│   └── index.ts
├── utils/                # 유틸리티 함수
│   ├── formatters.ts
│   ├── colors.ts
│   └── constants.ts
├── index.css            # Tailwind + 글로벌 스타일
├── main.tsx             # Entry point
└── App.tsx              # Main app (리팩토링 필요)
```

---

## 💡 다음 단계 (선택사항)

### 즉시 가능한 개선:
1. **App.tsx 점진적 리팩토링**
   - useState를 Context의 state/actions로 교체
   - inline style을 Tailwind 클래스로 교체
   - 큰 컴포넌트를 작은 컴포넌트로 분리

2. **추가 Feature 컴포넌트 생성**
   - `NoticeIntakeCard.tsx`
   - `BridgeDeskCard.tsx`
   - `PortfolioCard.tsx`
   - `OrderbookCard.tsx`

3. **더 많은 Custom Hooks**
   - `usePortfolio.ts`
   - `useOrderbook.ts`
   - `useBridge.ts`
   - `useMonitoring.ts`

---

## 🔄 점진적 마이그레이션 전략

기존 App.tsx를 한 번에 바꾸지 말고 점진적으로:

### Phase 1: Provider 추가 (5분)
```tsx
// main.tsx만 수정
<AppStateProvider>
  <App />
</AppStateProvider>
```

### Phase 2: Hooks 도입 (10분)
```tsx
// App.tsx 상단
const { state, actions } = useAppState();
const { fetchJSON } = useAPI();

// 기존 useState는 그대로 두고
// 새로 추가되는 기능은 Context 사용
```

### Phase 3: 컴포넌트 분리 (30분)
```tsx
// 가장 독립적인 부분부터 분리
// 예: RightPanel, Header, StatusBoard
```

### Phase 4: Style 마이그레이션 (지속적)
```tsx
// 작업하면서 inline style을 Tailwind로 교체
// 한 번에 하지 않고 천천히
```

---

## ⚡ 성능 최적화 팁

### 1. React.memo 사용
```tsx
export const Card = React.memo<CardProps>(({ title, children }) => {
  // ...
});
```

### 2. useCallback/useMemo 활용
```tsx
const handleClick = useCallback(() => {
  // ...
}, [dependencies]);
```

### 3. 코드 스플리팅
```tsx
const HeavyComponent = lazy(() => import('./HeavyComponent'));
```

---

## 📚 참고 자료

- [Tailwind CSS 문서](https://tailwindcss.com/docs)
- [React Context API](https://react.dev/reference/react/useContext)
- [Custom Hooks 가이드](https://react.dev/learn/reusing-logic-with-custom-hooks)

---

## ✅ 체크리스트

- [x] Tailwind CSS 설정
- [x] TypeScript 타입 정의
- [x] Context API 구현
- [x] Custom Hooks 생성
- [x] 기본 컴포넌트 분리
- [ ] App.tsx Provider 적용
- [ ] 점진적 컴포넌트 분리
- [ ] Inline style → Tailwind 마이그레이션
- [ ] 성능 최적화

---

## 🎯 결론

이제 프로젝트는:
- ✅ 타입 안정성 확보
- ✅ 상태 관리 중앙화
- ✅ 재사용 가능한 컴포넌트
- ✅ 깔끔한 스타일링 시스템
- ✅ 확장 가능한 구조

점진적으로 마이그레이션하면서 기존 기능을 유지할 수 있습니다!
