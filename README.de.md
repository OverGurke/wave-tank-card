# Wave Tank Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://hacs.xyz/docs/faq/custom_repositories)
[![Downloads](https://img.shields.io/github/downloads/OverGurke/wave-tank-card/total?style=for-the-badge&label=Downloads&color=44cc11)](https://github.com/OverGurke/wave-tank-card/releases)
[![Release](https://img.shields.io/github/v/release/OverGurke/wave-tank-card?style=for-the-badge&label=Release&color=orange)](https://github.com/OverGurke/wave-tank-card/releases/latest)
[![Validate](https://img.shields.io/github/actions/workflow/status/OverGurke/wave-tank-card/validate.yml?style=for-the-badge&label=Validate)](https://github.com/OverGurke/wave-tank-card/actions/workflows/validate.yml)

**🇬🇧 [English README](README.md)**

Eine animierte Füllstandskarte für Home Assistant. Ein Behälter (Tank, Zylinder, rund oder Flasche) füllt sich passend zu einem Sensorwert, und die Oberfläche bewegt sich in sanften Wellen.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark-de.png">
  <img src="docs/preview-light-de.png" alt="Wave Tank Card: Tank, liegender Zylinder nach Volumen, runde Form und Flasche">
</picture>

Zusatzwerte als Chips, Werte neben dem Behälter und frei positionierte Werte:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/extras-dark-de.png">
  <img src="docs/extras-light-de.png" alt="Wave Tank Card mit Zusatzwerten (Temperatur, Leitwert, pH), Werten neben dem Behälter und frei positionierten Werten">
</picture>

Design-Stile `calm`, `neon` und `glass` (für dunkle Dashboards, Farben aus der Flüssigkeitsfarbe abgeleitet):

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/designs-dark-de.png">
  <img src="docs/designs-light-de.png" alt="Wave Tank Card ohne Design und mit den Designs calm, neon und glass">
</picture>

Markierungen, Skala, Alarm und Trend:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/features-dark-de.png">
  <img src="docs/features-light-de.png" alt="Wave Tank Card mit Markierungslinien, Skala, Alarm (pulsierender roter Rand) und Trendanzeige">
</picture>

Realistische Wellen und aufsteigende Blasen:

<img src="docs/waves-de.gif" alt="Animierte Wellen und aufsteigende Blasen" width="600">

## Funktionen

- Flüssige Wellenanimation (SVG + CSS, keine externen Bibliotheken)
- Zwei Wellen-Stile: `classic` und `realistic` (Tiefenverlauf, Glanz auf der Oberfläche, unregelmäßige natürliche Bewegung), dazu ein sparsamer Stil `realistic-performance`
- Optional aufsteigende Luftblasen in jeder Form, vom Behälterboden bis zur Oberfläche
- Füllstand folgt jeder numerischen Entität (oder einem ihrer Attribute), `min` / `max` einstellbar
- Sechs Behälterformen: `tank`, `cylinder`, `round`, `bottle`, `horizontal` (liegender Zylinder), `horizontal_dished` (liegender Tank mit Klöpperboden, z. B. Erdtanks)
- Feste Farbe oder Farbschwellen (z. B. rot, wenn der Öltank fast leer ist)
- Anzeige von Wert, Prozent oder beidem, im, unter oder neben dem Behälter oder frei auf der Karte (`value_position: custom`)
- Freie Behältergröße (px oder %) und Position (links / Mitte / rechts, oben / Mitte / unten oder frei X/Y); standardmäßig automatisch
- Beliebig viele Zusatzwerte anderer Sensoren als kleine Chips (z. B. Wassertemperatur, Leitwert, pH, Druck); einer davon kann die Flüssigkeitsfarbe steuern
- Optionale Dashboard-Designs `calm`, `neon` und `glass`: getönte Kachel, Leuchten, Lichteffekte, alles aus der Flüssigkeitsfarbe abgeleitet
- Markierungslinien bei festen Werten oder einem zweiten Sensor, Messbecher-Skala, Alarm (pulsierender Rand) und Änderungs-Trend aus dem Verlauf
- Visueller Editor im Dashboard (deutsche und englische Beschriftung); jede Funktion hat einen kleinen Schalter, ihre Einstellungen bleiben bis dahin verborgen
- Helles und dunkles Theme, beachtet `prefers-reduced-motion`
- Funktioniert in Masonry- und Abschnitts-Dashboards

## Installation

### HACS (empfohlen)

Mit einem Klick (öffnet das Repository über My Home Assistant direkt in deinem Home Assistant):

[![Open your Home Assistant instance and open this repository inside HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=OverGurke&repository=wave-tank-card&category=plugin)

Oder manuell:

1. HACS öffnen → ⋮ (oben rechts) → **Benutzerdefinierte Repositories**.
2. `https://github.com/OverGurke/wave-tank-card` eintragen, Kategorie **Dashboard** (in älteren Versionen *Lovelace* / *Plugin*).
3. Nach **Wave Tank Card** suchen, installieren und den Browser neu laden.

### Manuell

1. `dist/wave-tank-card.js` nach `/config/www/wave-tank-card.js` kopieren.
2. **Einstellungen → Dashboards → ⋮ → Ressourcen → Ressource hinzufügen**:
   - URL: `/local/wave-tank-card.js`
   - Typ: **JavaScript-Modul**
3. Browser neu laden.

## Verwendung

Im Dashboard-Editor eine Karte hinzufügen und **Wave Tank Card** wählen, oder per YAML:

```yaml
type: custom:wave-tank-card
entity: sensor.wassertank_fuellstand
```

## Optionen

| Option | Typ | Standard | Beschreibung |
| --- | --- | --- | --- |
| `entity` | Text | **Pflicht** | Numerische Entität, z. B. `sensor.*`, `input_number.*`, `number.*` |
| `attribute` | Text | – | Wert aus diesem Attribut statt aus dem Zustand lesen |
| `name` | Text | Anzeigename | Titel über dem Behälter |
| `min` | Zahl | `0` | Wert, der als leer angezeigt wird |
| `max` | Zahl | `100` | Wert, der als voll angezeigt wird |
| `unit` | Text | Einheit der Entität | Einheit überschreiben |
| `decimals` | Zahl | automatisch | Nachkommastellen |
| `shape` | Text | `tank` | `tank`, `cylinder`, `round`, `bottle`, `horizontal` (liegender Zylinder), `horizontal_dished` (liegender Tank mit Klöpperboden, siehe unten) |
| `color` | Text | `#2196f3` | Flüssigkeitsfarbe, jede CSS-Farbe inkl. `var(--primary-color)` |
| `thresholds` | Liste | – | Farbschwellen, siehe unten |
| `wave_style` | Text | `classic` | `classic` (einfache Wellen), `realistic` (Tiefenverlauf, Oberflächenglanz, weiche unregelmäßige Wellen und Blasen, Bild für Bild gezeichnet), `realistic-performance` (gleiche Optik, aber reine CSS-Animation, schont ältere Tablets / Wandpanels) |
| `design` | Text | – | Dashboard-Look: `calm`, `neon` oder `glass`; leer = klassischer Look, siehe [Designs](#designs) |
| `glow` | Zahl | `0.8` | `0`–`1`, Stärke des Leuchtens (nur `neon`) |
| `shine` | Wahr/Falsch | `true` | Lichteffekte: Strahlen, Reflexe, Glanzkante (nur mit Design) |
| `tile` | Wahr/Falsch | `true` | Kartenhintergrund und Rand aus der Flüssigkeitsfarbe tönen; `false` = transparente Karte (nur mit Design) |
| `wave_speed` | Zahl | `1` | `0` = ruhig, `1` = normal, `2` = doppelt so schnell |
| `wave_height` | Zahl | `6` | Wellenhöhe, `0`–`20` |
| `height` | Zahl | `200` | Höhe des Behälterbereichs in px |
| `bubbles` | Ja/Nein | `true` | Aufsteigende Luftblasen (alle Formen; `false` schaltet sie ab) |
| `by_volume` | Ja/Nein | `false` | Für `round`, `horizontal` und `horizontal_dished`: Füllhöhe folgt dem Volumen statt linear (ein liegender Tank mit 25 % Volumen steht niedriger als ein Viertel der Höhe) |
| `tank_diameter` / `tank_length` | Zahl | – | Nur für `horizontal_dished`: Durchmesser und Gesamtlänge (inkl. Böden) in derselben Einheit, z. B. mm. Es zählt nur das Verhältnis; ohne Angabe wird L/D = 2,5 angenommen |
| `show_name` | Ja/Nein | `true` | Titel anzeigen |
| `show_value` | Ja/Nein | `true` | Wert anzeigen |
| `display` | Text | `value` | `value` (Wert), `percent` (Prozent), `both` (beides) |
| `value_position` | Text | `inside` | `inside` (im Behälter), `below` (darunter), `beside` (daneben) oder `custom` (frei, siehe unten) |
| `value_x` / `value_y` | Zahl | `50` / `50` | Bei `custom`: Position in % der Karte (0 = links/oben, 100 = rechts/unten) |
| `value_size` | Zahl | automatisch | Bei `custom`: Schriftgröße des Werts in px |
| `extras` | Liste | – | Zusatzwerte, siehe unten |
| `extras_position` | Text | `below` | `below` (unter dem Behälter), `inside` (im Behälter, unter dem Wert), `beside` (daneben) oder `custom` (frei) |
| `extras_x` / `extras_y` | Zahl | `50` / `100` | Bei `custom`: Position der Chips in % der Karte |
| `markers` | Liste | – | Linien bei Werten, siehe [Markierungen](#markierungen) |
| `alert` | Objekt | – | Pulsierender Rand unter / über einer Grenze, siehe [Alarm](#alarm) |
| `scale` | `true` oder Objekt | – | Teilstriche und Zahlen, siehe [Skala](#skala) |
| `trend` | Text oder Objekt | – | Änderung über einen Zeitraum, siehe [Trend](#trend) |
| `snow` | `true` oder Objekt | – | Rieselnde Schneeflocken, siehe [Schnee](#schnee) |
| `tap_action` | Text | Mehr-Infos | `none` schaltet den Mehr-Infos-Dialog beim Antippen ab |

### Farbschwellen

Jeder Eintrag setzt die Farbe **ab diesem Wert aufwärts**. Der höchste passende Eintrag gewinnt; unterhalb des niedrigsten Eintrags gilt `color`.

```yaml
type: custom:wave-tank-card
entity: sensor.heizoel_prozent
shape: cylinder
color: "#8d6e63"
thresholds:
  - value: 0
    color: "#e53935"   # rot unter 20 %
  - value: 20
    color: "#fb8c00"   # orange ab 20 %
  - value: 40
    color: "#8d6e63"   # braun ab 40 %
```

### Zusatzwerte (`extras`)

Beliebige weitere Sensoren auf der Karte zeigen, so viele du willst. Was sie messen, ist der Karte egal: Temperatur, Leitwert, pH, Druck, Salzgehalt, sogar ein Text-Zustand.

```yaml
type: custom:wave-tank-card
entity: sensor.aquarium_fuellstand
extras:
  - entity: sensor.aquarium_temperatur
    icon: mdi:thermometer
    decimals: 1
  - entity: sensor.aquarium_leitwert
    name: Leitwert
    icon: mdi:flash
  - sensor.aquarium_ph            # Kurzform: nur die Entität
```

| Option je Eintrag | Standard | Beschreibung |
| --- | --- | --- |
| `entity` | **Pflicht** | Beliebige Entität |
| `name` | – | Beschriftung im Chip. Ohne `name` und ohne `icon` wird der Anzeigename gezeigt |
| `icon` | Symbol der Entität | Jedes `mdi:`-Symbol, `none` blendet es aus |
| `attribute` | – | Dieses Attribut statt des Zustands lesen |
| `unit` | Einheit der Entität | Einheit überschreiben |
| `decimals` | automatisch | Nachkommastellen |
| `thresholds` | – | Gleiches Format wie oben; färbt das Symbol im Chip |
| `color_by` | `false` | `true`: Die Flüssigkeitsfarbe richtet sich nach diesem Wert und seinen `thresholds` (statt nach dem Füllstand) |

Beispiel: Das Wasser wird von blau zu rot, wenn es warm wird.

```yaml
extras:
  - entity: sensor.wassertemperatur
    icon: mdi:thermometer
    color_by: true
    thresholds:
      - value: 0
        color: "#2196f3"
      - value: 26
        color: "#e53935"
```

Antippen eines Chips öffnet den Mehr-Infos-Dialog dieses Sensors. Im visuellen Editor: **Zusatzwerte → + Wert hinzufügen**.

Weitere Beispiele liegen in [`examples/`](examples/).

### Frei positionieren (`custom`)

Mit `value_position: custom` lässt sich der Wert beliebig auf der Karte platzieren. `value_x` und `value_y` sind Prozent der Karte (0 = linker / oberer Rand, 50 = Mitte, 100 = rechter / unterer Rand). Der Wert bleibt immer innerhalb der Karte, bei 100 liegt er bündig am rechten bzw. unteren Rand. Im linken Drittel ist der Text linksbündig, im rechten rechtsbündig, dazwischen zentriert. Weil die Position relativ ist, wandert sie mit, wenn die Karte höher oder breiter wird (auch im Sections-Dashboard). `extras_position: custom` mit `extras_x` / `extras_y` macht dasselbe für die Chips.

```yaml
type: custom:wave-tank-card
entity: sensor.wassertank
shape: round
value_position: custom
value_x: 100     # rechter Rand
value_y: 15      # weit oben
value_size: 28   # px, optional
extras_position: custom
extras_x: 0
extras_y: 100    # unten links
extras:
  - entity: sensor.wassertemperatur
    icon: mdi:thermometer
```

Im visuellen Editor: **Position des Werts → Frei positionieren**, darunter erscheinen Schieberegler für die Position und ein Feld für die Schriftgröße.

### Größe und Position des Behälters

Standardmäßig (automatisch) füllt der Behälter den freien Platz, behält seine Proportionen und sitzt in der Mitte, genau wie in früheren Versionen. Mit diesen Optionen lässt sich das ändern:

| Option | Typ | Standard | Beschreibung |
| --- | --- | --- | --- |
| `tank_width` / `tank_height` | Zahl oder Text | automatisch | Größe des Behälters: px (`120`) oder % der Behälterfläche (`"60%"`). Ist nur eins gesetzt, folgt das andere den Proportionen der Form |
| `tank_align` | Text | `auto` | `auto`, `left` (links), `center` (Mitte), `right` (rechts) oder `custom` (frei mit `tank_x` / `tank_y`) |
| `tank_valign` | Text | `middle` | `top` (oben), `middle` (Mitte), `bottom` (unten) |
| `tank_x` / `tank_y` | Zahl | `50` / `50` | Bei `tank_align: custom`: Position in % des freien Platzes (0 = links/oben, 100 = rechts/unten) |
| `tank_stretch` | Ja/Nein | `false` | Behälter genau auf `tank_width` × `tank_height` strecken, statt die Proportionen zu behalten |

```yaml
type: custom:wave-tank-card
entity: sensor.water_tank
height: 220              # Höhe der Behälterfläche in px
tank_width: "45%"        # oder px, z. B. 120
tank_align: left         # auto | left | center | right | custom
tank_valign: bottom      # top | middle | bottom
value_position: beside   # Wert neben dem Behälter
extras_position: beside
extras:
  - entity: sensor.water_temperature
```

- Größen in px (`120`) oder Prozent der Behälterfläche (`"60%"`). Mit nur Breite oder nur Höhe folgt das andere den Proportionen. Mit beiden passt sich der Behälter in dieses Feld ein (oder füllt es mit `tank_stretch: true` genau aus).
- Der Behälter bleibt immer in der Karte: zu große Werte werden verkleinert, die Position bezieht sich auf den restlichen Platz (0 % = linker / oberer Rand, 100 % = rechter / unterer Rand).
- `beside` setzt Wert und/oder Chips mit 12 px Abstand in den größeren freien Bereich neben den Behälter, senkrecht mittig zu ihm. Mit `beside` und `tank_align: auto` rückt der Behälter nach links und lässt rechts Platz.
- Werte `inside` wandern mit dem Behälter, Werte `below` folgen ihm waagerecht.
- Die Kartenbreite kommt vom Dashboard (Spalten im Sections-Dashboard), die Höhe der Behälterfläche von `height`.

Im visuellen Editor stehen die Felder direkt unter **Behälterform**. Die Vorschau im Editor zeigt das Ergebnis sofort.

### Liegender Tank mit Klöpperboden (`horizontal_dished`)

Viele Erd- und Gartentanks (Heizöl, Regenwasser, Flüssiggas) sind liegende Zylinder mit gewölbten Klöpperböden. Mit `by_volume: true` rechnet die Karte das Volumen (dein Sensorwert zwischen `min` und `max`) in die passende Füllhöhe dieser Form um.

```yaml
type: custom:wave-tank-card
entity: sensor.heizoel_liter
name: Erdtank
shape: horizontal_dished
min: 0
max: 17970              # Tankvolumen in L
unit: L
by_volume: true
tank_diameter: 2500     # mm, jede Einheit geht, es zählt nur das Verhältnis
tank_length: 4000       # Gesamtlänge inkl. beider Böden, gleiche Einheit
```

Im visuellen Editor erscheinen die Felder für Durchmesser und Länge nur, wenn diese Form gewählt ist.

Auch Flüssiggastanks im Garten (z. B. 2,7 t / ca. 6.400 l, typisch etwa Ø 1250 × 5400 mm, bitte Datenblatt prüfen) passen zu dieser Form, siehe [`examples/gas-tank.yaml`](examples/gas-tank.yaml). Sie werden nur bis ca. 85 % befüllt: mit `max: 100` siehst du den echten Anteil am Tank, mit `max: 85` wirkt eine volle Befüllung voll. Bei Ø 1250 × 5400 mm stehen 85 % Volumen bei 79 % der Höhe.

So wird gerechnet:

- Böden nach DIN 28011 (Klöpperboden): Wölbradius = D, Krempenradius = 0,1 D, Bodenhöhe ≈ 0,194 D. Die Wandstärke wird vernachlässigt (innen = außen).
- `tank_length` ist die Gesamtlänge inkl. beider Böden; der gerade Zylinderteil ist `L − 2 × 0,194 D`.
- Volumen bei einer Füllhöhe = gerader Teil (Kreisabschnitt × Länge) + 2 × Bodenanteil. Der Bodenanteil wird numerisch entlang der Achse integriert (Kreisabschnitt jeder Bodenscheibe), die Kurve dann per Bisektion umgekehrt.
- Kontrollen: voller Tank = 100 %, halbe Höhe = 50 % (Symmetrie), leer = 0 %. Ein Boden fasst 0,0990 D³ (Literatur ≈ 0,1 D³). Beispiel 2500 × 4000 mm: Bodenhöhe 484 mm, gerader Teil 3031 mm, gesamt 17,97 m³; bei 10 % Höhe sind 4,8 % des Volumens drin (reiner Zylinder: 5,2 %), bei 25 % Höhe 18,9 %, 20 % Volumen stehen bei 26 % der Höhe.
- Echte Tanks weichen je nach Hersteller etwas ab (andere Bodenformen wie Korbbogen- oder Halbkugelböden, Wandstärke, Sensorposition). Die Anzeige ist deshalb eine gute Näherung, keine geeichte Peiltabelle. Die Zeichnung ist schematisch und ändert sich nicht mit L/D.

### Designs

`design` gibt der Karte einen Dashboard-Look. Alles wird aus der Flüssigkeitsfarbe abgeleitet, du wählst also nur `color` (Schwellen und `color_by` funktionieren wie bisher): Kartenhintergrund und Rand werden getönt, die Zahl wird groß mit kleiner Einheit gezeigt, dazu kommen Lichteffekte.

| `design` | Aussehen |
| --- | --- |
| `calm` | Dezent: getönte Karte, Tiefenverlauf in der Flüssigkeit. Gut, wenn viele Tanks nebeneinander stehen. |
| `neon` | Leuchtende Flüssigkeit mit leicht atmendem Glow, Lichtstrahlen und leuchtenden Blasen. |
| `glass` | Glas 3D: Innenschatten, Glanzkante, zylindrische Schattierung, Schatten unter dem Tank. Am schönsten auf einem Hintergrund, der durchscheint. |

```yaml
type: custom:wave-tank-card
entity: sensor.heizoel_fuellstand
color: "#f5a300"
design: neon
glow: 0.8        # 0 bis 1 (neon)
shine: true      # Strahlen, Reflexe, Glanzkante
tile: true       # false = transparente Karte, z. B. in einer eigenen Kachel
```

- Funktioniert mit allen Formen, Wellen-Stilen, Zusatzwerten und den freien Layout-Optionen. Ohne `design` sieht die Karte exakt aus wie bisher.
- Für dunkle Themes gedacht. In hellen Themes werden die Effekte automatisch dezenter (dort passt `calm` gut).
- Beachtet `prefers-reduced-motion`. Auf schwachen Wandtablets `glow: 0` (schaltet die Leucht-Animation ab) oder `shine: false` setzen.

### Markierungen

Linien im Behälter bei festen Werten oder bei einem zweiten Sensor, z. B. Mindestfüllstand oder Sollwert:

```yaml
markers:
  - value: 4500            # fester Wert (Sensor-Einheit)
    label: Max
    color: "#e53935"
    style: dashed          # dashed (Standard) | solid | dotted
  - percent: 20            # Prozent des Bereichs min..max
    label: Min
  - entity: sensor.sollwert   # folgt einem anderen Sensor
    attribute: level       # optional
    label: Soll
```

| Option je Eintrag | Beschreibung |
| --- | --- |
| `value` / `percent` / `entity` | Position: Sensorwert, Prozent des Bereichs oder Wert einer anderen Entität (eines davon) |
| `attribute` | Mit `entity`: dieses Attribut lesen |
| `label` | Kleiner Text neben der Linie |
| `color` | Beliebige CSS-Farbe (Standard: Textfarbe) |
| `style` | `dashed` (gestrichelt), `solid` (durchgezogen), `dotted` (gepunktet) |

Funktioniert in allen Formen. Mit `by_volume` folgt die Linie der Volumenkurve, genau wie der Füllstand. Linien außerhalb von `min`..`max` werden ausgeblendet.

### Alarm

```yaml
alert:
  below: 20        # Alarm unter diesem Wert (Sensor-Einheit)
  above: 90        # und/oder über diesem Wert
  percent: false   # true: Grenzen sind Prozent von min..max
  color: "#ff9800" # Standard: var(--error-color)
  icon: true       # Warnsymbol oben rechts
  line: true       # gestrichelte Grenzlinie + Beschriftung im Behälter
```

Die Grenzen werden als gestrichelte Linien mit kleiner Beschriftung (`⚠ 20`) im Behälter gezeichnet, so siehst du, bei welchem Füllstand der Alarm auslöst. Liegt der Wert außerhalb der Grenzen, bekommt die Karte einen pulsierenden Rand und ein Warnsymbol. Funktioniert mit allen Designs; mit `prefers-reduced-motion` bleibt der Rand ohne Pulsieren an. Im visuellen Editor zeigt eine Statuszeile die Grenzen, den aktuellen Wert und ob der Alarm gerade aktiv ist. Den Alarm schaltest du ab, indem du beide Grenzen leerst.

### Werte aus Entitäten

`min`, `max`, `alert.below` und `alert.above` nehmen wahlweise eine feste Zahl oder eine Entität (optional mit `attribute`). Praktisch für Werte aus Automationen, `input_number`-Helfern oder Regelkreisen. Markierungen (`entity`, `attribute`) funktionierten schon so, z. B. für eine Soll-Linie.

```yaml
min: 0
max:
  entity: input_number.tank_kapazitaet
alert:
  below:
    entity: sensor.alarmgrenze
    attribute: value      # optional
  above: 95               # Zahlen und Entitäten lassen sich mischen
```

Die Karte folgt der Entität live; ist sie nicht verfügbar, bleibt der letzte bekannte Wert. Im visuellen Editor hat jedes dieser Felder einen Schalter „Zahl / Entität“. Einfache Zahlen funktionieren wie bisher.

### Skala

```yaml
scale: true        # 0, 25, 50, 75, 100 % des Bereichs
# oder
scale:
  unit: value      # value = Messwerte (Sensor-Einheit) | percent = Prozent des Bereichs
  step: 1000       # Strich alle 1000 (in der gewählten Einheit)
  values: [0, 2500, 5000]   # alternativ feste Striche (in der gewählten Einheit)
  side: left       # left | right (Standard)
  numbers: true    # false = nur Striche
```

Teilstriche und Zahlen sitzen am Innenrand des Behälters, wie bei einem Messbecher. Mit `by_volume` folgen die Striche der Volumenkurve. `unit: value` zeigt Messwerte in der Einheit des Sensors (ohne `step` / `values`: fünf gleichmäßige Striche von `min` bis `max`), `unit: percent` zeigt Prozent. Ohne `unit` bedeuten `step` / `values` automatisch `value`, sonst `percent`.

### Trend

```yaml
trend: 24h         # 30m | 1h | 6h | 24h | 7d ...
# oder
trend:
  period: 7d
  unit: percent    # sensor (Standard, in der Einheit des Sensors) | percent (Prozent von min..max)
```

Zeigt z. B. `▲ +3 l · 24 h` unter dem Behälter: aktueller Wert minus Wert am Anfang des Zeitraums, aus dem Verlauf (Recorder) von Home Assistant. Der Verlauf wird erst abgefragt, wenn die Karte sichtbar ist, zwischengespeichert und alle paar Minuten aufgefrischt. Hat der Sensor für den Zeitraum keinen Verlauf (oder schließt der Recorder ihn aus), wird nichts angezeigt.

### Schnee

```yaml
snow: true
# oder
snow:
  count: 40      # Anzahl Flocken (1-150, Standard 30)
  speed: 1       # Fallgeschwindigkeit (0.2-5, Standard 1)
  size: 1        # Flockengröße als Faktor (0.3-4, Standard 1)
  color: "#ffffff"
  pile: true     # Schneehaube, die oben auf dem Behälter langsam wächst (Standard true)
```

Zarte Schneeflocken rieseln über die ganze Karte, eine kleine Winter-Deko. Reines CSS, keine zusätzliche Last, bei „Bewegung reduzieren“ im System ausgeblendet. Standardmäßig aus. Bei hellem Karten-Design eine bläuliche `color` (z. B. `"#9ec5ff"`) nehmen, damit die Flocken sichtbar bleiben. Mit `pile` (Standard an) häuft sich oben auf dem Behälter langsam eine kleine Schneehaube an; sie wächst nach dem Laden der Karte über etwa 2½ Minuten. `pile: false` schaltet sie aus.

### Visueller Editor

Die Grundeinstellungen bleiben sichtbar. Jede Funktion (Design, Zusatzwerte, Markierungen, Alarm, Skala, Trend) hat einen kleinen Schalter; ihre Einstellungen erscheinen nur, solange der Schalter an ist, damit der Editor aufgeräumt bleibt. Der Schalter steuert nur, was der Editor zeigt: Ausschalten löscht oder deaktiviert die Einstellungen in deiner Konfiguration nicht. Die Schalter stehen automatisch auf „an“, wenn die Option schon gesetzt ist. Seltener gebrauchte Einstellungen (Attribut, Einheit, Nachkommastellen, Texte, Größe und Position, Wellen) stehen im aufklappbaren Bereich „Erweitert“. Überall, wo eine Farbe eingestellt wird (Flüssigkeit, Schwellen, Markierungen, Alarm), gibt es neben dem CSS-Feld ein Farbfeld zum Auswählen.

### Theme-Anpassung

| CSS-Variable | Wirkung |
| --- | --- |
| `--wtc-glass` | Füllung des leeren Behälters |
| `--wtc-stroke` | Farbe der Behälterkontur |

## Wellen-Stile

```yaml
type: custom:wave-tank-card
entity: sensor.wassertank_fuellstand
wave_style: realistic        # classic | realistic | realistic-performance
bubbles: true
```

`realistic` animiert nur, solange die Karte sichtbar ist, und pausiert bei verstecktem Browser-Tab. Ruckelt es auf einem älteren Wandtablet, nimm `realistic-performance`.

## Demo

[`demo/index.html`](demo/index.html) in einem Browser öffnen, um die Karte ohne Home Assistant auszuprobieren.

## Versionen

Die Karte zählt in kleinen 0.x-Schritten (0.1.0 → 0.1.1 → 0.2.0 → 0.2.1 → …). Siehe [CHANGELOG.md](CHANGELOG.md).

## Lizenz

MIT
