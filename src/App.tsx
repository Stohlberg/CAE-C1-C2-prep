import { useEffect, useState } from 'react';
import { APP_NAME } from './config';
import { usePlacement, usePlan } from './lib/store';
import Welcome from './screens/Welcome';
import Placement from './screens/Placement';
import Results from './screens/Results';
import Today from './screens/Today';
import SettingsScreen from './screens/Settings';
import Practice from './screens/Practice';
import Cards from './screens/Cards';
import { ROUTES, type Route } from './lib/nav';


function readHash(): Route | undefined {
  const h = location.hash.replace('#', '') as Route;
  return ROUTES.includes(h) ? h : undefined;
}

export default function App() {
  const [hash, setHash] = useState(readHash());
  const placement = usePlacement();
  const plan = usePlan();
  useEffect(() => {
    const on = () => setHash(readHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => {
    document.title = APP_NAME;
  }, []);

  if (placement === undefined || plan === undefined) return null;
  const fallback: Route = plan ? 'today' : placement ? 'results' : 'welcome';
  const route = hash ?? fallback;

  const nav: { id: Route; label: string; show: boolean; icon: string }[] = [
    { id: plan ? 'today' : 'welcome', label: plan ? 'Today' : 'Start', show: true, icon: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z' },
    { id: 'practice', label: 'Practice', show: true, icon: 'M5 4h11l3 3v13H5zM8 10h8M8 14h8M8 18h5' },
    { id: 'cards', label: 'Cards', show: true, icon: 'M7 6h12v14H7zM4 4v13' },
    { id: 'results', label: 'My level', show: !!placement, icon: 'M5 20V12M10 20V7M15 20v-9M20 20V4' },
    { id: 'settings', label: 'Settings', show: true, icon: '' },
  ];
  const tabs = nav.filter((n) => n.show && n.id !== 'settings');

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href={`#${fallback}`}>
            <img src="./icon.svg" alt="" />
            <span>{APP_NAME}</span>
          </a>
          <nav className="nav" aria-label="Main">
            {nav.filter((n) => n.show).map((n) => (
              <a key={n.id} href={`#${n.id}`} className={route === n.id ? 'active' : ''} aria-current={route === n.id ? 'page' : undefined}>
                {n.label}
              </a>
            ))}
          </nav>
          <a className={`gear ${route === 'settings' ? 'active' : ''}`} href="#settings" aria-label="Settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
          </a>
        </div>
      </header>
      <nav className="tabbar" aria-label="Main">
        {tabs.map((n) => (
          <a key={n.id} href={`#${n.id}`} className={route === n.id ? 'active' : ''} aria-current={route === n.id ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={n.icon} /></svg>
            {n.label}
          </a>
        ))}
      </nav>
      <main>
        {route === 'welcome' && <Welcome />}
        {route === 'placement' && <Placement />}
        {route === 'results' && (placement ? <Results placement={placement} plan={plan} /> : <Welcome />)}
        {route === 'today' && (plan && placement ? <Today plan={plan} placement={placement} /> : <Welcome />)}
        {route === 'settings' && <SettingsScreen />}
        {route === 'practice' && <Practice />}
        {route === 'cards' && <Cards />}
      </main>
    </>
  );
}
