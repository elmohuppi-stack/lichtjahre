# Lichtjahre – Konzept

Stand: 12.12.2026 · Version 2, nach dem ersten Prototyp

## Kurzfassung

Lichtjahre erzählt in kurzen, geführten Geschichten, **wie weit die Sterne entfernt sind und wie alt ihr Licht ist**. Der Einstieg ist der echte Himmel heute Abend, und zwar nur das, was man dort wirklich sieht.

Lichtjahre ist **keine Planetarium-App**. Stellarium, Sky Map, Star Walk und SkySafari beantworten die Frage „Was ist das da oben?“ schon sehr gut. Lichtjahre beantwortet zwei andere Fragen:

1. **Was sehe ich wirklich?** Heute, hier, bei meinem Himmel.
2. **Wie weit ist das weg, und wie alt ist das Licht?**

## Was wir aus dem ersten Prototyp gelernt haben

- **Ohne Helligkeitsunterschiede ist der Himmel Rauschen.** Im Prototyp waren alle 15.862 Punkte gleich groß. Ein echter Himmel wird von wenigen hellen Sternen geprägt, erst dann erkennt man Figuren.
- **Von der Erde aus ist Tiefe unsichtbar.** Fliegen die Sterne nur entlang der Blickrichtung auseinander, ändert sich am Bild nichts. Man muss den Blickpunkt verlassen und verliert dann die vertraute Figur. Das geht nur als geführte Kamerafahrt an **einer** bekannten Figur.
- **Wenn alle Sterne gleichzeitig auseinanderfliegen, entsteht wieder nur Rauschen.** Der Aha-Moment braucht Fokus: eine Figur hervorheben, den Rest abblenden.
- **Himmels-Apps zeigen alles gleichwertig.** Sky Map zeigt Sterne bis etwa Helligkeit 5, dazu Messier-Objekte und alles unter dem Horizont. Am echten Himmel sieht man davon oft nur einen Bruchteil, siehe das Beispiel unten.

## Entscheidungen

| Thema | Entscheidung |
|---|---|
| Zielgruppe | neugierige Laien ohne Vorwissen |
| Plattform | Web-App für Handy und Desktop, als PWA installierbar, auf dem Handy mit Lagesensor |
| Technik | Vite, TypeScript, three.js, astronomy-engine; Oberfläche in HTML/CSS ohne Framework |
| Ton | kurze Sätze, eine Aussage pro Bildschirm, Zahlen nur mit Vergleich |

## Aufbau der App

1. **Heute Abend** (Startbildschirm): der Himmel an deinem Standort, realistisch. Dazu eine Karte „Heute sichtbar“ mit Planeten, auffälligen Sternbildern und Ereignissen wie den Geminiden, außerdem ein Regler für den Himmel von Großstadt bis dunklem Ort.
2. **Geschichten:** fünf bis sieben geführte Erlebnisse von je ein bis zwei Minuten, Schritt für Schritt mit Text und Kamerafahrt.
3. **Sterninfo:** Tippen auf einen Stern zeigt Name, Entfernung mit Unsicherheit, wann sein Licht losgeflogen ist und einen anschaulichen Vergleich.

## Darstellung: Was man wirklich sieht

| Regel | Umsetzung |
|---|---|
| Helligkeit | Punktgröße und Leuchten aus der scheinbaren Helligkeit, Farbe aus B‑V. Wenige große, viele winzige Punkte. |
| Grenzhelligkeit | hängt vom Himmel ab, siehe Tabelle unten. Was schwächer ist, wird nicht gezeichnet. |
| Horizont | Unter dem Horizont wird nichts gezeichnet. Optional „durch die Erde schauen“, dann stark abgedunkelt und als solches erkennbar. |
| Horizontnähe | Bis etwa 10° Höhe erscheinen Sterne etwa 1 Größenklasse schwächer (Extinktion). |
| Dämmerung und Tag | Die Grenzhelligkeit sinkt mit dem Sonnenstand. Am Tag sind nur Sonne, Mond und eventuell Venus sichtbar. |
| Mond | Ein heller Mond hebt die Himmelshelligkeit an, dann sind weniger Sterne sichtbar. |
| Planeten | als ruhige Scheibe mit Namen, unterscheidbar von Sternen. Kurzer Hinweis: Planeten funkeln kaum und wandern. |
| Deep-Sky | Standardmäßig nur, was mit bloßem Auge erkennbar ist: Plejaden, Orionnebel, Andromeda (dunkler Ort), Milchstraße. Der Rest optional als „mit Fernglas“. |
| Sternbildlinien | dezent, nur für die Figur, um die es gerade geht |

### Wie viele Sterne man sieht

Sterne über dem Horizont am 12.12.2026 um 22:00 MEZ bei 50° N / 10° O, ohne Extinktion, berechnet aus den HYG-Daten:

