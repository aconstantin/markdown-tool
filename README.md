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
- Auslieferung als statische Seite über `nginx-unprivileged` (läuft als Non-Root auf Port 8080)

## Lokale Entwicklung

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # Produktions-Build nach dist/
```

## Container

```bash
docker build -t markdown-tool .
docker run --rm -p 8080:8080 markdown-tool
# http://localhost:8080   (Healthcheck: /healthz)
```

## CI/CD (GitHub Actions)

Die Pipeline `.github/workflows/build.yml`:

1. baut die App (`npm ci` + `npm run build`) und lädt `dist/` als Artefakt hoch
2. baut das Container-Image (Multi-Arch: `linux/amd64`, `linux/arm64`)
3. pusht das Image in die **GitHub Container Registry** (`ghcr.io/<owner>/<repo>`)

| Ereignis           | Push? | Tags                                   |
|--------------------|-------|----------------------------------------|
| Push auf `main`    | ja    | `main`, `latest`, `sha-<commit>`       |
| Tag `v1.2.3`       | ja    | `1.2.3`, `1.2`, `sha-<commit>`         |
| Pull Request       | nein  | nur Build-Test                         |

Image beziehen:

```bash
docker pull ghcr.io/aconstantin/markdown-tool:latest
```

## GitHub Pages

Da die App rein statisch ist, kann sie auch ohne Container über GitHub Pages laufen.
Der Workflow `.github/workflows/pages.yml` baut die App bei jedem Push auf `main`
und veröffentlicht sie unter `https://aconstantin.github.io/markdown-tool/`.

Einmalig einrichten: *Repository → Settings → Pages → Build and deployment →
Source: **GitHub Actions***. Danach Workflow manuell starten oder auf `main` pushen.

> Hinweis: Der Local Storage gehört zur Domain `aconstantin.github.io`. Dokumente
> aus der Pages-Version und aus dem Container sind daher getrennt.

> Hinweis: Neue Pakete in GHCR sind standardmäßig privat. Sichtbarkeit unter
> *GitHub → Packages → markdown-tool → Package settings* anpassen.
