// Opanowane asany, zapisane w przeglądarce jako lista nazw (`name`).
// Zmiana nazwy asany w danych kasuje więc jej oznaczenie.
export const LEARNED_KEY = 'yoga-learned';

export function loadLearned() {
  try {
    const saved = JSON.parse(localStorage.getItem(LEARNED_KEY) || '[]');
    if (Array.isArray(saved)) return new Set(saved);
  } catch (e) {}
  return new Set();
}

export function saveLearned(names) {
  try { localStorage.setItem(LEARNED_KEY, JSON.stringify([...names])); } catch (e) {}
}
