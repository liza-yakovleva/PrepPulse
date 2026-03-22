import { subscribeProgress, calculateOverallProgress } from "../services/progressService.js";
import { subscribePomodoro } from "../services/pomodoroService.js";
import { renderProgressBar } from "../components/ProgressBar.js";
import { formatShortDay } from "../utils/formatters.js";

function buildDailySeries(history) {
  const totals = new Map();

  history.forEach((stamp) => {
    const date = new Date(stamp).toISOString().slice(0, 10);
    totals.set(date, (totals.get(date) || 0) + 1);
  });

  const series = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setDate(day.getDate() - offset);
    const key = day.toISOString().slice(0, 10);

    series.push({
      key,
      label: formatShortDay(day),
      value: totals.get(key) || 0,
    });
  }

  return series;
}

export function renderStatsView(container) {
  container.innerHTML = `
    <section class="panel stats-layout">
      <article class="surface-block">
        <h2>Загальний прогрес підготовки</h2>
        <p id="overall-progress" class="kpi-value">0%</p>
        <div id="subjects-progress"></div>
      </article>

      <article class="surface-block">
        <h2>Фокус-сесії за 7 днів</h2>
        <div id="weekly-chart" class="weekly-chart"></div>
      </article>
    </section>
  `;

  const overallElement = container.querySelector("#overall-progress");
  const subjectsRoot = container.querySelector("#subjects-progress");
  const chartRoot = container.querySelector("#weekly-chart");

  let progressSnapshot = null;
  let pomodoroSnapshot = null;

  const render = () => {
    if (!progressSnapshot || !pomodoroSnapshot) {
      return;
    }

    const overall = calculateOverallProgress(progressSnapshot);
    overallElement.textContent = `${overall.percentage}% (${overall.totalCompleted}/${overall.totalTarget})`;

    subjectsRoot.innerHTML = progressSnapshot.subjects
      .map((subject) =>
        renderProgressBar({
          label: subject.title,
          completed: subject.completed,
          target: subject.target,
        })
      )
      .join("");

    const series = buildDailySeries(pomodoroSnapshot.history);
    const maxValue = Math.max(1, ...series.map((item) => item.value));

    chartRoot.innerHTML = series
      .map((item) => {
        const barHeight = Math.round((item.value / maxValue) * 100);
        return `
          <div class="day-col">
            <div class="day-bar-wrap">
              <span class="day-bar" style="height: ${barHeight}%"></span>
            </div>
            <strong>${item.value}</strong>
            <p>${item.label}</p>
          </div>
        `;
      })
      .join("");
  };

  const unsubProgress = subscribeProgress((state) => {
    progressSnapshot = state;
    render();
  });

  const unsubPomodoro = subscribePomodoro((state) => {
    pomodoroSnapshot = state;
    render();
  });

  return () => {
    unsubProgress();
    unsubPomodoro();
  };
}
