import { useEffect, useState } from 'react';

export type RouteName = 'now' | 'spans' | 'life';

export interface Route {
  readonly name: RouteName;
  readonly params: URLSearchParams;
}

/**
 * Hash routing: three views do not justify a router dependency, and hash URLs
 * work on any static host (GitHub Pages has no SPA fallback).
 */
function parse(hash: string): Route {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?');
  const name: RouteName = path === 'spans' || path === 'life' ? path : 'now';
  return { name, params: new URLSearchParams(query) };
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const onHash = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}

export function href(name: RouteName, params?: URLSearchParams): string {
  const base = name === 'now' ? '#/' : `#/${name}`;
  const query = params?.toString();
  return query ? `${base}?${query}` : base;
}
