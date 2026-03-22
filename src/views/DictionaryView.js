import {
  subscribeDictionary,
  toggleWordKnown,
  addWord,
  removeWord,
  getDictionaryState,
} from "../services/dictionaryService.js";

function renderWordList(words, term) {
  const needle = term.trim().toLowerCase();
  const filtered = needle
    ? words.filter((word) =>
        `${word.term} ${word.translation} ${word.example}`
          .toLowerCase()
          .includes(needle)
      )
    : words;

  if (!filtered.length) {
    return `<p class="empty-state">Нічого не знайдено. Спробуйте інший запит.</p>`;
  }

  return filtered
    .map(
      (word) => `
        <article class="word-card ${word.known ? "is-known" : ""}">
          <div>
            <h3>${word.term}</h3>
            <p>${word.translation}</p>
            <small>${word.example || ""}</small>
          </div>
          <div class="word-actions">
            <button class="secondary-btn" data-word-id="${word.id}">
              ${word.known ? "Повторити" : "Знаю"}
            </button>
            <button class="secondary-btn danger-btn" data-remove-word-id="${word.id}">
              Видалити
            </button>
          </div>
        </article>
      `
    )
    .join("");
}

export function renderDictionaryView(container) {
  container.innerHTML = `
    <section class="panel dictionary-layout">
      <article class="surface-block">
        <h2>Словник англійської</h2>
        <input id="dictionary-search" class="text-field" placeholder="Пошук слова або перекладу" />
        <div id="word-list" class="word-list"></div>
      </article>

      <article class="surface-block">
        <h2>Додати нове слово</h2>
        <form id="word-form" class="settings-grid">
          <label>Слово
            <input class="text-field" name="term" required />
          </label>
          <label>Переклад
            <input class="text-field" name="translation" required />
          </label>
          <label>Приклад
            <input class="text-field" name="example" />
          </label>
          <button class="primary-btn" type="submit">Додати</button>
        </form>
      </article>
    </section>
  `;

  const searchInput = container.querySelector("#dictionary-search");
  const wordList = container.querySelector("#word-list");
  const wordForm = container.querySelector("#word-form");

  let searchTerm = "";
  let dictionaryState = getDictionaryState();

  const rerenderList = () => {
    wordList.innerHTML = renderWordList(dictionaryState.words, searchTerm);
  };

  const unsubscribe = subscribeDictionary((state) => {
    dictionaryState = state;
    rerenderList();
  });

  searchInput.addEventListener("input", (event) => {
    searchTerm = event.target.value;
    rerenderList();
  });

  wordList.addEventListener("click", (event) => {
    const removeButton = event.target.closest("[data-remove-word-id]");
    if (removeButton) {
      removeWord(removeButton.getAttribute("data-remove-word-id"));
      return;
    }

    const button = event.target.closest("[data-word-id]");
    if (!button) {
      return;
    }

    toggleWordKnown(button.getAttribute("data-word-id"));
  });

  wordForm.addEventListener("submit", (event) => {
    event.preventDefault();

    addWord({
      term: wordForm.elements.term.value,
      translation: wordForm.elements.translation.value,
      example: wordForm.elements.example.value,
    });

    wordForm.reset();
  });

  return () => {
    unsubscribe();
  };
}
