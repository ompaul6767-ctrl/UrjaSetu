import { useEffect, useRef, useState } from 'react';

function getSummaryUrl() {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) {
    return import.meta.env.PROD
      ? '/api/public/summary'
      : 'http://localhost:5000/api/public/summary';
  }
  const cleaned = raw.replace(/\/+$/, '');
  const apiBase = cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
  return `${apiBase}/public/summary`;
}

export default function usePublicSummary() {
  const [documentVisible, setDocumentVisible] = useState(
    () => typeof document === 'undefined' || !document.hidden
  );
  const [data, setData] = useState(null);
  const dataRef = useRef(null);
  const hasFetchedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const updateVisibility = () => setDocumentVisible(!document.hidden);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => document.removeEventListener('visibilitychange', updateVisibility);
  }, []);

  useEffect(() => {
    let active = true;
    let fetching = false;
    const controllers = new Set();
    let timer;
    const url = getSummaryUrl();

    const loadSummary = async () => {
      if (fetching || !active) return;
      fetching = true;
      const controller = new AbortController();
      controllers.add(controller);
      if (!dataRef.current) setLoading(true);
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) {
          throw new Error(`Public summary request failed (${response.status}).`);
        }
        const summary = await response.json();
        if (active) {
          dataRef.current = summary;
          setData(summary);
          setError('');
        }
      } catch (requestError) {
        if (active && requestError.name !== 'AbortError') {
          setError(requestError.message || 'Live data unavailable.');
          if (import.meta.env.DEV) {
            console.error('[Public summary] Request failed:', requestError);
          }
        }
      } finally {
        controllers.delete(controller);
        fetching = false;
        if (active) {
          setLoading(false);
        }
      }
    };

    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      loadSummary();
    } else if (documentVisible) {
      loadSummary();
    }
    if (documentVisible) timer = window.setInterval(loadSummary, 15_000);

    return () => {
      active = false;
      window.clearInterval(timer);
      controllers.forEach((controller) => controller.abort());
    };
  }, [documentVisible]);

  return { data, loading, error, updatedAt: data?.updatedAt || null };
}
