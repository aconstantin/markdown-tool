# Markdown Tool

Einfache Web-Anwendung zum Bearbeiten von Markdown-Dateien mit PDF-Export.

## Funktionen

- **Markdown hochladen** (`.md`, `.markdown`, `.txt`) über den Button *Hochladen* oder per Drag & Drop
- **Markdown einfügen** direkt in den Editor
- **Bearbeiten** mit Live-Vorschau (Ansichten: Editor / Geteilt / Vorschau)
- **PDF herunterladen** (A4, im Browser erzeugt) – zusätzlich Download als `.md`
- **Mehrere Dokumente** in der Seitenleiste
- **Speicherung ausschließlich im Local Storage** des Browsers – es gibt kein Backend, keine Daten verlassen den Browser
- Automatisches Speichern (zusätzlich `Strg/Cmd + S`)

## Technik

- Vanilla JavaScript + [Vite](https://vite.dev)
- [marked](https://marked.js.org) (Markdown → HTML), [DOMPurify](https://github.com/cure53/DOMPurify) (Sanitizing)
- [html2pdf.js](https://github.com/eKoopmans/html2pdf.js) für den PDF-Export (wird erst beim Export nachgeladen)
- Auslieferung als statische Seite über GitHub Pages

## Lokale Entwicklung

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # Produktions-Build nach dist/
```

## Deployment: GitHub Pages

Der Workflow `.github/workflows/pages.yml` baut die App bei jedem Push auf `main`
(oder manuell über *Actions → Run workflow*) und veröffentlicht sie unter
`https://aconstantin.github.io/markdown-tool/`.

Einmalig einrichten: *Repository → Settings → Pages → Build and deployment →
Source: **GitHub Actions***.

> Hinweis: Der Local Storage gehört zur Domain `aconstantin.github.io`. Dokumente
> aus der Pages-Version und aus `npm run dev` (localhost) sind daher getrennt.
