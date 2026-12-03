# FitLab – Gym-App fürs iPhone

**App:** https://nico95bremm-app.github.io/fitlab/ · **Vorschau (noch nicht freigegeben):** https://nico95bremm-app.github.io/fitlab/vorschau/

## Wie Updates live gehen

- Änderungen werden auf einem eigenen Branch gemacht. GitHub baut sie automatisch als **Vorschau** unter `/fitlab/vorschau/`. Die Vorschau hat einen orangefarbenen Balken und speichert getrennt: Sie startet mit einer Kopie deiner Daten, ändert die echten Daten aber nie.
- Erst wenn du die Änderung freigibst, wird sie in `main` übernommen. Dann baut GitHub die echte App neu (dauert ca. 3 Minuten). Deine Trainingsdaten auf dem Handy bleiben dabei erhalten.
- Der Ablauf steht in `.github/workflows/veroeffentlichen.yml`.

Expo / React Native App mit drei Reitern:

- **Training:** Dashboard mit Wochenzielen, Serie und Sätzen pro Muskel (Zielbereich 10–20). Pläne und Vorlagen (Ganzkörper, Ober-/Unterkörper, Push/Pull/Beine), 45 Übungen plus eigene. Beim Training: automatischer Gewichtsvorschlag (Doppelprogression + RIR, `src/lib/progression.ts`), Pausentimer, Trainingsdauer, Aufwärmsätze, Scheibenrechner, Notizen. Danach Zusammenfassung mit persönlichen Rekorden.
- **Körper:** Gewicht mit 7-Tage-Schnitt und Tempo pro Woche, Körperfett und Umfänge, Ruhepuls, Tagesform (Schlaf, Energie, Muskelkater, Stress, Schritte). Grund- und Gesamtumsatz (`src/lib/calories.ts`).
- **Wissen:** 16 kuratierte Studien-Karten mit Praxis-Tipp und PubMed-Link (`src/data/articles.ts`).

Einstellungen (Zahnrad oben rechts): Name, Pausentimer, Stangengewicht, Datensicherung (Export/Import) zum Übertragen zwischen iPhone und PC.

Alle Daten bleiben lokal auf dem Gerät.

## Auf dem PC starten

1. [Node.js LTS](https://nodejs.org) installieren (einmalig).
2. Doppelklick auf **FitLab-starten.bat**. Beim ersten Mal werden die Pakete installiert, danach öffnet sich FitLab im Browser.

Die Daten im Browser sind getrennt von denen auf dem iPhone.

## Auf dem iPhone testen (ohne Mac)

Doppelklick auf **FitLab-iPhone.bat** oder manuell:


1. [Node.js LTS](https://nodejs.org) installieren.
2. Im Projektordner: `npm install`, dann `npx expo start`.
3. Auf dem iPhone die App **Expo Go** aus dem App Store installieren und den QR-Code aus dem Terminal mit der Kamera scannen. iPhone und PC müssen im selben WLAN sein (sonst `npx expo start --tunnel`).

## Entwicklung

```bash
npm test          # Tests für Progression und Kalorienrechner
npm run typecheck
```
