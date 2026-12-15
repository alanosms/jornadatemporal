import { useState } from 'react';
import { LifeView } from './features/LifeView';
import { NowView } from './features/NowView';
import { SettingsDialog } from './features/SettingsDialog';
import { SpansView } from './features/SpansView';
import { href, useRoute, type RouteName } from './useRoute';

const NAV: [RouteName, string][] = [
  ['now', 'Now'],
  ['spans', 'Spans'],
  ['life', 'Life'],
];

export function App() {
  const route = useRoute();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="shell">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="masthead">
        <a className="wordmark" href={href('now')} aria-label="Jornada Temporal, home">
          <span className="wordmark__dot" aria-hidden="true" />
          jornada temporal
        </a>
        <nav aria-label="Views" className="nav">
          {NAV.map(([name, label]) => (
            <a key={name} href={href(name)} aria-current={route.name === name ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <button type="button" className="icon-button" onClick={() => setSettingsOpen(true)} aria-label="Settings">
          <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
            <path d="M3 6h9M15 6h2M3 14h2M8 14h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="13.5" cy="6" r="1.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="6.5" cy="14" r="1.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </button>
      </header>

      <main id="main" tabIndex={-1}>
        {route.name === 'now' && <NowView />}
        {route.name === 'spans' && <SpansView params={route.params} />}
        {route.name === 'life' && <LifeView />}
      </main>

      <footer className="footer">
        <span>Runs entirely in your browser. Nothing leaves this device.</span>
        <a href="https://github.com/alanosms/jornadatemporal">Source</a>
      </footer>

      {settingsOpen && <SettingsDialog onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
