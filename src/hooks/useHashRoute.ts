import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

export type Route = "home" | "plp" | "att" | "yog";
const ROUTES: readonly string[] = ["plp", "att", "yog"];
const ORDER: Record<Route, number> = { home: 0, plp: 1, att: 2, yog: 3 };

function read(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  return (ROUTES.includes(h) ? h : "home") as Route;
}

/**
 * Hash routing (keeps the v1 deep links #plp, #att, #yog). Route changes run
 * inside a View Transition where supported, so pages slide in the direction of
 * travel and shared elements (the report title) morph between pages.
 */
export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(read);
  const current = useRef(route);
  useEffect(() => {
    const onChange = () => {
      const next = read();
      if (next === current.current) return;
      const update = () => { flushSync(() => setRoute(next)); current.current = next; };
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || reduce) { update(); return; }
      document.documentElement.dataset.navDir = ORDER[next] >= ORDER[current.current] ? "forward" : "back";
      const t = document.startViewTransition(update);
      void t.finished.finally(() => { delete document.documentElement.dataset.navDir; });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function navigate(route: Route) {
  window.location.hash = route === "home" ? "" : route;
}
