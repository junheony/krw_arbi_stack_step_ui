import { createRoot } from 'react-dom/client';
import './index.css';
import { AppStateProvider } from './context/AppStateContext';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <AppStateProvider>
    <App />
  </AppStateProvider>
);