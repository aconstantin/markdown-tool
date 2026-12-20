import { marked } from 'marked';
import DOMPurify from 'dompurify';
import './style.css';
import {
  loadDocuments,
  saveDocuments,
  loadActiveId,
  saveActiveId,
  createDocument,
} from './storage.js';

marked.setOptions({ gfm: true, breaks: false });

const WELCOME = `# Willkommen 👋

Dies ist ein einfacher **Markdown-Editor**.

- Markdown direkt hier bearbeiten oder einfügen
- \`.md\`-Datei über **Hochladen** öffnen oder per Drag & Drop hineinziehen
- Über **PDF** das Dokument als PDF herunterladen

> Alle Dokumente werden ausschließlich im *Local Storage* deines Browsers gespeichert.

## Beispiel-Tabelle

| Funktion | Status |
|----------|--------|
| Editor   | ✅     |
| Vorschau | ✅     |
| PDF      | ✅     |

\`\`\`js
console.log('Hallo Markdown!');
\`\`\`
`;

// --- DOM ---------------------------------------------------------------
const $ = (sel) => document.querySelector(sel);
const editor = $('#editor');
const preview = $('#preview');
const titleInput = $('#doc-title');
const docList = $('#doc-list');
const fileInput = $('#file-input');
const statusEl = $('#status');
const statsEl = $('#stats');
const workspace = $('#workspace');
const dropOverlay = $('#drop-overlay');

// --- State -------------------------------------------------------------
let docs = loadDocuments();
if (docs.length === 0) {
  docs = [createDocument('Willkommen', WELCOME)];
  saveDocuments(docs);
}
let activeId = loadActiveId();
if (!docs.some((d) => d.id === activeId)) activeId = docs[0].id;

const activeDoc = () => docs.find((d) => d.id === activeId);

// --- Rendering ---------------------------------------------------------
function renderMarkdown(md) {
  return DOMPurify.sanitize(marked.parse(md));
}

function renderPreview() {
  preview.innerHTML = renderMarkdown(editor.value);
  const text = editor.value;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  statsEl.textContent = `${words} Wörter · ${text.length} Zeichen`;
}

function renderList() {
  docList.innerHTML = '';
  [...docs]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .forEach((doc) => {
      const li = document.createElement('li');
      li.className = 'doc-item' + (doc.id === activeId ? ' active' : '');
      li.dataset.id = doc.id;

      const title = document.createElement('span');
      title.className = 'doc-title';
      title.textContent = doc.title || 'Unbenannt';

      const date = document.createElement('span');
      date.className = 'doc-date';
      date.textContent = new Date(doc.updatedAt).toLocaleString('de-DE', {
        dateStyle: 'short',
        timeStyle: 'short',
      });

      li.append(title, date);
      li.addEventListener('click', () => openDocument(doc.id));
      docList.append(li);
    });
}

function openDocument(id) {
  flushSave();
  activeId = id;
  saveActiveId(id);
  const doc = activeDoc();
  editor.value = doc.content;
  titleInput.value = doc.title;
  renderPreview();
  renderList();
  setStatus('Dokument geöffnet');
}

function setStatus(msg) {
  statusEl.textContent = msg;
}

// --- Saving (debounced) ------------------------------------------------
let saveTimer = null;

function scheduleSave() {
  setStatus('Ungespeicherte Änderungen …');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 400);
}

function flushSave() {
  if (saveTimer === null) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  const doc = activeDoc();
  if (!doc) return;
  doc.content = editor.value;
  doc.title = titleInput.value.trim() || 'Unbenannt';
  doc.updatedAt = Date.now();
  if (saveDocuments(docs)) {
    setStatus('Gespeichert im Local Storage');
  } else {
    setStatus('⚠️ Speichern fehlgeschlagen – Local Storage voll?');
  }
  renderList();
}

// --- Actions -----------------------------------------------------------
function newDocument(title = 'Unbenannt', content = '') {
  flushSave();
  const doc = createDocument(title, content);
  docs.push(doc);
  saveDocuments(docs);
  openDocument(doc.id);
  return doc;
}

