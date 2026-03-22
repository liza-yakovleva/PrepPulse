import { onEvent } from "../utils/eventBus.js";

export function initToast() {
  const root = document.getElementById("toast-root");
  if (!root) {
    return;
  }

  onEvent("toast", (detail) => {
    const toast = document.createElement("article");
    toast.className = "toast";
    toast.textContent = detail?.message || "Подія завершена";

    root.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add("is-visible");
    });

    window.setTimeout(() => {
      toast.classList.remove("is-visible");
      toast.addEventListener(
        "transitionend",
        () => {
          toast.remove();
        },
        { once: true }
      );
    }, detail?.durationMs || 2800);
  });
}
