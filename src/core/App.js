import { createRouter } from "../router/router.js";
import { renderMainNav } from "../components/MainNav.js";
import { initToast } from "../components/Toast.js";
import { renderTimerView } from "../views/TimerView.js";
import { renderStatsView } from "../views/StatsView.js";
import { renderDictionaryView } from "../views/DictionaryView.js";
import { renderCalendarView } from "../views/CalendarView.js";
import { onEvent } from "../utils/eventBus.js";
import { incrementFocusSubject } from "../services/progressService.js";

const routeTable = {
  timer: renderTimerView,
  stats: renderStatsView,
  dictionary: renderDictionaryView,
  calendar: renderCalendarView,
};

export function initApp() {
  const navRoot = document.getElementById("main-nav");
  const viewRoot = document.getElementById("view-root");

  if (!navRoot || !viewRoot) {
    throw new Error("Не знайдено ключові контейнери застосунку");
  }

  let teardownCurrentView = null;

  const router = createRouter({
    defaultRoute: "timer",
    onRouteChange: (route) => {
      renderMainNav(navRoot, route);

      if (typeof teardownCurrentView === "function") {
        teardownCurrentView();
      }

      const renderView = routeTable[route] || routeTable.timer;
      teardownCurrentView = renderView(viewRoot) || null;
    },
  });

  navRoot.addEventListener("click", (event) => {
    const link = event.target.closest("[data-route]");
    if (!link) {
      return;
    }

    event.preventDefault();
    router.navigate(link.getAttribute("data-route"));
  });

  onEvent("pomodoro:work-completed", () => {
    incrementFocusSubject(1);
  });

  initToast();
  router.start();
}