function deleteDocument() {
  const doc = activeDoc();
  if (!doc) return;
  if (!confirm(`„${doc.title}“ wirklich löschen?`)) return;
  clearTimeout(saveTimer);
  saveTimer = null;
  docs = docs.filter((d) => d.id !== doc.id);
  if (docs.length === 0) docs.push(createDocument());
  saveDocuments(docs);
  activeId = [...docs].sort((a, b) => b.updatedAt - a.updatedAt)[0].id;
  openDocument(activeId);
  setStatus('Dokument gelöscht');
}

async function importFile(file) {
  if (!file) return;
  const text = await file.text();
  const title = file.name.replace(/\.(md|markdown|txt)$/i, '');
  newDocument(title, text);
  setStatus(`„${file.name}“ importiert`);
}

function safeFileName(name) {
  return (name || 'dokument').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'dokument';
}

function downloadMarkdown() {
  flushSave();
  const doc = activeDoc();
  const blob = new Blob([doc.content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFileName(doc.title)}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadPdf() {
  flushSave();
  const doc = activeDoc();
  const btn = $('#btn-download-pdf');
  btn.disabled = true;
  setStatus('PDF wird erzeugt …');
  try {
    // Loaded lazily so the initial page stays small.
    const { default: html2pdf } = await import('html2pdf.js');

    const container = document.createElement('article');
    container.className = 'markdown-body pdf-export';
    container.innerHTML = renderMarkdown(doc.content);

    await html2pdf()
      .set({
        margin: [15, 15, 15, 15],
        filename: `${safeFileName(doc.title)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: {
          mode: ['css', 'legacy'],
          avoid: ['pre', 'blockquote', 'table', 'img', 'h1', 'h2', 'h3', 'h4', 'li'],
        },
      })
      .from(container)
      .save();
    setStatus('PDF heruntergeladen');
  } catch (err) {
    console.error(err);
    setStatus('⚠️ PDF-Erzeugung fehlgeschlagen');
  } finally {
    btn.disabled = false;
  }
}

function setView(view) {
  workspace.classList.remove('view-editor', 'view-split', 'view-preview');
  workspace.classList.add(`view-${view}`);
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.classList.toggle('active', b.dataset.view === view);
  });
  localStorage.setItem('markdown-tool.view.v1', view);
}

// --- Events ------------------------------------------------------------
editor.addEventListener('input', () => {
  renderPreview();
  scheduleSave();
});

// Insert two spaces on Tab instead of leaving the textarea.
editor.addEventListener('keydown', (e) => {
  if (e.key === 'Tab' && !e.shiftKey) {
    e.preventDefault();
    editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end');
    editor.dispatchEvent(new Event('input'));
  }
});

titleInput.addEventListener('input', scheduleSave);
$('#btn-new').addEventListener('click', () => newDocument());
$('#btn-delete').addEventListener('click', deleteDocument);
$('#btn-download-md').addEventListener('click', downloadMarkdown);
$('#btn-download-pdf').addEventListener('click', downloadPdf);
fileInput.addEventListener('change', async () => {
  await importFile(fileInput.files[0]);
  fileInput.value = '';
});
document.querySelectorAll('[data-view]').forEach((b) => {
  b.addEventListener('click', () => setView(b.dataset.view));
});

// Ctrl/Cmd+S saves immediately instead of opening the browser dialog.
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    if (saveTimer === null) saveTimer = 0;
    flushSave();
  }
});

// Drag & drop import anywhere in the window.
let dragDepth = 0;
window.addEventListener('dragenter', (e) => {
  if (!e.dataTransfer?.types.includes('Files')) return;
  dragDepth++;
  dropOverlay.hidden = false;
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dropOverlay.hidden = true;
});
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragDepth = 0;
  dropOverlay.hidden = true;
  const file = e.dataTransfer?.files?.[0];
  if (file) importFile(file);
});

window.addEventListener('beforeunload', flushSave);

// --- Init --------------------------------------------------------------
setView(localStorage.getItem('markdown-tool.view.v1') || 'split');
openDocument(activeId);
setStatus('Bereit');
