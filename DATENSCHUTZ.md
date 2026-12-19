# Datenschutz – was ist öffentlich, was bleibt privat

GitHub Pages ist öffentlich erreichbar. Die Zugangscodes sind Rätselcodes und **kein** Sicherheitsmechanismus.

## Öffentlich (GitHub-Repository `fallakte17`)
| Datei | Inhalt | Persönliche Daten |
|---|---|---|
| index.html, style.css, app.js | Ermittlungszentrale | nur Vorname „Finn“ |
| assets/data.js | Prüf-Hashes der Codes + mit dem jeweiligen Code verschlüsselte Stufeninhalte | keine Fotos, keine Orte, keine Nachnamen |
| assets/fonts/* | Schriften (SIL Open Font License) | – |
| README.md, DATENSCHUTZ.md | Kurzbeschreibung ohne Lösungen | – |

- Keine Fotos, keine Kalender- oder Mailinhalte, keine Wohnorte und keine Schul- oder Hallennamen auf der Website.
- Die Inhalte der Stufen 2–6 und das Finale sind mit AES-GCM verschlüsselt. Der Schlüssel wird aus dem jeweiligen Code abgeleitet. Ein Blick in den Quelltext verrät deshalb keine Lösungen.
- `<meta name="robots" content="noindex">` verhindert, dass Suchmaschinen die Seite aufnehmen.

## Privat (nur lokal, nicht hochladen)
- `print/*` – enthält Fotos von Finn, Familie und Mitspielern
- `parent-guide/*` – Lösungen und persönliche Fakten
- `docs/fakten_und_quellen.md`, `docs/fotoliste.md`, `docs/testbericht.md`, `docs/materialuebersicht.md` – Lösungen und persönliche Daten
