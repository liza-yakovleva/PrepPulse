# Лабораторна робота 6 - Single Page Application

## Тема
Трекер підготовки до вступних іспитів (ЄВІ) з тайм-менеджментом, відстеженням прогресу, словником і календарем дедлайнів.

## Що реалізовано
- Single Page Application на основі hash-router без перезавантаження сторінки.
- Pomodoro-таймер, який продовжує роботу при переході між вкладками SPA.
- Автоматичне зарахування завершених фокус-сесій у прогрес предмета.
- Сторінка статистики з анімованими progress-bar та графіком активності за 7 днів.
- Словник англійської: пошук, додавання слів, відмітка вивчених.
- Календар дедлайнів: візуальна сітка місяця, підрахунок дедлайнів на день, CRUD дедлайнів.
- Toast-повідомлення для ключових подій (завершення сесії, оновлення налаштувань, додавання сутностей).
- Повне розділення стилів, логіки, view-компонентів і сервісів збереження.

## Архітектура (production-style)

### Шари
- `src/core` - ініціалізація застосунку та композиція модулів.
- `src/router` - маршрутизація всередині SPA.
- `src/services` - бізнес-логіка і робота з localStorage.
- `src/views` - ізольовані екрани (Timer, Stats, Dictionary, Calendar).
- `src/components` - повторно використовувані UI-компоненти.
- `src/utils` - спільні утиліти форматування та event bus.
- `src/styles` - окремий шар стилізації (variables/base/layout/components/views/animations).
- `src/state` - базова реалізація store для масштабування стану.

### Дерево проєкту

```
lab6/
  index.html
  README.md
  src/
    main.js
    core/
      App.js
    router/
      router.js
    services/
      storage.js
      pomodoroService.js
      progressService.js
      dictionaryService.js
      deadlineService.js
    views/
      TimerView.js
      StatsView.js
      DictionaryView.js
      CalendarView.js
    components/
      MainNav.js
      Toast.js
      ProgressBar.js
    utils/
      eventBus.js
      formatters.js
    state/
      store.js
    styles/
      index.css
      variables.css
      animations.css
      base.css
      layout.css
      components.css
      views.css
```

## Як запустити

### Варіант 1: VS Code Live Server
1. Відкрити `index.html`.
2. Запустити через Live Server.

### Варіант 2: Локальний HTTP сервер (Python)
```bash
python -m http.server 5500
```
Після цього відкрити `http://localhost:5500`.

## Критерії SPA, які виконані
- Єдина HTML-сторінка (`index.html`).
- Навігація відбувається клієнтським роутером (`#/timer`, `#/stats`, `#/dictionary`, `#/calendar`).
- Перехід між розділами не призводить до перезавантаження сторінки.
- Дані застосунку та сесій зберігаються на клієнті (localStorage).

## UX-акценти
- Плавні анімації появи сторінок і елементів.
- Плавне заповнення progress-bar.
- Контекстні toast-повідомлення.
- Контрастна і читабельна типографіка, адаптивність під мобільні екрани.