| Himmel | Grenzhelligkeit | Sterne über dem Horizont |
|---|---|---|
| Großstadtzentrum | 3 | 75 |
| Stadtrand | 4 | 236 |
| Land | 5,5 | ≈ 1.400 |
| Dunkler Ort | 6,5 | ≈ 4.400 |

### Beispiel: Screenshot aus Sky Map (12.12.2026)

Der Screenshot zeigt den Bereich zwischen Leier, Herkules, Schlangenträger und Skorpion, mit Sonne, Merkur und Venus nahe am Horizont.

- **Unter dem Horizont** (grüner Bereich) ist nichts sichtbar. Das betrifft Sonne, Merkur, Venus, Antares, den Skorpion und die Waage.
- **Planeten im Bild:** Sonne, Merkur und Venus, alle unter dem Horizont. Venus ist zurzeit Morgenstern, Merkur steht zu nah an der Sonne.
- **Sterne über dem Horizont**, Helligkeit aus HYG:

| sichtbar … | Sterne |
|---|---|
| auch in der Großstadt (bis ≈ 2) | Vega 0,0 · Altair 0,8 |
| am Stadtrand (bis ≈ 3) | Rasalhague 2,1 · Sabik 2,4 · Unukalhai 2,6 · Yed Prior 2,7 · Cebalrai 2,8 · Kornephoros 2,8 · Okab 3,0 |
| auf dem Land (bis ≈ 4) | Albireo 3,1 · Sarin 3,1 · Sulafat 3,3 · Sheliak 3,5 |
| nur am dunklen Ort | die meisten unbenannten Punkte im Bild (Helligkeit 4–5) |

- **Messier-Objekte** (M5, M9, M10, M13, M14, M56, M57 …) sind fast alle nur mit Fernglas oder Teleskop zu sehen. Ausnahmen am dunklen Ort: M7 und die Sternwolke im Schützen.
- In der Dämmerung, wie im Screenshot, sind nur die hellsten Sterne sichtbar, zuerst Vega und Altair.

### Heute Nacht wirklich sichtbar (12./13.12.2026, ca. 50° N)

Berechnet mit astronomy-engine:

| Objekt | wann und wo |
|---|---|
| Saturn | abends hoch im Süden, um 22 Uhr im Südwesten, Helligkeit 0,6 |
| Mond | zunehmende Sichel, früh am Abend tief im Südwesten, geht gegen 19:15 unter |
| Jupiter | geht gegen 22 Uhr im Osten auf, sehr hell (−2,3) |
| Mars | geht gegen 23 Uhr im Osten auf |
| Venus | Morgenstern, gegen 6 Uhr tief im Südosten, sehr hell (−4,8) |
| Merkur | nicht sichtbar, zu nah an der Sonne |
| Geminiden | Höhepunkt in der Nacht vom 13. auf den 14. Dezember, ohne störenden Mond |

## Geschichten

### 1. Orion zerfällt (Test-Geschichte)

- **Frage:** Sieben helle Sterne, eine Figur. Gehören sie zusammen?
- **Ablauf:** Orion frontal mit Figur, die anderen Sterne verblassen. Dann schwenkt die Kamera in etwa 6 Sekunden zur Seite. Jeder Stern bekommt eine Linie zur Sonne, seine Entfernung und einen Balken für die Unsicherheit.
- **Kernaussage:** Die Figur ist rund **1.700 Lichtjahre tief**, aber nur einige hundert breit. Bellatrix ist uns achtmal näher als Alnilam.

| Stern | HYG | Andere Schätzungen (vor Veröffentlichung mit Quellen belegen) |
|---|---|---|
| Bellatrix | 252 Lj | |
| Beteigeuze | 498 Lj | ≈ 550–720 Lj |
| Saiph | 647 Lj | |
| Mintaka | 692 Lj | bis ≈ 1.200 Lj |
| Alnitak | 736 Lj | |
| Rigel | 863 Lj | |
| Alnilam | 1.977 Lj | ≈ 1.200–2.000 Lj |

### 2. Der Große Wagen ist eine Familie

- **Frage:** Gehören diese sieben Sterne zusammen?
- **Kernaussage:** Fünf ja: Merak, Phekda, Megrez, Alioth und Mizar mit Alkor bilden in etwa 80 Lj Entfernung eine Gruppe, die gemeinsam durchs All zieht. Dubhe (≈ 123 Lj) und Benetnasch (≈ 104 Lj) gehören nicht dazu.
- **Ablauf:** Seitenansicht wie bei Orion, dann ein Zeitregler über ±100.000 Jahre. Die fünf ziehen gemeinsam weiter, die zwei anderen laufen davon, und der Wagen verformt sich.
- **Achtung:** Bei vielen Sternen fehlt in HYG die Radialgeschwindigkeit. Für diese Geschichte müssen die sieben Sterne vollständige Werte haben.

### 3. Nah und fern

