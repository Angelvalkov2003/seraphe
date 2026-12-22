import { NAVIGATION_EVENT, type NavigationDetail } from "@/lib/navigation-event";

/** Next calls this when a client navigation begins; PageLoader listens for the event. */
export function onRouterTransitionStart(url: string, type: NavigationDetail["type"]) {
  window.dispatchEvent(new CustomEvent<NavigationDetail>(NAVIGATION_EVENT, { detail: { url, type } }));
}
