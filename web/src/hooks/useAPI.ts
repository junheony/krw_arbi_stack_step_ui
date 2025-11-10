import { useCallback } from 'react';
import { useAppState } from '../context/AppStateContext';

interface FetchOptions extends RequestInit {
  quietCodes?: number[];
  quietNetwork?: boolean;
  label?: string;
}

export const useAPI = () => {
  const { state, actions } = useAppState();
  const { baseUrl } = state;

  const ensureBackendConnection = useCallback(
    async (preferred?: string): Promise<string | null> => {
      const candidates = Array.from(
        new Set([
          preferred,
          baseUrl,
          'http://localhost:8000',
          'http://127.0.0.1:8000',
          'http://0.0.0.0:8000',
          'http://localhost:8001',
          'http://127.0.0.1:8001',
          'http://localhost:8002',
          'http://127.0.0.1:8002',
          'http://0.0.0.0:8002',
        ].filter(Boolean))
      ) as string[];

      for (const url of candidates) {
        try {
          const res = await fetch(url + '/api/status');
          if (res.ok) {
            if (url !== baseUrl) {
              actions.setBaseUrl(url);
              actions.addLog(`Reconnected → ${url}`, 'success');
            }
            return url;
          }
        } catch {
          // Continue to next candidate
        }
      }
      return null;
    },
    [baseUrl, actions]
  );

  const fetchJSON = useCallback(
    async <T = any>(
      path: string,
      init?: RequestInit,
      opts: FetchOptions = {},
      attempt = 0
    ): Promise<T | null> => {
      try {
        const res = await fetch(baseUrl + path, init);

        if (!res.ok) {
          if (opts.quietCodes?.includes(res.status)) return null;
          const label = opts.label || path;
          actions.addLog(`${label} → ${res.status} ${res.statusText}`, 'error');
          return null;
        }

        return await res.json();
      } catch (e) {
        if (attempt === 0) {
          const recovered = await ensureBackendConnection();
          if (recovered) {
            return await fetchJSON(path, init, opts, attempt + 1);
          }
        }

        if (!opts.quietNetwork) {
          const label = opts.label || path;
          actions.addLog(
            `ERR ${label}: ${e instanceof Error ? e.message : String(e)}`,
            'error'
          );
        }
        return null;
      }
    },
    [baseUrl, actions, ensureBackendConnection]
  );

  return {
    fetchJSON,
    ensureBackendConnection,
    baseUrl,
  };
};
