# Changelog

Versions count in small steps / Versionen zählen in kleinen Schritten: 0.1.0 → 0.1.1 → 0.1.2 …

## 0.7.2

- Snow cap (`snow.pile`): the width now matches the opening of each container (it no longer overhangs the neck of the bottle), the height is limited to about 10 % of the container, the edge is slightly wavy and on the round container the base follows the curve. / Schneehaube: Breite passt zur Öffnung des Behälters (steht bei der Flasche nicht mehr über), Höhe auf ca. 10 % begrenzt, Rand leicht wellig, beim runden Behälter folgt die Unterkante der Rundung.

## 0.7.1

- `snow.pile` (default on): a small snow cap slowly builds up on top of the container (all shapes), growing over about 2½ minutes after the card loads; `pile: false` turns it off. Editor: new switch "Snow cap on the container". / Neu: Schneehaube, die sich oben auf dem Behälter langsam anhäuft; `pile: false` schaltet sie aus.

## 0.7.0

- New `snow`: light snowflakes drift over the card, a winter decoration (`snow: true` or `{count, speed, size, color}`). Pure CSS, off by default, hidden with "reduce motion". Visual editor: new "Snow" switch with sliders for amount, speed and size. / Neu `snow`: zarte Schneeflocken rieseln über die Karte (Winter-Deko), standardmäßig aus; im Editor ein Schalter „Schnee“.
- Without `snow` nothing changes.

## 0.6.4

- Visual editor: fixes the grey / cut-off card editor dialog in Home Assistant. The invisible checkboxes behind the feature switches were positioned absolutely without a positioned parent, so they escaped the editor's scroll area and made the whole dialog scrollable far beyond its content (the more switches were on, the longer). They are now confined to their switch, and the editor itself is a positioned block.

## 0.6.3

- Visual editor: fewer re-renders. Home Assistant sends every change back to the editor; the editor now ignores that echo and only updates a form's schema when it really changed, so switching features on or off no longer rebuilds all forms (this made the card editor dialog collapse / show a grey area in Home Assistant). The 0.6.2 scroll fix stays.

## 0.6.2

- Visual editor: switching a feature on or off no longer scrolls the dialog / pushes the preview up. The hidden switch is no longer focused by a mouse click (the browser scrolled to it), and the scroll position is restored while Home Assistant re-renders the editor.

## 0.6.1

- `min`, `max`, `alert.below` and `alert.above` can now be a fixed number **or an entity** (optionally with an `attribute`): `max: {entity: input_number.tank_size}`, `alert: {below: {entity: sensor.alarm_limit, attribute: value}}`. Useful for values from automations, `input_number` helpers or control loops. The card follows the entity live; while it is unavailable the last known value is kept. Markers (`target` / `min` / `max` lines) already supported entities.
- Visual editor: each of these fields has a "Number / Entity" switch; the entity and attribute pickers only appear in entity mode.
- Existing configurations are unchanged (plain numbers work exactly as before).
- Docs: README (en/de) section "Values from entities", example `entity-limits.yaml`, demo extended.

## 0.6.0

- New `markers`: dashed, solid or dotted lines at a fixed `value`, a `percent` of the range, or following a second sensor (`entity`, optional `attribute`), each with `label` and `color`. Inside the container, label next to the line, works in all shapes; with `by_volume` the lines follow the volume mapping like the level.
- New `alert`: below (`below`) or above (`above`) a limit the card shows a pulsing border and a warning icon (`color`, `icon`, `percent` optional). Works with all designs, respects `prefers-reduced-motion`.
- New `scale`: tick marks and numbers inside the container like a measuring cup. Default 0 / 25 / 50 / 75 / 100 %; custom with `step` or `values` (sensor unit), `side: left | right`, `numbers: false`. Volume-aware with `by_volume`.
- New `trend`: change indicator ("▲ +3 L · 24 h") computed from the Home Assistant history, `trend: 24h` or `{period: 1h | 6h | 24h | 7d …, unit: sensor | percent}`. Loaded lazily, cached, refreshed every few minutes; without history nothing is shown.
- Visual editor reorganised: core settings (entity, name, min / max, shape, color, thresholds) stay visible. Each feature (design, additional values, markers, alert, scale, trend) has a small switch and shows its settings only while the switch is on; the switch only controls what the editor shows and never deletes settings. Switches start on automatically when the option is already set. Less common settings moved into a collapsible "Advanced / Erweitert" section.
- Alert: the limits are drawn as dashed lines with a `⚠ 20` label inside the container (`line: false` hides them); in the editor a status line shows the limits, the current value and whether the alert is active.
- Scale: new `unit: value | percent` (measured values in the sensor unit or percent); `step` / `values` use the chosen unit; `unit: value` without `step` / `values` gives five even ticks from `min` to `max`.
- Visual editor: a color picker next to every color field (markers, alert, in addition to liquid and thresholds).
- Design `glass`: better text contrast (title, trend, chips) on the light glass tile.
- Docs: German preview images for `README.de.md` (`docs/*-de.png`), new feature images, examples `markers.yaml`, `alert.yaml`, `scale.yaml`, `trend.yaml`, demo extended.
- Without the new options nothing changes: existing configurations render exactly as before (checked pixel by pixel; only the title color of design `glass` is intentionally different).

