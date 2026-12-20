// Persistence layer: everything lives in the browser's localStorage only.

const STORAGE_KEY = 'markdown-tool.documents.v1';
const ACTIVE_KEY = 'markdown-tool.active.v1';

export function loadDocuments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const docs = raw ? JSON.parse(raw) : [];
    return Array.isArray(docs) ? docs : [];
  } catch {
    return [];
  }
}

export function saveDocuments(docs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    return true;
  } catch (err) {
    // Typically QuotaExceededError (localStorage is limited to ~5 MB).
    console.error('Speichern fehlgeschlagen', err);
    return false;
  }
}

export function loadActiveId() {
  return localStorage.getItem(ACTIVE_KEY);
}

export function saveActiveId(id) {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function createDocument(title = 'Unbenannt', content = '') {
  const now = Date.now();
  const id = crypto.randomUUID ? crypto.randomUUID() : `${now}-${Math.random().toString(16).slice(2)}`;
  return { id, title, content, createdAt: now, updatedAt: now };
}
