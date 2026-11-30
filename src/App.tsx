import { useEffect, useState } from 'react';
import { APP_NAME } from './config';
import { usePlacement, usePlan } from './lib/store';
import Welcome from './screens/Welcome';
import Placement from './screens/Placement';
import Results from './screens/Results';
import Today from './screens/Today';
import SettingsScreen from './screens/Settings';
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

  const nav: { id: Route; label: string; show: boolean }[] = [
    { id: 'today', label: 'Today', show: !!plan },
    { id: 'results', label: 'My level', show: !!placement },
    { id: 'settings', label: 'Settings', show: true },
  ];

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
        </div>
      </header>
      <main>
        {route === 'welcome' && <Welcome />}
        {route === 'placement' && <Placement />}
        {route === 'results' && (placement ? <Results placement={placement} plan={plan} /> : <Welcome />)}
        {route === 'today' && (plan && placement ? <Today plan={plan} placement={placement} /> : <Welcome />)}
        {route === 'settings' && <SettingsScreen />}
      </main>
    </>
  );
}