## 0.5.0

- New option `design: calm | neon | glass` gives the container a dashboard look: card background, border and glow are derived automatically from the liquid color (also with color thresholds and `color_by`), the number is shown big with a small unit, and light effects (rays, caustics, rim light, inner shadow) are added.
  - `calm`: subtle tinted card and depth gradient.
  - `neon`: glowing liquid with a softly breathing glow and glowing bubbles.
  - `glass`: glass 3D with inner shadow, gloss streak, cylindrical shading and a shadow below.
- Helper options: `glow` (0–1, neon), `shine` (light effects on/off), `tile` (`false` = transparent card, e.g. inside your own tile).
- Works with all shapes (incl. `horizontal` / `horizontal_dished`), all wave styles, extras and the free layout options. Designed for dark themes; in light themes the effects soften automatically. Respects `prefers-reduced-motion`; `glow: 0` turns the glow animation off on weak devices.
- Visual editor: "Design" dropdown (German/English); glow, light effects and card tint appear only when a design is selected.
- Example `examples/design.yaml`, new preview images, demo with design selector.
- Without `design` nothing changes: existing configurations render exactly as before.

## 0.4.0

- New shape `horizontal_dished`: horizontal tank with dished (torispherical, DIN 28011 "Klöpperboden") ends, as used for many underground oil, rainwater and LPG tanks. Same legs, gloss, wave styles and bubbles as `horizontal`.
- With `by_volume: true` the fill height follows the real volume of this geometry (straight cylinder part plus both heads, heads integrated numerically).
- New options `tank_diameter` and `tank_length` (overall length incl. heads, same unit, only the ratio matters). Without them L/D = 2.5 is assumed.
- Visual editor: the diameter and length fields appear only when this shape is selected.
- Examples `examples/dished.yaml` (underground tank 2500 × 4000 mm) and `examples/gas-tank.yaml` (LPG tank).
- Existing shapes and configurations are unchanged.

## 0.3.0

- Free container size: `tank_width` / `tank_height` in px or % (the other side follows the shape's proportions; `tank_stretch: true` ignores them).
- Container position: `tank_align` (`auto`, `left`, `center`, `right`, `custom`) and `tank_valign` (`top`, `middle`, `bottom`); `custom` uses `tank_x` / `tank_y` in %.
- New position `beside` for the value and the additional values: placed next to the container with a gap, so nothing overlaps.
- The container always stays inside the card; inside values move with it, values below follow it.
- Visual editor: new fields below "Container shape / Behälterform".
- Automatic is the default: existing configurations look exactly as before.

## 0.2.1

- `value_position: custom` (editor: "Free position / Frei positionieren"): place the value anywhere on the card with `value_x` / `value_y` (percent of the card, 0–100) and an optional font size `value_size` (px). The value always stays inside the card and moves along when the card is resized.
- `extras_position: custom` with `extras_x` / `extras_y` does the same for the additional values (chips).
- Visual editor: sliders for the position appear when "Free position" is selected.
- Existing configurations and the options `inside` / `below` are unchanged.

## 0.2.0

- New option `extras`: any number of additional values from other sensors (e.g. temperature, conductivity / Leitwert, pH, pressure), shown as small chips below or inside the container (`extras_position`). Per entry: `entity`, `name`, `icon`, `attribute`, `unit`, `decimals`, `thresholds`.
- `color_by: true` on one entry lets the liquid color follow that value and its thresholds (e.g. blue when cold, red when warm).
- Tapping a chip opens that sensor's more-info dialog.
- Visual editor: new "Additional values / Zusatzwerte" section to add and remove entries.
- Existing configurations are unchanged.

## 0.1.0

- New option `wave_style`: `classic` (default, unchanged), `realistic` (depth gradient, surface sheen, smooth irregular waves, frame-by-frame), `realistic-performance` (same look, CSS-only animation).
- Bubbles reworked: they now rise from the bottom of the container to the surface at any fill level, in all shapes including `horizontal`.
- Visual editor: new "Wave style / Wellen-Stil" dropdown.
- Version scheme reset to 0.x.

## 0.0.3 (previously 1.2.0)

- Shape `horizontal` (horizontal cylinder) and option `by_volume`.

## 0.0.2 (previously 1.1.0)

- Color picker and text field for the liquid color in the editor.

## 0.0.1 (previously 1.0.0)

- First version: tank, cylinder, round, bottle; waves, bubbles, thresholds, visual editor.
