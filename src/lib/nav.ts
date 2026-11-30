export type Route = 'today' | 'placement' | 'results' | 'settings' | 'welcome';
export const ROUTES: Route[] = ['today', 'placement', 'results', 'settings', 'welcome'];

export function go(route: Route) {
  location.hash = route;
  window.scrollTo(0, 0);
}
