# Wave Tank Card

[![HACS Custom](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=for-the-badge)](https://hacs.xyz/docs/faq/custom_repositories)
[![Downloads](https://img.shields.io/github/downloads/OverGurke/wave-tank-card/total?style=for-the-badge&label=Downloads&color=44cc11)](https://github.com/OverGurke/wave-tank-card/releases)
[![Release](https://img.shields.io/github/v/release/OverGurke/wave-tank-card?style=for-the-badge&label=Release&color=orange)](https://github.com/OverGurke/wave-tank-card/releases/latest)
[![Validate](https://img.shields.io/github/actions/workflow/status/OverGurke/wave-tank-card/validate.yml?style=for-the-badge&label=Validate)](https://github.com/OverGurke/wave-tank-card/actions/workflows/validate.yml)

**🇩🇪 [Deutsche Anleitung](README.de.md)**

An animated liquid level card for Home Assistant. A container (tank, cylinder, round or bottle) fills up according to a sensor value, and the surface moves with gentle waves.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.png">
  <img src="docs/preview-light.png" alt="Wave Tank Card: tank, horizontal cylinder filled by volume, round and bottle shapes">
</picture>

Extra sensor values as chips, values next to the container, and freely positioned values:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/extras-dark.png">
  <img src="docs/extras-light.png" alt="Wave Tank Card with extra values (temperature, conductivity, pH), values beside the container and freely positioned values">
</picture>

Design styles `calm`, `neon` and `glass` (made for dark dashboards, colors derived from the liquid color):

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/designs-dark.png">
  <img src="docs/designs-light.png" alt="Wave Tank Card without design and with the designs calm, neon and glass">
</picture>

Markers, scale, alert and trend:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/features-dark.png">
  <img src="docs/features-light.png" alt="Wave Tank Card with marker lines, a scale, an alert (pulsing red border) and a trend indicator">
</picture>

Realistic waves and rising bubbles:

<img src="docs/waves.gif" alt="Animated waves and rising bubbles" width="600">

## Features

- Smooth wave animation (SVG + CSS, no external libraries)
- Two wave styles: `classic` and `realistic` (depth gradient, surface sheen, irregular natural motion), plus a CPU-friendly `realistic-performance`
- Optional rising bubbles in every shape, from the bottom of the container up to the surface
- Fill level follows any numeric entity (or one of its attributes), with configurable `min` / `max`
- Six container shapes: `tank`, `cylinder`, `round`, `bottle`, `horizontal` (horizontal cylinder tank), `horizontal_dished` (horizontal tank with dished / torispherical ends, e.g. underground tanks)
- Fixed color or color thresholds (e.g. red when the oil tank is almost empty)
- Show the value, the percentage, or both, inside, below or next to the container, or anywhere on the card (`value_position: custom`)
- Free container size (px or %) and position (left / center / right, top / middle / bottom, or free X/Y); automatic by default
- Any number of additional values from other sensors as small chips (e.g. water temperature, conductivity, pH, pressure); one of them can drive the liquid color
- Optional dashboard designs `calm`, `neon` and `glass`: tinted card, glow, light effects, all derived from the liquid color
- Marker lines at fixed values or a second sensor, a measuring-cup scale, an alert (pulsing border) and a change trend from the history
- Visual editor in the dashboard UI (German and English labels); every feature has a small switch and its settings stay hidden until it is on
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
| `shape` | string | `tank` | `tank`, `cylinder`, `round`, `bottle`, `horizontal` (horizontal cylinder), `horizontal_dished` (horizontal tank with dished ends, see below) |
| `color` | string | `#2196f3` | Liquid color, any CSS color incl. `var(--primary-color)` |
| `thresholds` | list | – | Color thresholds, see below |
| `wave_style` | string | `classic` | `classic` (simple waves), `realistic` (depth gradient, surface sheen, smooth irregular waves and bubbles, drawn frame by frame), `realistic-performance` (same look, but CSS-only animation, lighter on old tablets / wall panels) |
| `design` | string | – | Dashboard look: `calm`, `neon` or `glass`; empty = classic look, see [Designs](#designs) |
| `glow` | number | `0.8` | `0`–`1`, glow strength (only `neon`) |
| `shine` | boolean | `true` | Light effects: rays, caustics, rim light (only with a design) |
| `tile` | boolean | `true` | Tint card background and border from the liquid color; `false` = transparent card (only with a design) |
| `wave_speed` | number | `1` | `0` = still, `1` = normal, `2` = twice as fast |
| `wave_height` | number | `6` | Wave amplitude, `0`–`20` |
| `height` | number | `200` | Height of the container area in px |
| `bubbles` | boolean | `true` | Rising bubbles in the liquid (all shapes; set `false` to turn them off) |
| `by_volume` | boolean | `false` | For `round`, `horizontal` and `horizontal_dished`: fill height follows the volume instead of being linear (a horizontal tank at 50 % volume is half full, at 25 % volume the level is lower than a quarter of the height) |
| `tank_diameter` / `tank_length` | number | – | Only for `horizontal_dished`: diameter and overall length (incl. heads) in the same unit, e.g. mm. Only the ratio matters; without them L/D = 2.5 is assumed |
| `show_name` | boolean | `true` | Show the title |
| `show_value` | boolean | `true` | Show the value |
| `display` | string | `value` | `value`, `percent`, `both` |
| `value_position` | string | `inside` | `inside`, `below` or `beside` (next to) the container, or `custom` (free position, see below) |
| `value_x` / `value_y` | number | `50` / `50` | With `custom`: position in % of the card (0 = left/top, 100 = right/bottom) |
| `value_size` | number | automatic | With `custom`: font size of the value in px |
| `extras` | list | – | Additional values, see below |
| `extras_position` | string | `below` | `below` the container, `inside` it (under the value), `beside` it, or `custom` |
| `extras_x` / `extras_y` | number | `50` / `100` | With `custom`: position of the chips in % of the card |
| `tank_width` / `tank_height` | number or string | automatic | Size of the container: px (`120`) or % of the container area (`"60%"`). If only one is set, the other follows the shape's proportions |
| `tank_align` | string | `auto` | `auto`, `left`, `center`, `right`, or `custom` (free position with `tank_x` / `tank_y`) |
| `tank_valign` | string | `middle` | `top`, `middle`, `bottom` |
| `tank_x` / `tank_y` | number | `50` / `50` | With `tank_align: custom`: position in % of the free space (0 = left/top, 100 = right/bottom) |
| `tank_stretch` | boolean | `false` | Stretch the container to exactly `tank_width` × `tank_height` instead of keeping its proportions |
| `markers` | list | – | Lines at values, see [Markers](#markers) |
| `alert` | object | – | Pulsing border below / above a limit, see [Alert](#alert) |
| `scale` | `true` or object | – | Tick marks and numbers, see [Scale](#scale) |
| `trend` | string or object | – | Change over a period, see [Trend](#trend) |
| `snow` | `true` or object | – | Falling snowflakes, see [Snow](#snow) |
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

### Free position (`custom`)

Set `value_position: custom` to place the value anywhere on the card. `value_x` and `value_y` are percentages of the card (0 = left / top edge, 50 = center, 100 = right / bottom edge). The value always stays inside the card, at 100 it touches the right or bottom edge. Text is left-aligned on the left third, right-aligned on the right third and centered in between. Because the position is relative, it follows the card when you change its height or size in a sections dashboard. `extras_position: custom` with `extras_x` / `extras_y` does the same for the chips.

```yaml
type: custom:wave-tank-card
entity: sensor.water_tank
shape: round
value_position: custom
value_x: 100     # right edge
value_y: 15      # near the top
value_size: 28   # px, optional
extras_position: custom
extras_x: 0
extras_y: 100    # bottom left corner
extras:
  - entity: sensor.water_temperature
    icon: mdi:thermometer
```

In the visual editor, pick **Value position → Free position**; sliders for the position and a font size field appear below.

### Container size and position

By default (automatic) the container fills the free space, keeps its proportions and sits in the middle, exactly as in earlier versions. Set any of the options below to change that:

```yaml
type: custom:wave-tank-card
entity: sensor.water_tank
height: 220              # card area height in px
tank_width: "45%"        # or px, e.g. 120
tank_align: left         # auto | left | center | right | custom
tank_valign: bottom      # top | middle | bottom
value_position: beside   # value next to the container
extras_position: beside
extras:
  - entity: sensor.water_temperature
```

- Sizes are px (`120`) or percent of the container area (`"60%"`). With only one of width / height the other follows the shape's proportions. With both, the container fits into that box (or fills it exactly with `tank_stretch: true`).
- The container is always kept inside the card: too large sizes are reduced, and the position is measured within the remaining space (0 % = left / top edge, 100 % = right / bottom edge).
- `beside` places the value and/or chips in the larger free space next to the container, with a 12 px gap, vertically centered on it. With `beside` and `tank_align: auto` the container moves to the left and leaves room on the right.
- `inside` values move with the container; `below` values follow it horizontally.
- The card width comes from the dashboard (columns in a sections dashboard); the card area height is `height`.

In the visual editor these fields are right below **Container shape**. The editor preview shows the result immediately.

### Horizontal tank with dished ends (`horizontal_dished`)

Many underground and garden tanks (heating oil, rainwater, LPG) are horizontal cylinders closed with dished ("Klöpper", torispherical) heads. With `by_volume: true` the card converts the volume (your sensor value between `min` and `max`) into the matching fill height of that geometry.

```yaml
type: custom:wave-tank-card
entity: sensor.heating_oil_liters
name: Underground tank
shape: horizontal_dished
min: 0
max: 17970              # tank volume in L
unit: L
by_volume: true
tank_diameter: 2500     # mm, any unit works, only the ratio matters
tank_length: 4000       # overall length incl. both heads, same unit
```

In the visual editor, the diameter and length fields appear only when this shape is selected.

LPG tanks in the garden (e.g. 2.7 t / about 6,400 L, typically about Ø 1250 × 5400 mm, check your data sheet) fit this shape too, see [`examples/gas-tank.yaml`](examples/gas-tank.yaml). They are filled to about 85 % only: keep `max: 100` to see the real share of the tank, or set `max: 85` if a full fill should look full. With Ø 1250 × 5400 mm, 85 % of the volume stands at 79 % of the height.

How it is calculated:

- Heads per DIN 28011 (torispherical "Klöpperboden"): crown radius = D, knuckle radius = 0.1 D, head depth ≈ 0.194 D. Wall thickness is ignored (inner = outer dimensions).
- `tank_length` is the overall length including both heads; the straight cylinder part is `L − 2 × 0.194 D`.
- Volume at a level = straight part (circular segment × length) + 2 × head part. The head part is integrated numerically along the axis (circular segment of each head slice); the resulting curve is inverted by bisection.
- Checks: full tank = 100 %, half height = 50 % (symmetry), empty = 0 %. One head holds 0.0990 D³ (literature ≈ 0.1 D³). Example 2500 × 4000 mm: head depth 484 mm, straight part 3031 mm, 17.97 m³ in total; 10 % of the height holds 4.8 % of the volume (plain cylinder: 5.2 %), 25 % height holds 18.9 %, 20 % volume stands at 26 % of the height.
- Real tanks differ slightly depending on the manufacturer (other head shapes such as semi-elliptical heads, wall thickness, sensor position), so the display is a close approximation, not a calibrated tank chart. The drawing is schematic and does not change with L/D.

### Designs

`design` gives the card a dashboard look. Everything is derived from the liquid color, so you only choose `color` (thresholds and `color_by` work as before): the card background and border are tinted, the number is shown big with a small unit, and extra light effects are added.

| `design` | Look |
| --- | --- |
| `calm` | Subtle: tinted card, depth gradient in the liquid. Best when many tanks stand next to each other. |
| `neon` | Glowing liquid with a softly breathing glow, light rays and glowing bubbles. |
| `glass` | Glass 3D: inner shadow, gloss streak, cylindrical shading, shadow below. Looks best on a background that shows through. |

```yaml
type: custom:wave-tank-card
entity: sensor.heating_oil_level
color: "#f5a300"
design: neon
glow: 0.8        # 0 to 1 (neon)
shine: true      # rays, caustics, rim light
tile: true       # false = transparent card, e.g. inside your own tile
```

- Works with all shapes, wave styles, additional values and the free layout options. Without `design` the card looks exactly as before.
- Made for dark themes. In light themes the effects soften automatically (`calm` is a good choice there).
- Respects `prefers-reduced-motion`. On weak wall tablets set `glow: 0` (turns the glow animation off) or `shine: false`.

### Markers

Lines inside the container at fixed values or at a second sensor, e.g. a minimum level or a setpoint:

```yaml
markers:
  - value: 4500            # fixed value (sensor unit)
    label: Max
    color: "#e53935"
    style: dashed          # dashed (default) | solid | dotted
  - percent: 20            # percent of the range min..max
    label: Min
  - entity: sensor.target_level   # follows another sensor
    attribute: level       # optional
    label: Target
```

| Option per entry | Description |
| --- | --- |
| `value` / `percent` / `entity` | Position: sensor value, percent of the range, or the value of another entity (use one of them) |
| `attribute` | With `entity`: read this attribute |
| `label` | Small text next to the line |
| `color` | Any CSS color (default: text color) |
| `style` | `dashed`, `solid`, `dotted` |

Works in all shapes. With `by_volume` the line position follows the volume mapping, just like the level. Lines outside `min`..`max` are hidden.

### Alert

```yaml
alert:
  below: 20        # alert below this value (sensor unit)
  above: 90        # and/or above this value
  percent: false   # true: limits are percent of min..max
  color: "#ff9800" # default: var(--error-color)
  icon: true       # warning icon top right
  line: true       # dashed limit line + label in the container
```

The limits are drawn as dashed lines with a small `⚠ 20` label inside the container, so you can see at which level the alert triggers. While the value is outside the limits the card has a pulsing border and a warning icon. Works with all designs; with `prefers-reduced-motion` the border stays on without pulsing. In the visual editor, a status line shows the limits, the current value and whether the alert is active right now. Clear both limits to turn the alert off.

### Values from entities

`min`, `max`, `alert.below` and `alert.above` accept either a fixed number or an entity (optionally with an `attribute`). Handy for values that come from automations, `input_number` helpers or control loops. Markers (`entity`, `attribute`) already worked this way, e.g. for a target line.

```yaml
min: 0
max:
  entity: input_number.tank_capacity
alert:
  below:
    entity: sensor.alarm_limit
    attribute: value      # optional
  above: 95               # numbers and entities can be mixed
```

The card follows the entity live; while it is unavailable, the last known value is kept. In the visual editor each of these fields has a "Number / Entity" switch. Plain numbers work exactly as before.

### Scale

```yaml
scale: true        # 0, 25, 50, 75, 100 % of the range
# or
scale:
  unit: value      # value = measured values (sensor unit) | percent = % of the range
  step: 1000       # tick every 1000 (in the chosen unit)
  values: [0, 2500, 5000]   # alternatively explicit ticks (in the chosen unit)
  side: left       # left | right (default)
  numbers: true    # false = ticks only
```

Tick marks and numbers sit at the inner edge of the container, like a measuring cup. With `by_volume` the ticks follow the volume mapping. `unit: value` shows measured values in the sensor's unit (without `step` / `values`: five evenly spaced ticks from `min` to `max`), `unit: percent` shows percent. Without `unit`, `step` / `values` imply `value`, otherwise `percent`.

### Trend

```yaml
trend: 24h         # 30m | 1h | 6h | 24h | 7d ...
# or
trend:
  period: 7d
  unit: percent    # sensor (default, in the sensor's unit) | percent (percent of min..max)
```

Shows e.g. `▲ +3 L · 24 h` below the container: the current value minus the value at the start of the period, taken from the Home Assistant history (recorder). The history is requested lazily when the card is visible, cached and refreshed every few minutes. If the sensor has no history for the period (or the recorder excludes it), nothing is shown.

### Snow

```yaml
snow: true
# or
snow:
  count: 40      # number of flakes (1-150, default 30)
  speed: 1       # fall speed (0.2-5, default 1)
  size: 1        # flake size factor (0.3-4, default 1)
  color: "#ffffff"
  pile: true     # snow cap that slowly grows on top of the container (default true)
```

Light snowflakes drift over the whole card, a small winter decoration. Pure CSS, no extra load, hidden when the system asks for reduced motion. Off by default. On a light card theme use a bluish `color` (e.g. `"#9ec5ff"`) so the flakes stay visible. With `pile` (default on) a small snow cap slowly builds up on top of the container, growing over about 2½ minutes after the card is loaded; `pile: false` turns it off.

### Visual editor

Core settings stay visible. Every feature (design, additional values, markers, alert, scale, trend) has a small switch; its settings only appear while the switch is on, so the editor stays tidy. The switch only controls what the editor shows: turning it off does not delete or disable the settings in your config. Switches start on when the option is already set. Less common settings (attribute, unit, decimals, texts, size and position, waves) are in the collapsible "Advanced" section. Wherever a color can be set (liquid, thresholds, markers, alert) there is a color picker next to the CSS field.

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

The card uses small 0.x steps (0.1.0 → 0.1.1 → 0.2.0 → 0.2.1 → …). See [CHANGELOG.md](CHANGELOG.md).

## License

MIT
