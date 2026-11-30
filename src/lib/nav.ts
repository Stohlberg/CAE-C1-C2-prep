export type Route = 'today' | 'practice' | 'cards' | 'placement' | 'results' | 'settings' | 'welcome';
export const ROUTES: Route[] = ['today', 'practice', 'cards', 'placement', 'results', 'settings', 'welcome'];

export function go(route: Route) {
  location.hash = route;
  window.scrollTo(0, 0);
}
