# Changelog

Versions count in small steps / Versionen zählen in kleinen Schritten: 0.1.0 → 0.1.1 → 0.1.2 …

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