- **Kernaussage:** Hell heißt nicht nah. Sirius ist 8,6 Lj entfernt, Deneb rund 1.400 Lj (HYG; andere Schätzungen bis ≈ 2.600) und trotzdem einer der hellsten Sterne.
- **Darstellung:** Die hellsten Sterne des Winterhimmels auf einer Entfernungsachse, dazu ein Größenvergleich.

### 4. Blick von Sirius zurück

- **Kernaussage:** Von Sirius aus ist die Sonne ein Stern der Helligkeit 1,9, also unauffällig. Die vertrauten Sternbilder sind verschoben.
- **Ablauf:** Flug zu Sirius, dann umdrehen. Die Helligkeiten werden aus der absoluten Helligkeit und dem neuen Abstand berechnet.

### 5. Dein Geburtstagsstern

- **Kernaussage:** Das Licht dieses Sterns ist losgeflogen, als du geboren wurdest.
- **Ablauf:** Geburtsjahr eingeben. Die App zeigt einen heute sichtbaren Stern in passender Entfernung, und wo er am Himmel steht. Kein 3D nötig.
- **Achtung:** Weil die Entfernungen unsicher sind, ist das Ergebnis ein Stern „in deinem Alter, ungefähr“. Das muss die App ehrlich sagen.

### 6. Wie viele Sterne siehst du wirklich?

Ist Teil von „Heute Abend“: Mit dem Regler Großstadt → Dunkler Ort wächst die Zahl von 75 auf über 4.000.

### Später

- Andromeda und die Lichtlaufzeit: 2,5 Millionen Jahre
- Die Radio-Blase: Wie weit sind unsere ersten Radiosignale gekommen?
- Präzession: In etwa 12.000 Jahren wird Wega zum Polarstern. Braucht ein Langzeitmodell.
- Sterne mit bekannten Exoplaneten
- Sternbilder anderer Kulturen

## Entfernungen und Unsicherheit

Bei fernen Sternen gehen die Messungen weit auseinander. Die App zeigt deshalb ab etwa 300 Lj eine **Spanne** statt einer genauen Zahl. HYG enthält keine Messfehler. Für die Sterne der Geschichten pflegen wir die Spannen von Hand, mit Quelle. Für alle anderen gilt eine einfache Faustregel, die als solche gekennzeichnet ist.

## Daten

| Quelle | Inhalt | Lizenz |
|---|---|---|
| [HYG-Datenbank v4.1](https://github.com/astronexus/HYG-Database) | ≈ 120.000 Sterne mit Position, Entfernung, Helligkeit, B‑V, Spektraltyp, Bewegung | CC BY-SA 4.0 |
| [Stellarium Skycultures](https://github.com/Stellarium/stellarium/tree/master/skycultures) | Sternbildlinien als HIP-Nummern | offen, Projekt unter GPL-2.0 |
| [astronomy-engine](https://github.com/cosinekitty/astronomy) | Sonne, Mond, Planeten, Auf- und Untergänge | MIT |
| Eigene Liste | Deep-Sky-Objekte mit bloßem Auge, Entfernungsspannen der Geschichten-Sterne | eigene |
| später: CelesTrak | ISS-Bahndaten | Abruf selten, zwischenspeichern |

## Technik

- **Datenaufbereitung:** `npm run data` erzeugt `public/data/stars.json`, mit Sternen bis Helligkeit 7 und allen innerhalb von 10 pc (15.862 Sterne).
- **Himmel:** eigener Punkt-Shader mit Größe aus der Helligkeit, Farbe aus B‑V und additivem Leuchten. Grenzhelligkeit, Horizont und Extinktion werden im Shader berechnet.
- **Kamerafahrten:** als Abfolge fester Einstellungen (frontal → seitlich) mit weichen Übergängen, nicht frei.
- **Maßstab:** Floating Origin und logarithmischer Tiefenpuffer erst, wenn wir vom Sonnensystem bis zu den Sternen zoomen.

## Erste Version

1. **Heute Abend:** realistischer Himmel mit Planeten, Karte „Heute sichtbar“, Himmels-Regler mit Sternzahl
2. **Orion zerfällt** als einzige Geschichte
3. **Sterninfo** für die Sterne des Orion und die hellsten Sterne

**Entscheidungspunkt:** Wenn „Orion zerfällt“ nicht überzeugt, überdenken wir die Geschichten-Idee, bevor weitere entstehen.

## Mockups

[docs/mockups/index.html](mockups/index.html) zeigt die wichtigsten Bildschirme. Die Sternpositionen darin sind echt (HYG, 12.12.2026, 22:00 MEZ, 50° N / 10° O).

## Offene Fragen

1. **Sprache:** nur Deutsch zum Start, Texte aber in einer eigenen Datei?
2. **Lizenz** des Projekts. Die Sterndaten bleiben wegen HYG unter CC BY-SA.
3. **Lagesensor** schon in der ersten Version oder erst danach?
4. **Quellen für die Entfernungsspannen** der Geschichten-Sterne festlegen
