# Lichtjahre

Wie weit sind die Sterne entfernt, und wie alt ist ihr Licht? Lichtjahre zeigt den echten Himmel von heute Abend an deinem Standort, nur mit dem, was man dort wirklich sieht, und erzählt in kurzen Geschichten, was die Entfernungen bedeuten. Aktuell: der Himmel, die Geschichte „Orion zerfällt“ und eine Sterninfo zu jedem Stern.

Das Konzept steht in [docs/konzept.md](docs/konzept.md).

## Starten

```bash
npm install
npm run dev       # Entwicklungsserver auf http://localhost:5173
npm run build     # Typen prüfen und nach dist/ bauen
```

## Daten

`public/data/stars.json` wird von `npm run data` aus der HYG-Datenbank und den Stellarium-Sternbildlinien gebaut (Rohdaten in `data-raw/`, nicht im Git). Die Datei liegt im Git, damit der Build ohne die Rohdaten läuft.

- Sterne: [HYG-Datenbank v4.1](https://github.com/astronexus/HYG-Database) (CC BY-SA 4.0)
- Sternbildlinien: [Stellarium Skycultures](https://github.com/Stellarium/stellarium-skycultures) (GPL-2.0)
- Positionen von Sonne, Mond und Planeten: [astronomy-engine](https://github.com/cosinekitty/astronomy)

Die Namensnennung steht auch in der Anwendung.

## In Science & Fun

Ausgeliefert wird Lichtjahre auf Science & Fun unter
[science.elmarhepp.de/apps/lichtjahre/](https://science.elmarhepp.de/apps/lichtjahre/).
Dort liegt nur der fertige Build, mit relativen Pfaden (`base: './'`) und ohne Zugriff auf fremde Server.
Aktualisieren:

```bash
npm run to-science   # baut und ersetzt ../science-and-fun/apps/lichtjahre/ komplett
cd ../science-and-fun
git add apps/lichtjahre && git commit -m "Lichtjahre: … (lichtjahre <commit>)"
git push && ./deploy.sh main elmarhepp
```

Das Repo `science-and-fun` muss dazu neben diesem liegen. Im Commit dort den Commit von hier nennen.
Die Links „← Science & Fun“ und „Datenschutz“ zeigen relativ auf `../../index.html` und `../../datenschutz.html`; deshalb muss die App zwei Ebenen tief liegen.
