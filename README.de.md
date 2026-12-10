# Wave Tank Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://hacs.xyz/docs/faq/custom_repositories)
[![Downloads](https://img.shields.io/github/downloads/OverGurke/wave-tank-card/total?style=for-the-badge&label=Downloads&color=44cc11)](https://github.com/OverGurke/wave-tank-card/releases)
[![Release](https://img.shields.io/github/v/release/OverGurke/wave-tank-card?style=for-the-badge&label=Release&color=orange)](https://github.com/OverGurke/wave-tank-card/releases/latest)
[![Validate](https://img.shields.io/github/actions/workflow/status/OverGurke/wave-tank-card/validate.yml?style=for-the-badge&label=Validate)](https://github.com/OverGurke/wave-tank-card/actions/workflows/validate.yml)

**🇬🇧 [English README](README.md)**

Eine animierte Füllstandskarte für Home Assistant. Ein Behälter (Tank, Zylinder, rund oder Flasche) füllt sich passend zu einem Sensorwert, und die Oberfläche bewegt sich in sanften Wellen.

![Vorschau](docs/preview-light.png)

## Funktionen

- Flüssige Wellenanimation (SVG + CSS, keine externen Bibliotheken)
- Zwei Wellen-Stile: `classic` und `realistic` (Tiefenverlauf, Glanz auf der Oberfläche, unregelmäßige natürliche Bewegung), dazu ein sparsamer Stil `realistic-performance`
- Optional aufsteigende Luftblasen in jeder Form, vom Behälterboden bis zur Oberfläche
- Füllstand folgt jeder numerischen Entität (oder einem ihrer Attribute), `min` / `max` einstellbar
- Fünf Behälterformen: `tank`, `cylinder`, `round`, `bottle`, `horizontal` (liegender Zylinder)
- Feste Farbe oder Farbschwellen (z. B. rot, wenn der Öltank fast leer ist)
- Anzeige von Wert, Prozent oder beidem, im oder unter dem Behälter
- Visueller Editor im Dashboard (deutsche und englische Beschriftung)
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
| `shape` | Text | `tank` | `tank`, `cylinder`, `round`, `bottle`, `horizontal` (liegender Zylinder) |
| `color` | Text | `#2196f3` | Flüssigkeitsfarbe, jede CSS-Farbe inkl. `var(--primary-color)` |
| `thresholds` | Liste | – | Farbschwellen, siehe unten |
| `wave_style` | Text | `classic` | `classic` (einfache Wellen), `realistic` (Tiefenverlauf, Oberflächenglanz, weiche unregelmäßige Wellen und Blasen, Bild für Bild gezeichnet), `realistic-performance` (gleiche Optik, aber reine CSS-Animation, schont ältere Tablets / Wandpanels) |
| `wave_speed` | Zahl | `1` | `0` = ruhig, `1` = normal, `2` = doppelt so schnell |
| `wave_height` | Zahl | `6` | Wellenhöhe, `0`–`20` |
| `height` | Zahl | `200` | Höhe des Behälterbereichs in px |
| `bubbles` | Ja/Nein | `true` | Aufsteigende Luftblasen (alle Formen; `false` schaltet sie ab) |
| `by_volume` | Ja/Nein | `false` | Für `round` und `horizontal`: Füllhöhe folgt dem Volumen statt linear (ein liegender Tank mit 25 % Volumen steht niedriger als ein Viertel der Höhe) |
| `show_name` | Ja/Nein | `true` | Titel anzeigen |
| `show_value` | Ja/Nein | `true` | Wert anzeigen |
| `display` | Text | `value` | `value` (Wert), `percent` (Prozent), `both` (beides) |
| `value_position` | Text | `inside` | `inside` (im Behälter) oder `below` (darunter) |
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

Weitere Beispiele liegen in [`examples/`](examples/).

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

Die Karte zählt in kleinen 0.x-Schritten (0.1.0 → 0.1.1 → …). Siehe [CHANGELOG.md](CHANGELOG.md).

## Lizenz

MIT
