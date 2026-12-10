# Redline Performance Center – Download-Website

Öffentliche Download-Seite für die Windows-App und den Chat Bot.

- **Code der Website:** liegt auf GitHub
- **Hosting:** Vercel (holt den Code automatisch von GitHub)
- **Downloads:** liegen als **GitHub Releases** im selben Repository (kostenlos, bis 2 GB pro Datei, kein Download-Limit)
- **Keine Einstellungen nötig:** Vercel teilt der Seite automatisch mit, aus welchem Repository sie stammt

```
Besucher ──► Vercel (Seiten) ──► GitHub Releases dieses Repositorys (Versionsliste + Dateien)
Admin    ──► /admin ──► öffnet GitHub „New release“ mit allem vorausgefüllt
```

## Inhalt

| Datei | Zweck |
|---|---|
| `index.html` | Hauptseite (Performance Center) |
| `chatbot.html` | Reiter **Chat Bot** (`/chatbot`) |
| `admin.html`, `assets/admin.js` | Hilfsseite zum Veröffentlichen (`/admin`) |
| `latest.html` | Feste Links `/download/latest` und `/download/chatbot/latest` |
| `assets/releases.js` | Liest die Versionen aus den GitHub Releases |
| `assets/app.js` | Zeigt Download-Button und Versionsliste |
| `assets/` | Design, Schriften, Logo |
| `api/config.js` | Liefert den Repository-Namen (automatisch von Vercel) |
| `vercel.json` | Weiterleitungen und Header |
| `dev/` | Lokaler Testserver (wird nicht veröffentlicht) |

## Einrichtung (einmalig)

### 1. Auf GitHub hochladen
1. github.com → **New repository** → Name `redline-website` → **Public** (wichtig, sonst können Fahrer nicht herunterladen) → *Create repository*.
2. *uploading an existing file* → den **Inhalt** dieses Ordners hineinziehen → **Commit changes**.

Ist das Repository schon privat angelegt: **Settings → General → ganz unten „Danger Zone“ → Change visibility → Public**.

### 2. Mit Vercel verbinden
vercel.com → **Add New… → Project** → `redline-website` importieren → **Deploy**.

Fertig. Keine Umgebungsvariablen, kein Speicher, kein Passwort.

## Neue Version veröffentlichen
1. Installer im App-Projekt bauen (`scripts\build-installer.ps1 -ServerUrl …`), die Datei liegt in `frontend\release\`.
2. `https://<deine-seite>/admin` öffnen (Link auch unten auf jeder Seite).
3. Produkt (*Performance Center* oder *Chat Bot*), Versionsnummer und Notizen eingeben → **Auf GitHub veröffentlichen**.
4. GitHub öffnet sich mit Tag, Titel und Notizen ausgefüllt. Die Datei in **„Attach binaries“** ziehen → **Publish release**.
5. Nach spätestens 5 Minuten steht die Version auf der Website.

Geht auch ohne `/admin` direkt auf GitHub (**Releases → Draft a new release**), wenn der Tag stimmt:
- Performance Center: `v1.2.0`
- Chat Bot: `chatbot-v1.2.0`
- Vorabversion: `-beta` anhängen, z. B. `v1.3.0-beta` (wird nicht als „Aktuell“ angeboten)

**Ändern / löschen:** Auf GitHub beim Release auf **Edit** oder **Delete**. Nur wer Schreibrechte am Repository hat, kann veröffentlichen.

## Feste Links
- `https://<deine-seite>/download/latest`: neueste Version des Performance Centers
- `https://<deine-seite>/download/chatbot/latest`: neueste Version des Chat Bots

## Lokal testen (optional, Node.js 18+)
```powershell
$env:GITHUB_REPO = "dein-name/redline-website"
node dev/server.mjs      # http://127.0.0.1:3000
```
