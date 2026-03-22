export function renderProgressBar({ label, completed, target }) {
  const percentage = Math.round((completed / target) * 100);

  return `
    <article class="progress-card">
      <div class="progress-head">
        <h3>${label}</h3>
        <p>${completed} / ${target}</p>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${percentage}" aria-valuemin="0" aria-valuemax="100">
        <span class="progress-fill" style="width: ${percentage}%"></span>
      </div>
    </article>
  `;
}
