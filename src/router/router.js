function normalizeHashToRoute(hash) {
  const normalized = hash.replace(/^#\/?/, "").trim().toLowerCase();
  return normalized || "";
}

export function createRouter({ defaultRoute, onRouteChange }) {
  if (typeof onRouteChange !== "function") {
    throw new Error("onRouteChange має бути функцією");
  }

  const applyRoute = () => {
    const route = normalizeHashToRoute(window.location.hash) || defaultRoute;
    onRouteChange(route);
  };

  return {
    start() {
      window.addEventListener("hashchange", applyRoute);

      if (!normalizeHashToRoute(window.location.hash)) {
        window.location.hash = `/${defaultRoute}`;
        return;
      }

      applyRoute();
    },
    navigate(route) {
      window.location.hash = `/${route}`;
    },
  };
}
