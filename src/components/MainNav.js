const navItems = [
  { route: "timer", label: "Таймер" },
  { route: "stats", label: "Статистика" },
  { route: "dictionary", label: "Словник" },
  { route: "calendar", label: "Календар" },
];

export function renderMainNav(container, activeRoute) {
  container.innerHTML = navItems
    .map((item) => {
      const activeClass = item.route === activeRoute ? "is-active" : "";
      return `<a class="nav-link ${activeClass}" href="#/${item.route}" data-route="${item.route}">${item.label}</a>`;
    })
    .join("");
}
