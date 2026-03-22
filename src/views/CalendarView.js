import {
  subscribeDeadlines,
  addDeadline,
  removeDeadline,
  getDeadlineState,
} from "../services/deadlineService.js";
import { formatDate } from "../utils/formatters.js";

const weekDays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

function getMonthLabel(baseDate) {
  return new Intl.DateTimeFormat("uk-UA", {
    month: "long",
    year: "numeric",
  }).format(baseDate);
}

function buildCalendarMatrix(baseDate) {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const dayOfWeek = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];

  for (let i = 0; i < dayOfWeek; i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day).toISOString().slice(0, 10);
    cells.push(date);
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

export function renderCalendarView(container) {
  container.innerHTML = `
    <section class="panel calendar-layout">
      <article class="surface-block">
        <div class="calendar-head">
          <button class="secondary-btn" id="month-prev">←</button>
          <h2 id="month-label"></h2>
          <button class="secondary-btn" id="month-next">→</button>
        </div>

        <div class="calendar-weekdays">
          ${weekDays.map((day) => `<span>${day}</span>`).join("")}
        </div>

        <div id="calendar-grid" class="calendar-grid"></div>
      </article>

      <article class="surface-block">
        <h2>Дедлайни</h2>
        <form id="deadline-form" class="settings-grid">
          <label>Назва
            <input class="text-field" name="title" required />
          </label>
          <label>Дата
            <input class="text-field" type="date" name="date" required />
          </label>
          <label>Категорія
            <input class="text-field" name="category" placeholder="Тест / Лексика / Есе" />
          </label>
          <label>Нотатка
            <input class="text-field" name="notes" />
          </label>
          <button class="primary-btn" type="submit">Додати дедлайн</button>
        </form>

        <div id="deadline-list" class="deadline-list"></div>
      </article>
    </section>
  `;

  const monthLabel = container.querySelector("#month-label");
  const grid = container.querySelector("#calendar-grid");
  const deadlineList = container.querySelector("#deadline-list");
  const form = container.querySelector("#deadline-form");
  const prevMonth = container.querySelector("#month-prev");
  const nextMonth = container.querySelector("#month-next");

  let currentMonthDate = new Date();
  currentMonthDate.setDate(1);
  let deadlineState = getDeadlineState();

  const render = () => {
    monthLabel.textContent = getMonthLabel(currentMonthDate);
    const cells = buildCalendarMatrix(currentMonthDate);

    const deadlineCounters = deadlineState.deadlines.reduce((acc, deadline) => {
      acc.set(deadline.date, (acc.get(deadline.date) || 0) + 1);
      return acc;
    }, new Map());

    grid.innerHTML = cells
      .map((date) => {
        if (!date) {
          return `<div class="day-cell is-empty"></div>`;
        }

        const dayNumber = Number.parseInt(date.slice(-2), 10);
        const count = deadlineCounters.get(date) || 0;

        return `
          <div class="day-cell ${count > 0 ? "has-deadline" : ""}">
            <strong>${dayNumber}</strong>
            ${count > 0 ? `<span class="day-badge">${count}</span>` : ""}
          </div>
        `;
      })
      .join("");

    if (!deadlineState.deadlines.length) {
      deadlineList.innerHTML = `<p class="empty-state">Дедлайнів поки немає.</p>`;
      return;
    }

    deadlineList.innerHTML = deadlineState.deadlines
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(
        (deadline) => `
          <article class="deadline-card">
            <div>
              <h3>${deadline.title}</h3>
              <p>${formatDate(deadline.date)} • ${deadline.category}</p>
              <small>${deadline.notes || ""}</small>
            </div>
            <button class="secondary-btn" data-remove-id="${deadline.id}">Видалити</button>
          </article>
        `
      )
      .join("");
  };

  const unsubscribe = subscribeDeadlines((state) => {
    deadlineState = state;
    render();
  });

  prevMonth.addEventListener("click", () => {
    currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);
    render();
  });

  nextMonth.addEventListener("click", () => {
    currentMonthDate.setMonth(currentMonthDate.getMonth() + 1);
    render();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    addDeadline({
      title: form.elements.title.value,
      date: form.elements.date.value,
      category: form.elements.category.value,
      notes: form.elements.notes.value,
    });

    form.reset();
  });

  deadlineList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-id]");
    if (!button) {
      return;
    }

    removeDeadline(button.getAttribute("data-remove-id"));
  });

  return () => {
    unsubscribe();
  };
}
