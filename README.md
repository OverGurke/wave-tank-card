# Wave Tank Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://hacs.xyz/docs/faq/custom_repositories)
[![Downloads](https://img.shields.io/github/downloads/OverGurke/wave-tank-card/total?style=for-the-badge&label=Downloads&color=44cc11)](https://github.com/OverGurke/wave-tank-card/releases)
[![Release](https://img.shields.io/github/v/release/OverGurke/wave-tank-card?style=for-the-badge&label=Release&color=orange)](https://github.com/OverGurke/wave-tank-card/releases/latest)
[![Validate](https://img.shields.io/github/actions/workflow/status/OverGurke/wave-tank-card/validate.yml?style=for-the-badge&label=Validate)](https://github.com/OverGurke/wave-tank-card/actions/workflows/validate.yml)

**🇩🇪 [Deutsche Anleitung](README.de.md)**

An animated liquid level card for Home Assistant. A container (tank, cylinder, round or bottle) fills up according to a sensor value, and the surface moves with gentle waves.

![Preview](docs/preview-light.png)

## Features

- Smooth wave animation (SVG + CSS, no external libraries)
- Two wave styles: `classic` and `realistic` (depth gradient, surface sheen, irregular natural motion), plus a CPU-friendly `realistic-performance`
- Optional rising bubbles in every shape, from the bottom of the container up to the surface
- Fill level follows any numeric entity (or one of its attributes), with configurable `min` / `max`
- Five container shapes: `tank`, `cylinder`, `round`, `bottle`, `horizontal` (horizontal cylinder tank)
- Fixed color or color thresholds (e.g. red when the oil tank is almost empty)
- Show the value, the percentage, or both, inside or below the container
- Any number of additional values from other sensors as small chips (e.g. water temperature, conductivity, pH, pressure); one of them can drive the liquid color
- Visual editor in the dashboard UI (German and English labels)
- Light and dark themes, respects `prefers-reduced-motion`
- Works in masonry and sections dashboards

## Installation

### HACS (recommended)

One click (opens the repository in your own Home Assistant via My Home Assistant):

[![Open your Home Assistant instance and open this repository inside HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=OverGurke&repository=wave-tank-card&category=plugin)

Or manually:

1. Open HACS → ⋮ (top right) → **Custom repositories**.
2. Add `https://github.com/OverGurke/wave-tank-card`, category **Dashboard** (called *Lovelace* / *Plugin* in older versions).
3. Search for **Wave Tank Card**, install it, and reload the browser.

### Manual

1. Copy `dist/wave-tank-card.js` to `/config/www/wave-tank-card.js`.
2. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**:
   - URL: `/local/wave-tank-card.js`
   - Type: **JavaScript module**
3. Reload the browser.

## Usage

Add a card in the dashboard editor and pick **Wave Tank Card**, or use YAML:

```yaml
type: custom:wave-tank-card
entity: sensor.water_tank_level
```

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `entity` | string | **required** | Numeric entity, e.g. `sensor.*`, `input_number.*`, `number.*` |
| `attribute` | string | – | Read the value from this attribute instead of the state |
| `name` | string | friendly name | Title above the container |
| `min` | number | `0` | Value shown as empty |
| `max` | number | `100` | Value shown as full |
| `unit` | string | entity unit | Override the unit |
| `decimals` | number | auto | Number of decimal places |
| `shape` | string | `tank` | `tank`, `cylinder`, `round`, `bottle`, `horizontal` (horizontal cylinder) |
| `color` | string | `#2196f3` | Liquid color, any CSS color incl. `var(--primary-color)` |
| `thresholds` | list | – | Color thresholds, see below |
| `wave_style` | string | `classic` | `classic` (simple waves), `realistic` (depth gradient, surface sheen, smooth irregular waves and bubbles, drawn frame by frame), `realistic-performance` (same look, but CSS-only animation, lighter on old tablets / wall panels) |
| `wave_speed` | number | `1` | `0` = still, `1` = normal, `2` = twice as fast |
| `wave_height` | number | `6` | Wave amplitude, `0`–`20` |
| `height` | number | `200` | Height of the container area in px |
| `bubbles` | boolean | `true` | Rising bubbles in the liquid (all shapes; set `false` to turn them off) |
| `by_volume` | boolean | `false` | For `round` and `horizontal`: fill height follows the volume instead of being linear (a horizontal tank at 50 % volume is half full, at 25 % volume the level is lower than a quarter of the height) |
| `show_name` | boolean | `true` | Show the title |
| `show_value` | boolean | `true` | Show the value |
| `display` | string | `value` | `value`, `percent`, `both` |
| `value_position` | string | `inside` | `inside` or `below` the container |
| `extras` | list | – | Additional values, see below |
| `extras_position` | string | `below` | `below` the container or `inside` it (under the value) |
| `tap_action` | string | more-info | Set to `none` to disable the more-info dialog on tap |

### Color thresholds

Each entry sets the color **from that value upwards**. The highest matching entry wins; below the lowest entry, `color` is used.

```yaml
type: custom:wave-tank-card
entity: sensor.heating_oil_percent
shape: cylinder
color: "#8d6e63"
thresholds:
  - value: 0
    color: "#e53935"   # red below 20 %
  - value: 20
    color: "#fb8c00"   # orange from 20 %
  - value: 40
    color: "#8d6e63"   # brown from 40 %
```

### Additional values (`extras`)

Show any other sensors on the card, as many as you like. The card does not care what they measure: temperature, conductivity, pH, pressure, salinity, even a text state.

```yaml
type: custom:wave-tank-card
entity: sensor.aquarium_level
extras:
  - entity: sensor.aquarium_temperature
    icon: mdi:thermometer
    decimals: 1
  - entity: sensor.aquarium_conductivity
    name: Conductivity
    icon: mdi:flash
  - sensor.aquarium_ph            # short form: just the entity
```

| Option per entry | Default | Description |
| --- | --- | --- |
| `entity` | **required** | Any entity |
| `name` | – | Label in the chip. Without `name` and `icon`, the friendly name is shown |
| `icon` | entity icon | Any `mdi:` icon, `none` hides it |
| `attribute` | – | Read this attribute instead of the state |
| `unit` | entity unit | Override the unit |
| `decimals` | automatic | Decimal places |
| `thresholds` | – | Same format as above; colors the chip's icon |
| `color_by` | `false` | `true`: the liquid color follows this value and its `thresholds` (instead of the fill level) |

Example: the water turns from blue to red when it gets warm.

```yaml
extras:
  - entity: sensor.water_temperature
    icon: mdi:thermometer
    color_by: true
    thresholds:
      - value: 0
        color: "#2196f3"
      - value: 26
        color: "#e53935"
```

Tapping a chip opens that sensor's more-info dialog. In the visual editor, use **Additional values → + Add value**.

More examples are in [`examples/`](examples/).

### Theming

| CSS variable | Effect |
| --- | --- |
| `--wtc-glass` | Fill of the empty container |
| `--wtc-stroke` | Color of the container outline |

## Wave styles

```yaml
type: custom:wave-tank-card
entity: sensor.water_tank_level
wave_style: realistic        # classic | realistic | realistic-performance
bubbles: true
```

`realistic` animates only while the card is visible and stops when the browser tab is hidden. If an older wall tablet stutters, use `realistic-performance`.

## Demo

Open [`demo/index.html`](demo/index.html) in any browser to try the card without Home Assistant.

## Versions

The card uses small 0.x steps (0.1.0 → 0.1.1 → 0.2.0 → …). See [CHANGELOG.md](CHANGELOG.md).

## License

MIT
