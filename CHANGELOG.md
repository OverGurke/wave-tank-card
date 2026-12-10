# Changelog

Versions count in small steps / Versionen zählen in kleinen Schritten: 0.1.0 → 0.1.1 → 0.1.2 …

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
