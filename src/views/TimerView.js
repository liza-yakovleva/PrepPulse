import {
  subscribePomodoro,
  startPomodoro,
  pausePomodoro,
  resetPomodoro,
  skipPomodoroPhase,
  switchPomodoroMode,
  updatePomodoroSettings,
} from "../services/pomodoroService.js";
import {
  subscribeProgress,
  getProgressState,
  setFocusSubject,
} from "../services/progressService.js";
import { formatSeconds } from "../utils/formatters.js";

function modeLabel(mode) {
  if (mode === "shortBreak") {
    return "Коротка перерва";
  }

  if (mode === "longBreak") {
    return "Довга перерва";
  }

  return "Фокус";
}

export function renderTimerView(container) {
  container.innerHTML = `
    <section class="panel timer-layout">
      <article class="timer-main">
        <p class="timer-mode" id="timer-mode"></p>
        <h2 class="timer-value" id="timer-value">25:00</h2>
        <p class="timer-meta" id="timer-meta"></p>

        <div class="mode-switch" id="mode-switch">
          <button class="ghost-btn" data-mode="work">Фокус</button>
          <button class="ghost-btn" data-mode="shortBreak">Коротка перерва</button>
          <button class="ghost-btn" data-mode="longBreak">Довга перерва</button>
        </div>

        <div class="timer-actions">
          <button class="primary-btn" id="btn-start">Старт</button>
          <button class="secondary-btn" id="btn-reset">Скинути</button>
          <button class="secondary-btn" id="btn-skip">Пропустити фазу</button>
        </div>
      </article>

      <aside class="timer-side">
        <article class="surface-block">
          <h3>Куди зараховувати блоки</h3>
          <label class="field-label" for="focus-subject">Навчальна секція</label>
          <select id="focus-subject" class="text-field"></select>
          <p class="field-hint">Після завершення фокус-блоку прогрес збільшиться автоматично.</p>
        </article>

        <article class="surface-block">
          <h3>Налаштування Pomodoro</h3>
          <form id="settings-form" class="settings-grid">
            <label>Фокус (хв)
              <input class="text-field" type="number" min="10" max="90" name="workMinutes" required />
            </label>
            <label>Коротка перерва (хв)
              <input class="text-field" type="number" min="3" max="30" name="shortBreakMinutes" required />
            </label>
            <label>Довга перерва (хв)
              <input class="text-field" type="number" min="10" max="60" name="longBreakMinutes" required />
            </label>
            <label>Сесій до довгої перерви
              <input class="text-field" type="number" min="2" max="8" name="sessionsBeforeLongBreak" required />
            </label>
            <button class="secondary-btn" type="submit">Оновити налаштування</button>
          </form>
        </article>
      </aside>
    </section>
  `;

  const timerMode = container.querySelector("#timer-mode");
  const timerValue = container.querySelector("#timer-value");
  const timerMeta = container.querySelector("#timer-meta");
  const startButton = container.querySelector("#btn-start");
  const resetButton = container.querySelector("#btn-reset");
  const skipButton = container.querySelector("#btn-skip");
  const modeSwitch = container.querySelector("#mode-switch");
  const focusSubject = container.querySelector("#focus-subject");
  const settingsForm = container.querySelector("#settings-form");

  let latestPomodoroState = null;
  let latestProgressState = getProgressState();

  const updateFocusSelect = (progressState) => {
    const options = progressState.subjects
      .map(
        (subject) =>
          `<option value="${subject.id}">${subject.title} (${subject.completed}/${subject.target})</option>`
      )
      .join("");

    focusSubject.innerHTML = options;
    focusSubject.value = progressState.focusSubjectId;
  };

  const updateTimerUI = (state) => {
    latestPomodoroState = state;

    timerMode.textContent = modeLabel(state.mode);
    timerValue.textContent = formatSeconds(state.secondsLeft);
    timerMeta.textContent = `Завершено фокус-сесій: ${state.completedTotal}`;
    startButton.textContent = state.isRunning ? "Пауза" : "Старт";

    Array.from(modeSwitch.querySelectorAll("button")).forEach((button) => {
      if (button.getAttribute("data-mode") === state.mode) {
        button.classList.add("is-active");
      } else {
        button.classList.remove("is-active");
      }
    });

    settingsForm.elements.workMinutes.value = state.settings.workMinutes;
    settingsForm.elements.shortBreakMinutes.value = state.settings.shortBreakMinutes;
    settingsForm.elements.longBreakMinutes.value = state.settings.longBreakMinutes;
    settingsForm.elements.sessionsBeforeLongBreak.value =
      state.settings.sessionsBeforeLongBreak;
  };

  const unsubscribePomodoro = subscribePomodoro(updateTimerUI);
  const unsubscribeProgress = subscribeProgress((progressState) => {
    latestProgressState = progressState;
    updateFocusSelect(progressState);
  });

  startButton.addEventListener("click", () => {
    if (latestPomodoroState?.isRunning) {
      pausePomodoro();
    } else {
      startPomodoro();
    }
  });

  resetButton.addEventListener("click", () => {
    resetPomodoro();
  });

  skipButton.addEventListener("click", () => {
    skipPomodoroPhase();
  });

  modeSwitch.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (!button) {
      return;
    }

    switchPomodoroMode(button.getAttribute("data-mode"));
  });

  focusSubject.addEventListener("change", (event) => {
    if (!latestProgressState.subjects.some((s) => s.id === event.target.value)) {
      return;
    }

    setFocusSubject(event.target.value);
  });

  settingsForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const payload = {
      workMinutes: settingsForm.elements.workMinutes.value,
      shortBreakMinutes: settingsForm.elements.shortBreakMinutes.value,
      longBreakMinutes: settingsForm.elements.longBreakMinutes.value,
      sessionsBeforeLongBreak: settingsForm.elements.sessionsBeforeLongBreak.value,
    };

    updatePomodoroSettings(payload);
  });

  return () => {
    unsubscribePomodoro();
    unsubscribeProgress();
  };
}
