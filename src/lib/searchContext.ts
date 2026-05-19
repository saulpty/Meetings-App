import React, { createContext, useContext, useEffect, useRef } from 'react';

export type SearchScope = 'global' | 'page';

type SearchCtx = {
  scope: SearchScope;
  setScope: (s: SearchScope) => void;
  pageQuery: string;
  /** Pages call this to subscribe to in-page search queries */
  usePageSearch: (handler: (q: string) => void) => void;
  /** Layout calls this to broadcast a page-scoped query */
  broadcastPageSearch: (q: string) => void;
};

const Ctx = createContext<SearchCtx>({
  scope: 'global',
  setScope: () => {},
  pageQuery: '',
  usePageSearch: () => {},
  broadcastPageSearch: () => {},
});

export function useSearch() { return useContext(Ctx); }

export function SearchProvider({ children }: { children: React.ReactNode }) {
  const [scope, setScope] = React.useState<SearchScope>('global');
  const [pageQuery, setPageQuery] = React.useState('');
  const handlers = useRef<Set<(q: string) => void>>(new Set());

  const usePageSearch = (handler: (q: string) => void) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useEffect(() => {
      handlers.current.add(handler);
      return () => { handlers.current.delete(handler); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
  };

  const broadcastPageSearch = (q: string) => {
    setPageQuery(q);
    handlers.current.forEach(h => h(q));
  };

  return React.createElement(Ctx.Provider, { value: { scope, setScope, pageQuery, usePageSearch, broadcastPageSearch } }, children);
}
