import { useEffect, useState } from "react";

export type Route = "home" | "plp" | "att" | "yog";
const ROUTES: readonly string[] = ["plp", "att", "yog"];

function read(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  return (ROUTES.includes(h) ? h : "home") as Route;
}

/** Hash routing keeps deep links (#plp, #att, #yog) from v1 working on static hosting. */
export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function navigate(route: Route) {
  window.location.hash = route === "home" ? "" : route;
}
