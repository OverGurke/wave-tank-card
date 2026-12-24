/*!
 * Wave Tank Card for Home Assistant
 * Animated liquid level card with waves / Animierte Füllstandsanzeige mit Wellen
 * License: MIT
 */
const CARD_VERSION = "0.7.2";
const CARD_TAG = "wave-tank-card";
const EDITOR_TAG = "wave-tank-card-editor";

/* ------------------------------------------------------------------ *
 * Shapes. Coordinates are SVG user units inside the shape's viewBox.
 * outline: drawn glass outline, clip: inner area where liquid lives,
 * top/bottom: y range that maps to 0 % .. 100 %.
 * ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ *
 * Horizontal tank with torispherical heads ("Klöpperboden", DIN 28011).
 * Unit system: cylinder radius R = 1 (D = 2). Crown radius = D, knuckle
 * radius = 0.1 D, wall thickness ignored → head depth = 0.19375 D.
 * ------------------------------------------------------------------ */
const KLOEPPER = (() => {
  const rc = 2; // crown (dish) radius = D
  const rk = 0.2; // knuckle radius = 0.1 D
  const a = 1 - rk; // distance axis → knuckle centre
  const c = Math.sqrt((rc - rk) ** 2 - a * a); // crown centre → tangent plane (axial)
  const h = rc - c; // head depth
  const zt = (rk * c) / (rc - rk); // knuckle/crown transition (axial)
  // Head radius at axial distance z (0 = tangent line, h = apex).
  const rho = (z) => (z <= zt ? a + Math.sqrt(Math.max(0, rk * rk - z * z)) : Math.sqrt(Math.max(0, rc * rc - (z + c) ** 2)));
  return { rc, rk, a, c, h, zt, rho };
})();

/** Area of a circle (radius r, centre 0) below the horizontal line y = u. */
const segArea = (r, u) => {
  if (u <= -r) return 0;
  if (u >= r) return Math.PI * r * r;
  return r * r * Math.acos(-u / r) + u * Math.sqrt(r * r - u * u);
};

/** Liquid volume of ONE head at level u (-1..1, 0 = axis): integrate segment areas along the axis (Simpson). */
function headVolume(u, n = 48) {
  const K = KLOEPPER;
  const simpson = (z0, z1) => {
    const dz = (z1 - z0) / n;
    let sum = segArea(K.rho(z0), u) + segArea(K.rho(z1), u);
    for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * segArea(K.rho(z0 + i * dz), u);
    return (sum * dz) / 3;
  };
  return simpson(0, K.zt) + simpson(K.zt, K.h);
}

/** Fill height (0..1) → volume fraction (0..1) for the dished horizontal tank; L/D from tank_length / tank_diameter. */
function dishedVolumeFn(cfg) {
  const d = num(cfg && cfg.tank_diameter, 0);
  const l = num(cfg && cfg.tank_length, 0);
  const ratio = d > 0 && l > 0 ? l / d : 2.5; // typical L/D when no dimensions are given
  const lc = Math.max(0, ratio * 2 - 2 * KLOEPPER.h); // straight cylinder part (R = 1 units)
  const total = lc * Math.PI + 2 * headVolume(1);
  return (x) => {
    const u = 2 * x - 1;
    return (lc * segArea(1, u) + 2 * headVolume(u)) / total;
  };
}

/** SVG outline of the dished tank (side view), inset by `off` units for the inner clip. */
function dishedPath(off) {
  const K = KLOEPPER;
  const s = 80; // px per unit radius: drawing spans y 10..170, x 10..290
  const cy = 90;
  const xl = 10 + K.h * s; // left tangent line
  const xr = 290 - K.h * s; // right tangent line
  const rk = K.rk * s - off;
  const rc = K.rc * s - off;
  const cos = K.c / (K.rc - K.rk);
  const sin = K.a / (K.rc - K.rk);
  const yk = cy - K.a * s; // knuckle centre y (top)
  const ty = (yk - rk * sin).toFixed(2); // transition point y (top)
  const by = (2 * cy - (yk - rk * sin)).toFixed(2); // transition point y (bottom)
  const dx = rk * cos;
  const f = (v) => v.toFixed(2);
  return (
    `M${f(xl)},${f(10 + off)} H${f(xr)} A${f(rk)},${f(rk)} 0 0 1 ${f(xr + dx)},${ty} A${f(rc)},${f(rc)} 0 0 1 ${f(xr + dx)},${by}` +
    ` A${f(rk)},${f(rk)} 0 0 1 ${f(xr)},${f(170 - off)} H${f(xl)} A${f(rk)},${f(rk)} 0 0 1 ${f(xl - dx)},${by}` +
    ` A${f(rc)},${f(rc)} 0 0 1 ${f(xl - dx)},${ty} A${f(rk)},${f(rk)} 0 0 1 ${f(xl)},${f(10 + off)} Z`
  );
}

const SHAPES = {
  tank: {
    w: 200,
    h: 300,
    outline: `<rect x="6" y="6" width="188" height="288" rx="22" ry="22"/>`,
    clip: `<rect x="13" y="13" width="174" height="274" rx="16" ry="16"/>`,
    clipD: "M29,13 H171 A16,16 0 0 1 187,29 V271 A16,16 0 0 1 171,287 H29 A16,16 0 0 1 13,271 V29 A16,16 0 0 1 29,13 Z",
    pile: [100, 6, 70],
    top: 13,
    bottom: 287,
  },
  cylinder: {
    w: 200,
    h: 300,
    outline: `<path d="M10,34 V266 A90,22 0 0 0 190,266 V34"/><ellipse cx="100" cy="34" rx="90" ry="22"/>`,
    clip: `<path d="M16,34 A84,17 0 0 1 184,34 V266 A84,17 0 0 1 16,266 Z"/>`,
    pile: [100, 12, 70],
    top: 17,
    bottom: 283,
  },
  round: {
    w: 200,
    h: 200,
    outline: `<circle cx="100" cy="100" r="94"/>`,
    clip: `<circle cx="100" cy="100" r="87"/>`,
    clipD: "M13,100 A87,87 0 1 1 187,100 A87,87 0 1 1 13,100 Z",
    pile: [100, 6, 34, (dx) => 94 - Math.sqrt(94 * 94 - dx * dx)],
    top: 13,
    bottom: 187,
    bubbleX: [0.32, 0.68],
    volume: (v) => solve(v, (x) => x * x * (3 - 2 * x)),
  },
  horizontal: {
    w: 300,
    h: 196,
    outline: `<path d="M44,10 H256 A34,80 0 0 1 256,170 H44 A34,80 0 0 1 44,10 Z"/><ellipse cx="256" cy="90" rx="34" ry="80"/><path d="M70,172 L62,192 H104 L96,172 Z M204,172 L196,192 H238 L230,172 Z"/>`,
    clip: `<path d="M44,16 H256 A28,74 0 0 1 256,164 H44 A28,74 0 0 1 44,16 Z"/>`,
    pile: [150, 10, 90],
    top: 16,
    bottom: 164,
    gloss: (w, h) => `<rect x="0" y="${h * 0.16}" width="${w}" height="${h * 0.06}" rx="${h * 0.03}"/>`,
    volume: (v) => solve(v, (x) => { const th = 2 * Math.acos(1 - 2 * x); return (th - Math.sin(th)) / (2 * Math.PI); }),
  },
  horizontal_dished: {
    w: 300,
    h: 196,
    outline: `<path d="${dishedPath(0)}"/><path d="M41,10 V170 M259,10 V170" stroke-width="1.5" opacity="0.6"/><path d="M70,172 L62,192 H104 L96,172 Z M204,172 L196,192 H238 L230,172 Z"/>`,
    clip: `<path d="${dishedPath(6)}"/>`,
    pile: [150, 10, 90],
    top: 16,
    bottom: 164,
    gloss: (w, h) => `<rect x="0" y="${h * 0.16}" width="${w}" height="${h * 0.06}" rx="${h * 0.03}"/>`,
    volume: (v, c) => {
      const f = dishedVolumeFn(c);
      return solve(v, f);
    },
  },
  bottle: {
    w: 200,
    h: 300,
    outline: `<path d="M74,6 H126 V44 Q126,60 142,70 Q186,96 186,140 V268 Q186,294 160,294 H40 Q14,294 14,268 V140 Q14,96 58,70 Q74,60 74,44 Z"/>`,
    clip: `<path d="M81,13 H119 V44 Q119,64 138,76 Q179,100 179,140 V268 Q179,287 160,287 H40 Q21,287 21,268 V140 Q21,100 62,76 Q81,64 81,44 Z"/>`,
    pile: [100, 6, 30],
    top: 13,
    bottom: 287,
    bubbleX: [0.42, 0.58],
  },
};

/** x of the inner container edge (left/right) at height y, found by probing the clip outline. Used by the scale and marker labels. */
function edgeX(s, y, side) {
  if (!s._p) {
    const d = s.clipD || /d="([^"]+)"/.exec(s.clip)[1];
    s._p = new Path2D(d);
    s._ctx = document.createElement("canvas").getContext("2d");
  }
  const mid = s.w / 2;
  if (side === "left") {
    for (let x = 0; x <= mid; x += 0.5) if (s._ctx.isPointInPath(s._p, x, y)) return x;
    return mid;
  }
  for (let x = s.w; x >= mid; x -= 0.5) if (s._ctx.isPointInPath(s._p, x, y)) return x;
  return mid;
}

const MARKER_STYLES = ["dashed", "solid", "dotted"];
const TREND_UNITS = ["sensor", "percent"];

const MIX_OK = typeof CSS !== "undefined" && CSS.supports && CSS.supports("color", "color-mix(in srgb, red 50%, white)");
const WAVE_STYLES = ["classic", "realistic", "realistic-performance"];

/** Invert a monotonic 0..1 → 0..1 function (fill height → volume fraction) by bisection. */
function solve(target, f) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

const DEFAULTS = {
  min: 0,
  max: 100,
  shape: "tank",
  color: "#2196f3",
  wave_speed: 1,
  wave_height: 6,
  height: 200,
  bubbles: true,
  wave_style: "classic", // classic | realistic | realistic-performance
  design: "", // "" (classic look) | calm | neon | glass
  glow: 0.8, // 0..1 outer glow (design: neon)
  shine: true, // light rays, caustics, rim light (design)
  tile: true, // card background and border derived from the liquid colour (design)
  show_name: true,
  show_value: true,
  display: "value", // value | percent | both
  value_position: "inside", // inside | below | custom
  extras_position: "below", // below | inside | beside | custom
  tank_align: "auto", // auto | left | center | right | custom
  tank_valign: "middle", // top | middle | bottom
};

const DESIGNS = ["calm", "neon", "glass"];
const VALUE_POS = ["inside", "below", "beside", "custom"];
const EXTRA_POS = ["below", "inside", "beside", "custom"];
const TANK_ALIGN = ["auto", "left", "center", "right", "custom"];
const TANK_VALIGN = ["top", "middle", "bottom"];
const GAP = 12; // px between the container and values next to it

/** Parse a size: 120, "120", "120px" -> {v:120}; "60%" -> {v:60, pct:true}; anything else -> null. */
const parseSize = (v) => {
  if (v === undefined || v === null || v === "") return null;
  const m = String(v).trim().match(/^(\d+(?:[.,]\d+)?)\s*(px|%)?$/i);
  if (!m) return null;
  const n = parseFloat(m[1].replace(",", "."));
  return n > 0 ? { v: n, pct: m[2] === "%" } : null;
};

/** Clamp a percentage (0..100) with a fallback. */
const pct = (v, fallback) => Math.max(0, Math.min(100, num(v, fallback)));

/** Normalize a thresholds list: keep valid entries, numbers as numbers, sorted ascending. */
const normThresholds = (list) =>
  Array.isArray(list)
    ? list
        .filter((th) => th && th.color !== undefined && Number.isFinite(num(th.value, NaN)))
        .map((th) => ({ value: num(th.value), color: String(th.color) }))
        .sort((a, b) => a.value - b.value)
    : [];

/** Color for a value from a base color and thresholds (last threshold <= value wins). */
const pickColor = (base, thresholds, value) => {
  let color = base;
  if (value !== null && value !== undefined) for (const th of thresholds) if (value >= th.value) color = th.color;
  return color;
};

const t = (hass, key) => {
  const lang = (hass && (hass.locale?.language || hass.language)) || navigator.language || "en";
  const de = String(lang).toLowerCase().startsWith("de");
  return (de ? I18N.de : I18N.en)[key] ?? I18N.en[key] ?? key;
};

const I18N = {
  en: {
    unavailable: "unavailable",
    entity: "Entity",
    attribute: "Attribute (optional)",
    name: "Name",
    min: "Minimum",
    max: "Maximum",
    unit: "Unit (optional)",
    decimals: "Decimal places",
    shape: "Container shape",
    color: "Liquid color (CSS, e.g. #2196f3 or var(--primary-color))",
    wave_speed: "Wave speed (0 = still)",
    wave_height: "Wave height",
    height: "Card height (px)",
    bubbles: "Bubbles",
    wave_style: "Wave style",
    design: "Design",
    none: "None (classic look)",
    calm: "Calm",
    neon: "Neon",
    glass: "Glass 3D",
    glow: "Glow strength",
    shine: "Light effects (rays, reflections, rim)",
    tile: "Tint card background from the liquid color",
    classic: "Classic",
    realistic: "Realistic",
    "realistic-performance": "Realistic (light on CPU)",
    show_name: "Show name",
    show_value: "Show value",
    display: "Value display",
    value_position: "Value position",
    thresholds: "Color thresholds",
    thresholds_hint: "From this value on, the liquid takes this color.",
    add_threshold: "Add threshold",
    from: "From",
    tank: "Tank",
    cylinder: "Cylinder",
    round: "Round",
    bottle: "Bottle",
    horizontal: "Horizontal cylinder",
    horizontal_dished: "Horizontal tank with dished ends",
    tank_diameter: "Tank diameter (for fill by volume)",
    tank_length: "Tank length incl. heads (same unit)",
    by_volume: "Fill by volume (round / horizontal)",
    value: "Value",
    percent: "Percent",
    both: "Value + percent",
    inside: "Inside the container",
    below: "Below the container",
    extras: "Additional values",
    extras_hint: "Show more sensors on the card, e.g. temperature, conductivity, pH.",
    add_extra: "Add value",
    extra: "Value",
    icon: "Icon (optional)",
    color_by: "Liquid color follows this value",
    extra_thresholds_hint: "Colors the icon from this value on, and the liquid if the switch above is on.",
    extras_position: "Additional values position",
    custom: "Free position",
    value_x: "Value: horizontal position (%)",
    value_y: "Value: vertical position (%)",
    value_size: "Value: font size (px, empty = automatic)",
    extras_x: "Additional values: horizontal position (%)",
    extras_y: "Additional values: vertical position (%)",
    beside: "Next to the container",
    tank_width: "Container width (px or %, empty = automatic)",
    tank_height: "Container height (px or %, empty = automatic)",
    tank_align: "Container: horizontal alignment",
    tank_valign: "Container: vertical alignment",
    tank_stretch: "Stretch container (ignore proportions)",
    tank_x: "Container: horizontal position (%)",
    tank_y: "Container: vertical position (%)",
    auto: "Automatic",
    left: "Left",
    center: "Center",
    right: "Right",
    top: "Top",
    middle: "Middle",
    bottom: "Bottom",
    f_design: "Design",
    f_extras: "Additional values",
    f_markers: "Markers (lines at values)",
    f_alert: "Alert",
    f_scale: "Scale",
    f_trend: "Trend",
    f_snow: "Snow (winter effect)",
    snow_hint: "Light snowflakes drift over the card. Pure decoration, off by default.",
    snow_count: "Number of flakes",
    snow_speed: "Speed",
    snow_size: "Flake size",
    snow_color: "Flake color",
    snow_pile: "Snow cap on the container",
    advanced: "Advanced",
    markers_hint: "Draw lines at fixed values or at a second sensor, e.g. a minimum level or a setpoint.",
    add_marker: "Add marker",
    marker: "Marker",
    label: "Label",
    kind: "Line at",
    kind_value: "Fixed value",
    kind_percent: "Percent of the range",
    kind_entity: "Value of another sensor",
    percent: "Percent",
    line_color: "Line color (CSS, optional)",
    style: "Line style",
    dashed: "Dashed",
    solid: "Solid",
    dotted: "Dotted",
    alert_below: "Alert when below",
    alert_above: "Alert when above",
    alert_percent: "Limits are percent of the range",
    alert_color: "Alert color (CSS, optional)",
    alert_icon: "Show warning icon",
    alert_hint: "Pulsing border when the value is below or above a limit.",
    alert_title: "Alert",
    scale_hint: "Tick marks and numbers inside the container, as measured values (sensor unit) or in percent.",
    scale_unit: "Scale shows",
    unit_value: "Measured value (sensor unit)",
    unit_percent: "Percent",
    scale_step: "Tick every … (in the chosen unit, empty = automatic)",
    scale_values: "Ticks at these values (comma separated, in the chosen unit)",
    alert_line: "Show the limit as a line in the container",
    alert_at: "Alert at",
    alert_now: "now",
    alert_active: "ALERT ACTIVE",
    alert_inactive: "no alert",
    alert_nodata: "no value yet",
    scale_numbers: "Show numbers",
    scale_side: "Side",
    trend_hint: "Shows how much the value changed over a period, from the Home Assistant history.",
    trend_period: "Period",
    trend_unit: "Show change as",
    trend_sensor: "Sensor unit",
    trend_percent: "Percent of the range",
    h1: "1 hour",
    h6: "6 hours",
    h24: "24 hours",
    d7: "7 days",
    unit_h: "h",
    unit_d: "d",
    unit_m: "min",
    adv_values: "Texts and values",
    adv_size: "Size and position of the container",
    adv_waves: "Waves and animation",
  },
  de: {
    unavailable: "nicht verfügbar",
    entity: "Entität",
    attribute: "Attribut (optional)",
    name: "Name",
    min: "Minimum",
    max: "Maximum",
    unit: "Einheit (optional)",
    decimals: "Nachkommastellen",
    shape: "Behälterform",
    color: "Flüssigkeitsfarbe (CSS, z. B. #2196f3 oder var(--primary-color))",
    wave_speed: "Wellengeschwindigkeit (0 = ruhig)",
    wave_height: "Wellenhöhe",
    height: "Kartenhöhe (px)",
    bubbles: "Luftblasen",
    wave_style: "Wellen-Stil",
    design: "Design",
    none: "Keins (klassischer Look)",
    calm: "Ruhig",
    neon: "Neon",
    glass: "Glas 3D",
    glow: "Stärke des Leuchtens",
    shine: "Lichteffekte (Strahlen, Reflexe, Glanzkante)",
    tile: "Kartenhintergrund aus der Flüssigkeitsfarbe tönen",
    classic: "Klassisch",
    realistic: "Realistisch",
    "realistic-performance": "Realistisch (sparsam)",
    show_name: "Name anzeigen",
    show_value: "Wert anzeigen",
    display: "Wertanzeige",
    value_position: "Position des Werts",
    thresholds: "Farbschwellen",
    thresholds_hint: "Ab diesem Wert bekommt die Flüssigkeit diese Farbe.",
    add_threshold: "Schwelle hinzufügen",
    from: "Ab",
    tank: "Tank",
    cylinder: "Zylinder",
    round: "Rund",
    bottle: "Flasche",
    horizontal: "Liegender Zylinder",
    horizontal_dished: "Liegender Tank mit Klöpperboden",
    tank_diameter: "Behälter-Durchmesser (für Füllen nach Volumen)",
    tank_length: "Behälter-Länge inkl. Böden (gleiche Einheit)",
    by_volume: "Nach Volumen füllen (rund / liegend)",
    value: "Wert",
    percent: "Prozent",
    both: "Wert + Prozent",
    inside: "Im Behälter",
    below: "Unter dem Behälter",
    extras: "Zusatzwerte",
    extras_hint: "Weitere Sensoren auf der Karte zeigen, z. B. Temperatur, Leitwert, pH.",
    add_extra: "Wert hinzufügen",
    extra: "Wert",
    icon: "Symbol (optional)",
    color_by: "Flüssigkeitsfarbe richtet sich nach diesem Wert",
    extra_thresholds_hint: "Färbt ab diesem Wert das Symbol, und die Flüssigkeit, wenn der Schalter oben an ist.",
    extras_position: "Position der Zusatzwerte",
    custom: "Frei positionieren",
    value_x: "Wert: Position waagerecht (%)",
    value_y: "Wert: Position senkrecht (%)",
    value_size: "Wert: Schriftgröße (px, leer = automatisch)",
    extras_x: "Zusatzwerte: Position waagerecht (%)",
    extras_y: "Zusatzwerte: Position senkrecht (%)",
    beside: "Neben dem Behälter",
    tank_width: "Behälter: Breite (px oder %, leer = automatisch)",
    tank_height: "Behälter: Höhe (px oder %, leer = automatisch)",
    tank_align: "Behälter: waagerecht ausrichten",
    tank_valign: "Behälter: senkrecht ausrichten",
    tank_stretch: "Behälter strecken (Proportionen ignorieren)",
    tank_x: "Behälter: Position waagerecht (%)",
    tank_y: "Behälter: Position senkrecht (%)",
    auto: "Automatisch",
    left: "Links",
    center: "Mitte",
    right: "Rechts",
    top: "Oben",
    middle: "Mitte",
    bottom: "Unten",
    f_design: "Design",
    f_extras: "Zusatzwerte",
    f_markers: "Markierungen (Linien bei Werten)",
    f_alert: "Alarm",
    f_scale: "Skala",
    f_trend: "Trend",
    f_snow: "Schnee (Winter-Effekt)",
    snow_hint: "Zarte Schneeflocken rieseln über die Karte. Reine Dekoration, standardmäßig aus.",
    snow_count: "Anzahl Flocken",
    snow_speed: "Geschwindigkeit",
    snow_size: "Flockengröße",
    snow_color: "Flockenfarbe",
    snow_pile: "Schneehaube auf dem Behälter",
    advanced: "Erweitert",
    markers_hint: "Linien bei festen Werten oder bei einem zweiten Sensor zeichnen, z. B. Mindestfüllstand oder Sollwert.",
    add_marker: "Markierung hinzufügen",
    marker: "Markierung",
    label: "Beschriftung",
    kind: "Linie bei",
    kind_value: "Festem Wert",
    kind_percent: "Prozent des Bereichs",
    kind_entity: "Wert eines anderen Sensors",
    percent: "Prozent",
    line_color: "Linienfarbe (CSS, optional)",
    style: "Linienstil",
    dashed: "Gestrichelt",
    solid: "Durchgezogen",
    dotted: "Gepunktet",
    alert_below: "Alarm, wenn unter",
    alert_above: "Alarm, wenn über",
    alert_percent: "Grenzen sind Prozent des Bereichs",
    alert_color: "Alarmfarbe (CSS, optional)",
    alert_icon: "Warnsymbol anzeigen",
    alert_hint: "Pulsierender Rand, wenn der Wert unter oder über einer Grenze liegt.",
    alert_title: "Alarm",
    scale_hint: "Teilstriche und Zahlen im Behälter, als Messwert (Sensor-Einheit) oder in Prozent.",
    scale_unit: "Skala zeigt",
    unit_value: "Messwert (Sensor-Einheit)",
    unit_percent: "Prozent",
    scale_step: "Strich alle … (in der gewählten Einheit, leer = automatisch)",
    scale_values: "Striche bei diesen Werten (Komma getrennt, in der gewählten Einheit)",
    alert_line: "Grenze als Linie im Behälter zeigen",
    alert_at: "Alarm bei",
    alert_now: "aktuell",
    alert_active: "ALARM AKTIV",
    alert_inactive: "kein Alarm",
    alert_nodata: "noch kein Wert",
    scale_numbers: "Zahlen anzeigen",
    scale_side: "Seite",
    trend_hint: "Zeigt, wie stark sich der Wert in einem Zeitraum verändert hat (aus dem Verlauf von Home Assistant).",
    trend_period: "Zeitraum",
    trend_unit: "Änderung anzeigen als",
    trend_sensor: "Sensor-Einheit",
    trend_percent: "Prozent des Bereichs",
    h1: "1 Stunde",
    h6: "6 Stunden",
    h24: "24 Stunden",
    d7: "7 Tage",
    unit_h: "h",
    unit_d: "T",
    unit_m: "min",
    adv_values: "Texte und Werte",
    adv_size: "Größe und Position des Behälters",
    adv_waves: "Wellen und Animation",
  },
};

for (const [lang, [src, ent, mode, nb, en]] of Object.entries({ en: [I18N.en, " – entity", " – source", "Number", "Entity"], de: [I18N.de, " – Entität", " – Quelle", "Zahl", "Entität"] })) {
  src.mode_number = nb;
  src.mode_entity = en;
  for (const f of ["min", "max", "alert_below", "alert_above"]) {
    src[f + "_mode"] = src[f] + mode;
    src[f + "_entity"] = src[f] + ent;
    src[f + "_attribute"] = src.attribute;
  }
}

const num = (v, fallback) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
};

/** A limit may be a number or a reference to an entity: {entity, attribute?} (or just "sensor.x"). */
const refOf = (v) => {
  if (v && typeof v === "object" && !Array.isArray(v) && v.entity !== undefined) return { entity: String(v.entity || ""), attribute: v.attribute ? String(v.attribute) : undefined };
  if (typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/i.test(v.trim())) return { entity: v.trim(), attribute: undefined };
  return null;
};
/** Resolve such a limit to a number (null/fallback when the entity is unknown or not numeric). */
const resolveNum = (v, hass, fallback) => {
  const r = refOf(v);
  if (!r) return num(v, fallback);
  const so = hass && hass.states ? hass.states[r.entity] : undefined;
  if (!so) return fallback;
  return num(r.attribute ? so.attributes[r.attribute] : so.state, fallback);
};

const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Convert any CSS color (hex, name, rgb(), var(--x)) to #rrggbb for <input type=color>. */
function toHex(color, el) {
  let c = String(color || "").trim();
  const m = c.match(/^var\((--[^,)]+)/);
  if (m) c = getComputedStyle(el || document.documentElement).getPropertyValue(m[1]).trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(c)) return "#" + [...c.slice(1)].map((x) => x + x).join("").toLowerCase();
  try {
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.fillStyle = "#000001";
    ctx.fillStyle = c;
    const out = ctx.fillStyle;
    if (out !== "#000001" && /^#[0-9a-f]{6}$/i.test(out)) return out;
    const rgb = out.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (rgb) return "#" + rgb.slice(1, 4).map((n) => (+n).toString(16).padStart(2, "0")).join("");
  } catch (e) {
    /* ignore */
  }
  return null;
}

/** Build a seamless sine wave path two viewBox widths wide, filled down to `depth`. */
function wavePath(width, amplitude, waves, depth, phase = 0, open = false) {
  const len = width * 2;
  const wl = width / waves;
  const step = 4;
  let d = `M0,${(amplitude * Math.sin(phase)).toFixed(2)}`;
  for (let x = step; x <= len; x += step) {
    const y = amplitude * Math.sin((x / wl) * Math.PI * 2 + phase);
    d += ` L${x},${y.toFixed(2)}`;
  }
  if (open) return d;
  d += ` L${len},${depth} L0,${depth} Z`;
  return d;
}

/* ------------------------------------------------------------------ *
 * Optional design layer (design: calm | neon | glass). Everything is derived from the
 * liquid colour (--wtc-c). Without `design` none of this code runs.
 * ------------------------------------------------------------------ */
function designFx(c, s, id) {
  const glass = c.design === "glass";
  const o = (a) => `stop-opacity="${a}"`;
  const defs = `
    <linearGradient id="depth-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0.3" stop-color="#000" ${o(0)}/><stop offset="1" stop-color="#000" ${o(glass ? 0.42 : 0.34)}/></linearGradient>
    <linearGradient id="cyl-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" ${o(0.5)}/><stop offset="0.2" stop-color="#000" ${o(0.06)}/><stop offset="0.36" stop-color="#fff" ${o(0.13)}/><stop offset="0.55" stop-color="#fff" ${o(0)}/><stop offset="0.82" stop-color="#000" ${o(0.1)}/><stop offset="1" stop-color="#000" ${o(0.5)}/></linearGradient>
    <linearGradient id="streak-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" ${o(0.6)}/><stop offset="1" stop-color="#fff" ${o(0.05)}/></linearGradient>
    <linearGradient id="rim-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${s.w}" y2="${s.h}"><stop offset="0" stop-color="#fff" ${o(0.95)}/><stop offset="0.35" stop-color="#fff" ${o(0.12)}/><stop offset="0.65" stop-color="#fff" ${o(0)}/><stop offset="1" stop-color="#fff" ${o(0.5)}/></linearGradient>
    <linearGradient id="ray-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" ${o(0.34)}/><stop offset="1" stop-color="#fff" ${o(0)}/></linearGradient>
    <filter id="blur-${id}" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="5"/></filter>`;
  // inside the moving liquid group: light rays and caustic blobs that travel with the surface
  const rd = Math.min(s.h * 0.55, 150);
  const rays = [0.2, 0.46, 0.72]
    .map((f, i) => {
      const x = s.w * f;
      return `<polygon class="ray r${i}" points="${x},0 ${x + s.w * 0.07},0 ${x + s.w * 0.17},${rd} ${x - s.w * 0.02},${rd}" fill="url(#ray-${id})"/>`;
    })
    .join("");
  const blobs = [[0.28, 16, 0.2], [0.62, 30, 0.17], [0.46, 52, 0.14], [0.8, 44, 0.12], [0.16, 66, 0.1]]
    .map(([f, y, w], i) => `<ellipse class="caus k${i % 3}" cx="${(s.w * f).toFixed(0)}" cy="${y}" rx="${(s.w * w).toFixed(0)}" ry="${(s.w * w * 0.24).toFixed(0)}"/>`)
    .join("");
  const level = c.shine ? `<g class="fx">${rays}${blobs}</g>` : "";
  const top =
    `<g clip-path="url(#clip-${id})" class="fx fxtop"><rect width="${s.w}" height="${s.h}" fill="url(#cyl-${id})"/><rect width="${s.w}" height="${s.h}" fill="url(#depth-${id})"/><g class="inner" filter="url(#blur-${id})">${s.outline}</g></g>` +
    (c.shine ? `<g class="fx rim">${s.outline}</g>` : "");
  return { defs, level, top };
}

function designCss(c, id) {
  const d = c.design;
  const g = c.glow;
  const gl = (4 + 14 * g) * Math.min(1, (c.height || 200) / 170); // glow radius in px, smaller for small containers
  const cm = (p, o = "transparent") => (MIX_OK ? `color-mix(in srgb, var(--wtc-c) ${p}%, ${o})` : o === "transparent" ? "transparent" : o);
  const base = "var(--card-background-color, #1c1c1c)";
  let css = `
        ha-card { overflow: visible; }
        ha-card.d-calm, ha-card.d-neon, ha-card.d-glass { padding: 14px 10px 16px; border-radius: 18px; }
        ha-card.notile { background: none !important; border: none !important; box-shadow: none !important; backdrop-filter: none !important; padding: 6px; }
        .name { text-align: center; font-size: 0.72em; letter-spacing: 0.1em; text-transform: uppercase; font-weight: 700; color: var(--wtc-c); margin-bottom: 6px; }
        .value { font-weight: 700; letter-spacing: -0.02em; font-size: clamp(1.3em, 17cqi, 2.2em); }
        .value small { font-size: 0.42em; font-weight: 500; opacity: 0.8; margin-left: 3px; letter-spacing: 0; }
        .fx, .fxtop { pointer-events: none; }
        ha-card.notile .vessel::after { display: none; }
        .inner * { fill: none; stroke-width: 14; }
        .rim * { fill: none; stroke: url(#rim-${id}); stroke-width: 2.2; stroke-linecap: round; }
        .ray { opacity: 0.4; transform-box: fill-box; transform-origin: top center; animation: wtc-ray 6s ease-in-out infinite; }
        .ray.r1 { animation-duration: 7.5s; animation-delay: -2s; } .ray.r2 { animation-duration: 5.2s; animation-delay: -4s; }
        .caus { fill: #fff; opacity: 0.12; animation: wtc-caus 7s ease-in-out infinite alternate; }
        .caus.k1 { animation-duration: 9s; animation-delay: -3s; } .caus.k2 { animation-duration: 6s; animation-delay: -5s; }
        .still .ray, .still .caus { animation-play-state: paused; }
        @keyframes wtc-ray { 0%,100% { opacity: 0.18; transform: skewX(-7deg); } 50% { opacity: 0.6; transform: skewX(7deg); } }
        @keyframes wtc-caus { from { transform: translateX(-14px) scaleX(0.85); opacity: 0.06; } to { transform: translateX(14px) scaleX(1.15); opacity: 0.2; } }
        .d-neon .bubble, .d-glass .bubble, .d-calm .bubble { fill: rgba(255,255,255,0.22); stroke: rgba(255,255,255,0.9); stroke-width: 0.9; }
        @media (prefers-reduced-motion: reduce) { .ray, .caus, svg { animation: none !important; } }`;
  if (d === "calm")
    css += `
        ha-card.d-calm { background: linear-gradient(165deg, ${cm(12, base)} 0%, ${base} 80%); border: 1px solid ${cm(22)}; box-shadow: 0 6px 18px rgba(0,0,0,.3); }
        .d-calm .glass { stroke: ${cm(45)}; fill: ${cm(5)}; stroke-width: 2.5; }
        .d-calm .inner * { stroke: #000; opacity: .4; }
        .d-calm .gloss { opacity: .1; }`;
  if (d === "neon")
    css += `
        ha-card.d-neon { background: radial-gradient(130% 70% at 50% 108%, ${cm(30, base)} 0%, transparent 70%), linear-gradient(165deg, ${cm(9, base)}, ${base}); border: 1px solid ${cm(50)}; box-shadow: 0 0 ${gl * 1.4}px ${cm(24)}, inset 0 1px 0 rgba(255,255,255,.08), inset 0 0 22px ${cm(10)}; }
        .d-neon svg { filter: drop-shadow(0 0 ${gl * 0.5}px ${cm(55)}) drop-shadow(0 0 ${gl * 1.4}px ${cm(24)}); ${g > 0 ? "animation: wtc-breathe 4.5s ease-in-out infinite;" : ""} }
        @keyframes wtc-breathe {
          0%,100% { filter: drop-shadow(0 0 ${gl * 0.5}px ${cm(55)}) drop-shadow(0 0 ${gl * 1.4}px ${cm(24)}); }
          50% { filter: drop-shadow(0 0 ${gl * 0.9}px ${cm(75)}) drop-shadow(0 0 ${gl * 2}px ${cm(36)}); } }
        .d-neon .glass { stroke: ${cm(85, "#fff")}; stroke-width: 2.6; fill: ${cm(7)}; }
        .d-neon .liquid { filter: saturate(1.3) brightness(1.08); }
        .d-neon .inner * { stroke: var(--wtc-c); opacity: .5; }
        .d-neon .gloss { opacity: .1; }
        .d-neon .vessel::after { content: ""; position: absolute; left: 12%; right: 12%; bottom: -10px; height: 14px; background: radial-gradient(closest-side, ${cm(55)}, transparent); filter: blur(3px); pointer-events: none; }
        ha-card.lt.d-neon { box-shadow: 0 2px 10px ${cm(25)}, inset 0 0 18px ${cm(8)}; }
        .lt.d-neon svg { filter: none; animation: none; }
        .lt.d-neon .vessel::after { display: none; }`;
  if (d === "glass")
    css += `
        ha-card.d-glass { background: linear-gradient(160deg, ${cm(16, "rgba(255,255,255,.11)")} 0%, ${cm(4, "rgba(255,255,255,.02)")} 100%); border: 1px solid rgba(255,255,255,.16); box-shadow: 0 14px 30px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.24), inset 0 -14px 26px ${cm(12)}; backdrop-filter: blur(12px); }
        .d-glass .glass { fill: rgba(255,255,255,.06); stroke: rgba(255,255,255,.55); stroke-width: 3.6; }
        .d-glass .inner * { stroke: #000; opacity: .55; }
        .d-glass .gloss { fill: url(#streak-${id}); opacity: 1; }
        .d-glass .liquid { filter: saturate(1.15); }
        .d-glass .name { color: ${cm(72, "#fff")}; text-shadow: 0 1px 6px rgba(0,0,0,.35); }
        .d-glass .vessel::after { content: ""; position: absolute; left: 14%; right: 14%; bottom: -9px; height: 12px; background: radial-gradient(closest-side, rgba(0,0,0,.6), transparent); filter: blur(2px); pointer-events: none; }
        ha-card.lt.d-glass { background: linear-gradient(160deg, ${cm(14, "rgba(255,255,255,.7)")} 0%, ${cm(4, "rgba(255,255,255,.4)")} 100%); border: 1px solid rgba(0,0,0,.1); box-shadow: 0 6px 18px rgba(0,0,0,.14), inset 0 1px 0 rgba(255,255,255,.8); }
        .lt.d-glass .glass { fill: rgba(255,255,255,.35); stroke: rgba(0,0,0,.3); }
        .lt.d-glass .vessel::after { background: radial-gradient(closest-side, rgba(0,0,0,.25), transparent); }
        .lt.d-glass .name { color: ${MIX_OK ? "color-mix(in srgb, var(--wtc-c) 38%, var(--primary-text-color))" : "var(--primary-text-color)"}; text-shadow: none; }
        .lt.d-glass .chip { background: rgba(255,255,255,.8); }
        .lt.d-glass .trend, .lt.d-glass .sub { color: var(--primary-text-color); opacity: .85; }`;
  // light themes (dark text): soften the dark-theme effects
  css += `
        ha-card.lt .inner * { opacity: .25; }
        ha-card.lt.d-calm { box-shadow: 0 2px 10px rgba(0,0,0,.1); }`;
  return css;
}

class WaveTankCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._uid = Math.random().toString(36).slice(2, 9);
    this._config = null;
    this._hass = null;
    this._lastKey = null;
  }

  /* ---------- Home Assistant card API ---------- */

  static getConfigElement() {
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig(hass) {
    const states = hass ? Object.values(hass.states) : [];
    const pick =
      states.find((s) => s.entity_id.startsWith("sensor.") && s.attributes.unit_of_measurement === "%") ||
      states.find((s) => /^(sensor|input_number|number)\./.test(s.entity_id) && !isNaN(parseFloat(s.state)));
    return { entity: pick ? pick.entity_id : "" };
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    if (config.shape && !SHAPES[config.shape]) {
      throw new Error(`Unknown shape "${config.shape}". Use: ${Object.keys(SHAPES).join(", ")}`);
    }
    if (config.wave_style && !WAVE_STYLES.includes(config.wave_style)) {
      throw new Error(`Unknown wave_style "${config.wave_style}". Use: ${WAVE_STYLES.join(", ")}`);
    }
    const cfg = { ...DEFAULTS, ...config };
    cfg._minRef = refOf(cfg.min);
    cfg._maxRef = refOf(cfg.max);
    cfg.min = cfg._minRef ? 0 : num(cfg.min, 0);
    cfg.max = cfg._maxRef ? 100 : num(cfg.max, 100);
    if (cfg.max === cfg.min) cfg.max = cfg.min + 1;
    cfg._limRefs = !!(cfg._minRef || cfg._maxRef);
    cfg.wave_speed = Math.max(0, num(cfg.wave_speed, 1));
    cfg.wave_height = Math.max(0, Math.min(30, num(cfg.wave_height, 6)));
    cfg.height = Math.max(60, num(cfg.height, 200));
    cfg.thresholds = normThresholds(cfg.thresholds);
    if (!EXTRA_POS.includes(cfg.extras_position)) cfg.extras_position = "below";
    if (!VALUE_POS.includes(cfg.value_position)) cfg.value_position = "inside";
    cfg.value_x = pct(cfg.value_x, 50);
    cfg.value_y = pct(cfg.value_y, 50);
    cfg.value_size = num(cfg.value_size, null);
    if (cfg.value_size !== null) cfg.value_size = Math.max(8, Math.min(200, cfg.value_size));
    cfg.extras_x = pct(cfg.extras_x, 50);
    cfg.extras_y = pct(cfg.extras_y, 100);
    if (!TANK_ALIGN.includes(cfg.tank_align)) cfg.tank_align = "auto";
    if (!TANK_VALIGN.includes(cfg.tank_valign)) cfg.tank_valign = "middle";
    cfg.tank_x = pct(cfg.tank_x, 50);
    cfg.tank_y = pct(cfg.tank_y, 50);
    cfg.tank_stretch = cfg.tank_stretch === true || cfg.tank_stretch === "true";
    if (!DESIGNS.includes(cfg.design)) cfg.design = "";
    cfg.glow = Math.max(0, Math.min(1, num(cfg.glow, 0.8)));
    cfg.shine = cfg.shine !== false && cfg.shine !== "false";
    cfg.tile = cfg.tile !== false && cfg.tile !== "false";
    cfg._markers = (Array.isArray(cfg.markers) ? cfg.markers : [])
      .filter((m) => m && typeof m === "object" && (m.entity || Number.isFinite(num(m.value, NaN)) || Number.isFinite(num(m.percent, NaN))))
      .map((m) => ({ ...m, style: MARKER_STYLES.includes(m.style) ? m.style : "dashed" }));
    const al = cfg.alert && typeof cfg.alert === "object" ? cfg.alert : null;
    const bRef = al ? refOf(al.below) : null;
    const aRef = al ? refOf(al.above) : null;
    cfg._alert =
      al && (bRef || aRef || Number.isFinite(num(al.below, NaN)) || Number.isFinite(num(al.above, NaN)))
        ? { _bRef: bRef, _aRef: aRef, below: bRef ? null : num(al.below, null), above: aRef ? null : num(al.above, null), percent: al.percent === true || al.percent === "true", color: al.color || "var(--error-color, #f44336)", icon: al.icon !== false && al.icon !== "false", line: al.line !== false && al.line !== "false" }
        : null;
    const sc = cfg.scale === true ? {} : cfg.scale && typeof cfg.scale === "object" ? cfg.scale : null;
    cfg._scale = sc
      ? {
          values: (Array.isArray(sc.values) ? sc.values : typeof sc.values === "string" ? sc.values.split(/[;,]/) : []).map((v) => num(v, NaN)).filter(Number.isFinite),
          step: num(sc.step, 0) > 0 ? num(sc.step, 0) : 0,
          unit: sc.unit === "percent" || sc.unit === "value" ? sc.unit : undefined,
          numbers: sc.numbers !== false && sc.numbers !== "false",
          side: sc.side === "left" ? "left" : "right",
        }
      : null;
    const tr = cfg.trend === true ? {} : typeof cfg.trend === "string" ? { period: cfg.trend } : cfg.trend && typeof cfg.trend === "object" ? cfg.trend : null;
    if (tr) {
      const m = String(tr.period || "24h").trim().match(/^(\d+(?:\.\d+)?)\s*(m|min|h|d)$/i);
      const n = m ? parseFloat(m[1]) : 24;
      const u = m ? m[2].toLowerCase() : "h";
      const unit = u === "d" ? "d" : u === "h" ? "h" : "m";
      cfg._trend = { n, unit, ms: n * (unit === "d" ? 864e5 : unit === "h" ? 36e5 : 6e4), percent: tr.unit === "percent" };
    } else cfg._trend = null;
    const sn = cfg.snow === true ? {} : cfg.snow && typeof cfg.snow === "object" ? cfg.snow : null;
    cfg._snow = sn
      ? {
          count: Math.max(1, Math.min(150, Math.round(num(sn.count, 30)))),
          speed: Math.max(0.2, Math.min(5, num(sn.speed, 1))),
          size: Math.max(0.3, Math.min(4, num(sn.size, 1))),
          color: typeof sn.color === "string" && sn.color ? sn.color : "#ffffff",
          pile: sn.pile !== false && sn.pile !== "false",
        }
      : null;
    this._trendState = null;
    this._limKey = "";
    cfg._tw = parseSize(cfg.tank_width);
    cfg._th = parseSize(cfg.tank_height);
    cfg.extras = (Array.isArray(cfg.extras) ? cfg.extras : [])
      .map((e) => (typeof e === "string" ? { entity: e } : e))
      .filter((e) => e && typeof e === "object" && e.entity)
      .map((e) => ({ ...e, thresholds: normThresholds(e.thresholds) }));
    this._colorExtra = cfg.extras.find((e) => e.color_by === true || e.color_by === "true") || null;
    cfg._marks = cfg._markers.length > 0 || !!cfg._scale || !!(cfg._alert && cfg._alert.line);
    cfg._beside = (cfg.show_value && cfg.value_position === "beside") || (cfg.extras.length > 0 && cfg.extras_position === "beside");
    // Layout engine only when something differs from the classic centred, auto-sized container,
    // so existing configurations render exactly as before.
    cfg._layout =
      cfg._beside || cfg._tw || cfg._th || cfg.tank_stretch ||
      ["left", "right", "custom"].includes(cfg.tank_align) || (cfg.tank_align !== "custom" && cfg.tank_valign !== "middle");
    this._config = cfg;
    this._build();
    this._lastKey = null;
    if (this._hass) this._update();
  }

  set hass(hass) {
    if (this._config?.design && hass?.themes?.darkMode !== this._dm) this._themeDirty = true;
    this._hass = hass;
    if (this._themeDirty) {
      this._themeDirty = false;
      this._syncTheme();
    }
    this._update();
    this._trendTick();
  }

  get hass() {
    return this._hass;
  }

  _extraRows() {
    const c = this._config;
    return c?.extras?.length && c.extras_position === "below" ? Math.ceil(c.extras.length / 3) : 0;
  }

  getCardSize() {
    return Math.max(2, Math.round((this._config?.height ?? 200) / 50) + 1) + this._extraRows();
  }

  getGridOptions() {
    return { rows: Math.max(3, Math.round((this._config?.height ?? 200) / 56) + 1) + this._extraRows(), columns: 6, min_rows: 2, min_columns: 3 };
  }

  /* ---------- Rendering ---------- */

  connectedCallback() {
    this._connected = true;
    this._syncTheme();
    if (!this._io && "IntersectionObserver" in window) {
      this._io = new IntersectionObserver((entries) => {
        this._visible = entries.some((e) => e.isIntersecting);
        this._syncLoop();
        this._trendTick();
      });
      this._io.observe(this);
    }
    this._syncLoop();
    this._observe();
    this._trendTick();
  }

  disconnectedCallback() {
    this._connected = false;
    if (this._io) {
      this._io.disconnect();
      this._io = null;
    }
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    this._visible = undefined;
    this._syncLoop();
  }

  /** Falling snowflakes over the whole card (pure CSS, deterministic positions). */
  _snowHtml(sn) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    let out = `<div class="snow" style="--wtc-snow:${escapeHtml(sn.color)}">`;
    for (let i = 0; i < sn.count; i++) {
      const size = (2 + rnd() * 3.5) * sn.size;
      const dur = (6 + rnd() * 7) / sn.speed;
      const delay = -rnd() * dur;
      out += `<i style="--x:${(rnd() * 100).toFixed(1)}%;--s:${size.toFixed(1)}px;--d:${dur.toFixed(1)}s;--w:${delay.toFixed(1)}s;--o:${(0.5 + rnd() * 0.5).toFixed(2)};--sw:${(4 + rnd() * 10).toFixed(1)}px"></i>`;
    }
    return out + "</div>";
  }

  /** A snow cap that slowly grows on top of the container (drawn above the rim, outside the viewBox). */
  _pileSvg(s, sn) {
    const [cx, y, mw, curve] = s.pile || [s.w / 2, 6, s.w * 0.35];
    const bo = (dx) => (curve ? curve(dx) : 0); // the base follows a curved rim (round container)
    const mh = Math.min(Math.round(s.h * 0.1), mw * 0.55); // at most ~10 % of the container height
    const by = y + 2;
    const k = (n) => n.toFixed(1);
    const N = 36;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const dx = -mw + 2 * mw * u;
      const prof = Math.pow(Math.sin(Math.PI * u), 0.75) * (1 + 0.1 * Math.sin(u * Math.PI * 6 + 0.8) * Math.sin(Math.PI * u));
      pts.push([cx + dx, by + bo(dx), by + bo(dx) - mh * prof]);
    }
    let d = `M${k(pts[0][0])},${k(pts[0][1])}`;
    for (const [x, , yt] of pts.slice(1)) d += ` L${k(x)},${k(yt)}`;
    for (const [x, yb] of pts.slice().reverse().slice(1)) d += ` L${k(x)},${k(yb)}`;
    d += " Z";
    return `<g class="pile" fill="${escapeHtml(sn.color)}" stroke="rgba(140,170,210,0.8)" stroke-width="0.8" stroke-linejoin="round"><path d="${d}"/></g>`;
  }

  _build() {
    const c = this._config;
    const s = SHAPES[c.shape];
    const id = this._uid;
    const A = c.wave_height;
    const style = c.wave_style;
    const real = style !== "classic";
    const js = style === "realistic"; // frame-by-frame engine
    const depth = s.h * 2;
    const dur = c.wave_speed > 0 ? 4 / c.wave_speed : 0;
    const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._animated = js && dur > 0 && !reduced;
    const [bx0, bx1] = s.bubbleX || [0.18, 0.82];

    // Wave paths. classic / realistic-performance: periodic paths scrolled by CSS.
    // realistic: rewritten every frame by _frame().
    let waves;
    if (!real) {
      waves = `<path class="wave back" d="${wavePath(s.w, A * 0.8, 2, depth, Math.PI * 0.6)}"/>
               <path class="wave front" d="${wavePath(s.w, A, 2, depth)}" fill="url(#grad-${id})"/>`;
    } else {
      const front = js ? "" : wavePath(s.w, A, 2, depth);
      const line = js ? "" : wavePath(s.w, A, 2, depth, 0, true);
      waves = `<path class="wave back" d="${js ? "" : wavePath(s.w, A * 0.75, 2, depth, Math.PI * 0.6)}"/>
               ${js ? "" : `<path class="wave mid" d="${wavePath(s.w, A * 0.45, 3, depth, Math.PI * 1.3)}"/>`}
               <path class="wave front" d="${front}" fill="url(#grad-${id})"/>
               <path class="wave glow" d="${front}" fill="url(#glow-${id})"/>
               <path class="wave sheen" d="${line}" stroke="url(#sheen-${id})"/>`;
    }

    // Bubbles. CSS-driven for classic / realistic-performance, JS-driven for realistic.
    let bubbles = "";
    this._bubbles = [];
    if (c.bubbles) {
      const spec = [
        [0.1, 2.6, 3.4, 0],
        [0.35, 1.8, 4.3, 1.3],
        [0.6, 3.2, 3.7, 2.1],
        [0.85, 2.2, 4.8, 0.6],
        [0.25, 1.6, 5.3, 2.8],
        [0.72, 2, 4.0, 3.4],
        [0.5, 1.4, 4.6, 1.9],
      ];
      bubbles = spec
        .map(([x, r, d, delay], i) => {
          const cx = (bx0 + x * (bx1 - bx0)) * s.w;
          if (js) {
            this._bubbles.push({ x0: cx, r0: r * 0.8, y: null, wait: delay * 0.6, phase: i * 1.7 });
            return `<circle class="bubble" cx="${cx.toFixed(1)}" cy="0" r="${r}" opacity="0"/>`;
          }
          return `<circle class="bubble css" cx="${cx.toFixed(1)}" cy="0" r="${r}" style="animation-duration:${d}s;animation-delay:-${delay}s"/>`;
        })
        .join("");
    }

    const defs = real
      ? `<linearGradient id="grad-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${-A}" x2="0" y2="${s.h * 0.9}">
           <stop class="stop-top" offset="0"/>
           <stop class="stop-mid" offset="0.3"/>
           <stop class="stop-bottom" offset="1"/>
         </linearGradient>
         <linearGradient id="glow-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${-A}" x2="0" y2="${A + 16}">
           <stop offset="0" stop-color="#fff" stop-opacity="0.32"/>
           <stop offset="1" stop-color="#fff" stop-opacity="0"/>
         </linearGradient>
         <linearGradient id="sheen-${id}" gradientUnits="userSpaceOnUse" spreadMethod="reflect" x1="0" y1="0" x2="${s.w}" y2="0">
           <stop offset="0" stop-color="#fff" stop-opacity="0.15"/>
           <stop offset="0.3" stop-color="#fff" stop-opacity="0.75"/>
           <stop offset="0.55" stop-color="#fff" stop-opacity="0.3"/>
           <stop offset="0.8" stop-color="#fff" stop-opacity="0.6"/>
           <stop offset="1" stop-color="#fff" stop-opacity="0.15"/>
         </linearGradient>`
      : `<linearGradient id="grad-${id}" x1="0" y1="0" x2="0" y2="1">
           <stop class="stop-top" offset="0" stop-opacity="0.85"/>
           <stop class="stop-bottom" offset="1" stop-opacity="1"/>
         </linearGradient>`;

    const fx = c.design ? designFx(c, s, id) : null;
    const extrasIn = c.extras.length > 0 && c.extras_position === "inside";
    const extrasFree = c.extras.length > 0 && c.extras_position === "custom";
    const valueIn = c.show_value && c.value_position === "inside";
    const valueFree = c.show_value && c.value_position === "custom";
    const valueSide = c.show_value && c.value_position === "beside";
    const extrasSide = c.extras.length > 0 && c.extras_position === "beside";
    // Free placement: x/y in % of the card. The anchor moves with the position (0 = left/top edge,
    // 100 = right/bottom edge), so the block always stays inside the card.
    const free = (x, y, cls, inner) => {
      const align = x <= 33 ? "start" : x >= 67 ? "end" : "center";
      const text = align === "start" ? "left" : align === "end" ? "right" : "center";
      return `<div class="free ${cls}" style="left:${x}%;top:${y}%;transform:translate(-${x}%,-${y}%);align-items:${align === "center" ? "center" : "flex-" + align};text-align:${text}">${inner}</div>`;
    };
    const extras = c.extras.length
      ? `<div class="extras">${c.extras.map((_, i) => `<div class="chip" data-i="${i}"><span class="ic"></span><span class="n"></span><span class="v"></span></div>`).join("")}</div>`
      : "";

    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card {
          height: 100%;
          box-sizing: border-box;
          padding: 12px 16px 16px;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          overflow: hidden;
          position: relative;
        }
        .name {
          font-size: 1.1em;
          font-weight: 500;
          color: var(--primary-text-color);
          margin-bottom: 8px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .vessel {
          position: relative;
          flex: 1 1 auto;
          height: ${c.height}px;
          min-height: 60px;
          display: flex;
          align-items: center;
          justify-content: center;
          container-type: inline-size;
        }
        .tank { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
        svg { height: 100%; max-width: 100%; overflow: visible; }
        .layout .tank { inset: auto; container-type: inline-size; }
        .layout:not(.ready) .tank, .layout:not(.ready) .side { visibility: hidden; }
        .layout svg { width: 100%; max-width: none; display: block; }
        .stretch .glass { vector-effect: non-scaling-stroke; }
        .stretch .glass * { vector-effect: non-scaling-stroke; }
        .layout .tank .value { font-size: clamp(1.1em, 25cqi, 2em); }
        .label.side { inset: auto; box-sizing: border-box; padding: 0 2px; max-height: 100%; }
        .label.side .extras { margin-top: 8px; }
        .label.side .extras:first-child { margin-top: 0; }
        .label.side > * { max-width: 100%; box-sizing: border-box; }
        .label.side .chip { min-width: 0; flex-wrap: wrap; justify-content: center; row-gap: 0; border-radius: 12px; }
        .label.side .chip .n { min-width: 0; max-width: 100%; }
        .label.side .chip .v { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }
        .glass { fill: var(--wtc-glass, rgba(127,127,127,0.08)); stroke: var(--wtc-stroke, var(--divider-color, rgba(127,127,127,0.5))); stroke-width: 3; }
        .gloss { fill: #fff; opacity: 0.12; pointer-events: none; }
        .level { transition: transform 1.4s cubic-bezier(.25,.8,.3,1); }
        .wave { animation: wtc-wave ${dur || 1}s linear infinite; }
        .wave.back { animation-duration: ${(dur || 1) * 1.7}s; animation-direction: reverse; opacity: 0.45; }
        .wave.mid { animation-duration: ${(dur || 1) * 1.25}s; opacity: 0.3; }
        .wave.sheen { fill: none; stroke-width: 1.6; stroke-linecap: round; }
        .js .wave { animation: none; }
        .still .wave, .still .bubble { animation-play-state: paused; }
        .still .bubble.css { display: none; }
        @keyframes wtc-wave { from { transform: translateX(0); } to { transform: translateX(-${s.w}px); } }
        .bubble { fill: #fff; }
        .bubble.css { opacity: 0; animation: wtc-bubble 4s ease-in infinite; }
        .real .bubble { fill: rgba(255,255,255,0.22); stroke: rgba(255,255,255,0.75); stroke-width: 0.8; }
        @keyframes wtc-bubble {
          0% { transform: translate(0, var(--rise, ${s.h * 0.9}px)); opacity: 0; }
          10% { opacity: 0.5; }
          35% { transform: translate(1.5px, calc(var(--rise, ${s.h * 0.9}px) * 0.62)); }
          65% { transform: translate(-1.5px, calc(var(--rise, ${s.h * 0.9}px) * 0.3)); }
          88% { opacity: 0.45; }
          100% { transform: translate(0.5px, ${(A * 0.5 + 3).toFixed(1)}px); opacity: 0; }
        }
        .label {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          text-align: center;
          color: var(--primary-text-color);
          text-shadow: 0 0 6px var(--card-background-color, var(--ha-card-background, #fff)),
                       0 0 2px var(--card-background-color, var(--ha-card-background, #fff));
        }
        .free-area { position: absolute; inset: 8px; pointer-events: none; }
        .free {
          position: absolute; display: flex; flex-direction: column; width: max-content; max-width: 100%; box-sizing: border-box;
          color: var(--primary-text-color);
          text-shadow: 0 0 6px var(--card-background-color, var(--ha-card-background, #fff)),
                       0 0 2px var(--card-background-color, var(--ha-card-background, #fff));
        }
        .free .value { font-size: ${c.value_size ? c.value_size + "px" : "2em"}; }
        .free .sub { font-size: ${c.value_size ? Math.max(10, Math.round(c.value_size * 0.45)) + "px" : "0.95em"}; }
        .free .extras { margin-top: 0; pointer-events: auto; justify-content: inherit; }
        .free.fv .extras { margin-top: 6px; }
        .free .chip { background: ${MIX_OK ? "color-mix(in srgb, var(--card-background-color, var(--ha-card-background, #fff)) 75%, transparent)" : "var(--card-background-color, var(--ha-card-background, #fff))"}; }
        .label.below { position: static; margin-top: 8px; text-shadow: none; }
        .label.below .value { font-size: 2em; }
        .value { font-size: clamp(1.1em, 13cqi, 2em); font-weight: 600; line-height: 1.1; }
        .sub { font-size: 0.95em; opacity: 0.8; }
        .unavailable .value { font-size: 1.1em; font-weight: 400; opacity: 0.7; }
        .extras { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 10px; }
        .label .extras { margin-top: 6px; pointer-events: auto; }
        .chip {
          display: inline-flex; align-items: center; gap: 4px; max-width: 100%;
          padding: 3px 10px 3px 8px; border-radius: 999px; font-size: 0.85em; line-height: 1.4;
          color: var(--primary-text-color); text-shadow: none; white-space: nowrap; cursor: pointer;
          background: var(--secondary-background-color, rgba(127,127,127,0.12));
          border: 1px solid var(--divider-color, rgba(127,127,127,0.25));
        }
        .label .chip { background: ${MIX_OK ? "color-mix(in srgb, var(--card-background-color, var(--ha-card-background, #fff)) 75%, transparent)" : "var(--card-background-color, var(--ha-card-background, #fff))"}; }
        .chip .ic { display: inline-flex; color: var(--state-icon-color, var(--secondary-text-color)); --mdc-icon-size: 18px; }
        .chip .ic:empty { display: none; }
        .chip .n { color: var(--secondary-text-color); overflow: hidden; text-overflow: ellipsis; }
        .chip .n:empty { display: none; }
        .chip .v { font-weight: 600; }
        .chip.off .v { font-weight: 400; opacity: 0.6; }
        .unavailable .liquid { filter: grayscale(1); opacity: 0.4; }
        @media (prefers-reduced-motion: reduce) {
          .wave, .bubble { animation-play-state: paused; }
          .bubble.css { display: none; }
          .level { transition: none; }
        }
        .mk { fill: none; stroke-width: calc(var(--fs, 14) * 0.2px); stroke-linecap: round; opacity: 0.9; }
        .mk.dashed { stroke-dasharray: calc(var(--fs, 14) * 0.7px) calc(var(--fs, 14) * 0.45px); }
        .mk.dotted { stroke-dasharray: 0.1px calc(var(--fs, 14) * 0.42px); }
        .mt, .tn { font-size: calc(var(--fs, 14) * 1px); font-weight: 600; paint-order: stroke; stroke: var(--card-background-color, var(--ha-card-background, #fff)); stroke-width: calc(var(--fs, 14) * 0.3px); stroke-linejoin: round; pointer-events: none; }
        .tn { font-weight: 500; fill: var(--primary-text-color); }
        .sc-r .tank .label { padding-right: 17%; }
        .sc-l .tank .label { padding-left: 17%; }
        .sc-r .tank .value, .sc-l .tank .value { font-size: clamp(1em, 10.5cqi, 1.7em); white-space: nowrap; }
        .tk { stroke: var(--primary-text-color); stroke-width: calc(var(--fs, 14) * 0.13px); opacity: 0.7; stroke-linecap: round; }
        .trend { text-align: center; font-size: 0.85em; color: var(--secondary-text-color); margin-top: 6px; white-space: nowrap; }
        .trend:empty { display: none; }
        .trend b { color: var(--primary-text-color); font-weight: 600; }
        .snow { position: absolute; inset: 0; overflow: hidden; container-type: size; border-radius: inherit; pointer-events: none; z-index: 1; }
        .snow i { position: absolute; top: -12px; left: var(--x); width: var(--s); height: var(--s); border-radius: 50%;
          background: var(--wtc-snow, #fff); opacity: 0; box-shadow: 0 0 calc(var(--s) * 0.5) rgba(140,170,210,0.75);
          animation: wtc-snow var(--d) linear var(--w) infinite; }
        @keyframes wtc-snow {
          0% { transform: translate(0, 0); opacity: 0; }
          8% { opacity: var(--o); }
          30% { transform: translate(var(--sw), 30cqh); }
          60% { transform: translate(calc(var(--sw) * -1), 60cqh); }
          92% { opacity: var(--o); }
          100% { transform: translate(calc(var(--sw) * 0.5), calc(100cqh + 12px)); opacity: 0; }
        }
        .pile { transform-box: fill-box; transform-origin: 50% 100%; animation: wtc-pile ${(150 / (c._snow ? c._snow.speed : 1)).toFixed(0)}s ease-out forwards; pointer-events: none; }
        @keyframes wtc-pile { from { transform: scale(0.35, 0.08); } to { transform: scale(1, 1); } }
        @media (prefers-reduced-motion: reduce) { .snow { display: none; } .pile { animation: none; } }
        .alert-icon { display: none; position: absolute; top: 8px; right: 10px; width: 22px; height: 22px; color: var(--wtc-alert); pointer-events: none; z-index: 2; }
        .alert-icon svg { display: block; width: 100%; height: 100%; fill: currentColor; }
        ha-card.alert .alert-icon { display: block; animation: wtc-alert 1.8s ease-in-out infinite; }
        ha-card.alert::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1;
          border: 2px solid var(--wtc-alert); box-shadow: inset 0 0 18px var(--wtc-alert); animation: wtc-alert 1.8s ease-in-out infinite; }
        @keyframes wtc-alert { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) { ha-card.alert::after, ha-card.alert .alert-icon { animation: none; } }
        ${fx ? designCss(c, id) : ""}
      </style>
      <ha-card${fx ? ` class="d-${c.design}${c.tile ? "" : " notile"}"` : ""}>
        ${c._snow ? this._snowHtml(c._snow) : ""}
        ${c._alert && c._alert.icon ? `<div class="alert-icon" title="${escapeHtml(t(this._hass, "alert_title"))}"><svg viewBox="0 0 24 24"><path d="M13 14H11V10H13M13 18H11V16H13M1 21H23L12 2L1 21Z"/></svg></div>` : ""}
        ${c.show_name ? `<div class="name"></div>` : ""}
        <div class="vessel ${dur ? "" : "still"} ${real ? "real" : ""} ${js ? "js" : ""} ${c._layout ? "layout" : ""} ${c.tank_stretch ? "stretch" : ""}${c._scale && c._scale.numbers ? (c._scale.side === "left" ? " sc-l" : " sc-r") : ""}">
          <div class="tank">
          <svg viewBox="-4 -4 ${s.w + 8} ${s.h + 8}" preserveAspectRatio="${c.tank_stretch ? "none" : "xMidYMid meet"}" role="img">
            <defs>
              <clipPath id="clip-${id}">${s.clip}</clipPath>
              ${defs}${fx ? fx.defs : ""}
            </defs>
            <g class="glass">${s.outline}</g>
            <g clip-path="url(#clip-${id})" class="liquid">
              <g class="level">
                ${waves}
                ${fx ? fx.level : ""}
                ${bubbles}
              </g>
            </g>
            ${c._marks ? `<g class="mk-clip" clip-path="url(#clip-${id})"></g><g class="mk-text"></g>` : ""}
            <g class="gloss" clip-path="url(#clip-${id})">
              ${s.gloss ? s.gloss(s.w, s.h) : `<rect x="${s.w * 0.14}" y="0" width="${s.w * 0.08}" height="${s.h}" rx="${s.w * 0.04}"/>`}
            </g>
            ${fx ? fx.top : ""}
            ${c._snow && c._snow.pile ? this._pileSvg(s, c._snow) : ""}
          </svg>
          ${valueIn || extrasIn ? `<div class="label">${valueIn ? `<div class="value"></div><div class="sub"></div>` : ""}${extrasIn ? extras : ""}</div>` : ""}
          </div>
          ${valueSide || extrasSide ? `<div class="label side">${valueSide ? `<div class="value"></div><div class="sub"></div>` : ""}${extrasSide ? extras : ""}</div>` : ""}
        </div>
        ${c.show_value && c.value_position === "below" ? `<div class="label below"><div class="value"></div><div class="sub"></div></div>` : ""}
        ${c._trend ? `<div class="trend"></div>` : ""}
        ${c.extras.length && !extrasIn && !extrasFree && !extrasSide ? extras.replace('class="extras"', 'class="extras under"') : ""}
        ${valueFree || extrasFree ? `<div class="free-area">${valueFree ? free(c.value_x, c.value_y, "fv", `<div class="value"></div><div class="sub"></div>`) : ""}${extrasFree ? free(c.extras_x, c.extras_y, "fe", extras) : ""}</div>` : ""}
      </ha-card>
    `;

    const q = (sel) => this.shadowRoot.querySelector(sel);
    this._els = {
      card: q("ha-card"),
      vessel: q(".vessel"),
      tank: q(".tank"),
      side: q(".label.side"),
      under: [q(".label.below"), q(".trend"), q(".extras.under")].filter(Boolean),
      svg: q("svg"),
      mk: q(".mk-clip"),
      mt: q(".mk-text"),
      trend: q(".trend"),
      name: q(".name"),
      level: q(".level"),
      back: q(".wave.back"),
      mid: q(".wave.mid"),
      front: q(".wave.front"),
      glow: q(".wave.glow"),
      sheen: q(".wave.sheen"),
      stopTop: q(".stop-top"),
      stopMid: q(".stop-mid"),
      stopBottom: q(".stop-bottom"),
      bubbles: [...this.shadowRoot.querySelectorAll(".bubble")],
      value: q(".value"),
      sub: q(".sub"),
      chips: [...this.shadowRoot.querySelectorAll(".chip")],
    };
    this._els.card.addEventListener("click", () => this._moreInfo());
    this._els.chips.forEach((chip, i) =>
      chip.addEventListener("click", (ev) => {
        ev.stopPropagation();
        this._moreInfo(c.extras[i].entity);
      })
    );
    this._iconKeys = [];
    if (c._alert) this._els.card.style.setProperty("--wtc-alert", c._alert.color);
    this._setLevel(0, false);
    this._renderMarks();
    if (js) this._frame(0); // draw a first (or the only, when still) frame
    this._syncLoop();
    this._observe();
  }

  /* ---------- container size & position ---------- */

  _observe() {
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (!(this._config?._layout || this._config?._marks) || !this._els || !this._connected) return;
    if ("ResizeObserver" in window) {
      this._ro = new ResizeObserver(() => {
        this._layout();
        this._fit();
      });
      this._ro.observe(this._els.vessel);
      if (this._config._marks) this._ro.observe(this._els.svg);
    }
    this._layout();
    this._fit();
  }

  /** Text and line sizes of scale and markers are given in SVG units; keep them at a constant on-screen size. */
  _fit() {
    const c = this._config;
    const el = this._els;
    if (!c?._marks || !el?.svg) return;
    const r = el.svg.getBoundingClientRect();
    const s = SHAPES[c.shape];
    const ppu = (r.width / (s.w + 8) + r.height / (s.h + 8)) / 2;
    if (!ppu) return;
    el.svg.style.setProperty("--fs", Math.max(8, Math.min(40, 10.5 / ppu)).toFixed(2));
  }

  /** Size and place the container inside the free area, and put "beside" values next to it. */
  _layout() {
    const c = this._config;
    const el = this._els;
    if (!c?._layout || !el?.tank) return;
    const W = el.vessel.clientWidth;
    const H = el.vessel.clientHeight;
    if (!W || !H) return;
    const s = SHAPES[c.shape];
    const ratio = (s.w + 8) / (s.h + 8);
    const res = (sz, full) => (sz ? (sz.pct ? (full * sz.v) / 100 : sz.v) : null);
    const tw = res(c._tw, W);
    const th = res(c._th, H);
    // Automatic width leaves room for values next to the container.
    const sideMin = el.side ? Math.min(220, Math.max(90, W * 0.4)) : 0;
    const autoW = el.side ? Math.max(40, W - sideMin - GAP) : W;
    let w = Math.max(20, Math.min(tw ?? autoW, W));
    let h = Math.max(20, Math.min(th ?? H, H));
    if (!c.tank_stretch) {
      w = Math.min(w, h * ratio);
      h = w / ratio;
    }
    let align = c.tank_align;
    if (align === "auto") align = el.side ? "left" : "center";
    const fx = align === "custom" ? c.tank_x / 100 : align === "left" ? 0 : align === "right" ? 1 : 0.5;
    const fy = align === "custom" ? c.tank_y / 100 : c.tank_valign === "top" ? 0 : c.tank_valign === "bottom" ? 1 : 0.5;
    const x = (W - w) * fx;
    const y = (H - h) * fy;
    Object.assign(el.tank.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });

    if (el.side) {
      const left = x - GAP;
      const right = W - x - w - GAP;
      const onRight = right >= left;
      let sw = Math.max(onRight ? right : left, Math.min(W, 60));
      const sx = onRight ? Math.min(x + w + GAP, W - sw) : Math.max(0, x - GAP - sw);
      Object.assign(el.side.style, { left: `${sx}px`, width: `${sw}px` });
      // Vertically centred on the container, but always inside the card.
      const sh = el.side.offsetHeight;
      el.side.style.top = `${Math.max(0, Math.min(H - sh, y + h / 2 - sh / 2))}px`;
    }
    // "below" value and chips follow the container horizontally.
    const uw = Math.min(W, Math.max(w, 200));
    const ux = Math.max(0, Math.min(W - uw, x + w / 2 - uw / 2));
    for (const u of el.under) Object.assign(u.style, { alignSelf: "flex-start", marginLeft: `${ux}px`, width: `${uw}px`, boxSizing: "border-box" });
    el.vessel.classList.add("ready");
  }

  /* ---------- realistic: frame-by-frame waves and bubbles ---------- */

  _syncLoop() {
    const run = this._animated && this._connected && this._visible !== false;
    if (run && !this._raf) {
      let last = null;
      const loop = (ts) => {
        this._raf = requestAnimationFrame(loop);
        const dt = last === null ? 0 : Math.min(0.05, (ts - last) / 1000);
        last = ts;
        this._time = (this._time || 0) + dt;
        this._frame(dt);
      };
      this._raf = requestAnimationFrame(loop);
    } else if (!run && this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  /** Surface height (SVG units, + = down) at x for the front (layer 0) or back (layer 1) wave. */
  _surface(x, T, layer) {
    const c = this._config;
    const w = SHAPES[c.shape].w;
    const A = c.wave_height;
    const k = (Math.PI * 2) / w;
    if (layer === 1) {
      return A * 0.8 * (0.6 * Math.sin(k * 1.1 * x + 1.4 * T + 2.1) + 0.4 * Math.sin(k * 2.3 * x - 1.9 * T + 0.4)) - A * 0.15;
    }
    const slosh = 0.18 * Math.sin(0.45 * T) * ((x / w) * 2 - 1);
    return (
      A *
      (0.55 * Math.sin(k * 1.3 * x - 1.6 * T) +
        0.27 * Math.sin(k * 2.7 * x + 2.3 * T + 1) +
        0.12 * Math.sin(k * 5.1 * x - 3.1 * T + 2) +
        slosh)
    );
  }

  _frame(dt) {
    const c = this._config;
    const s = SHAPES[c.shape];
    const els = this._els;
    if (!els || !els.front) return;
    this._time = this._time || 0;
    const T = this._time * c.wave_speed * 1.3;
    const depth = s.h * 2;
    const step = s.w / 60;
    let front = "";
    let back = "";
    for (let i = 0, x = -4; x <= s.w + 4 + step; x += step, i++) {
      const xs = x.toFixed(1);
      front += `${i ? " L" : "M"}${xs},${this._surface(x, T, 0).toFixed(2)}`;
      back += `${i ? " L" : "M"}${xs},${this._surface(x, T, 1).toFixed(2)}`;
    }
    const close = ` L${s.w + 8 + step},${depth} L-4,${depth} Z`;
    els.front.setAttribute("d", front + close);
    els.glow.setAttribute("d", front + close);
    els.sheen.setAttribute("d", front);
    els.back.setAttribute("d", back + close);

    // Bubbles rise from the bottom of the container, wobble, speed up a little and pop at the surface.
    const bottom = this._rise ?? s.h; // distance surface → container bottom in level-local units
    const [bx0, bx1] = s.bubbleX || [0.18, 0.82];
    this._bubbles.forEach((b, i) => {
      const el = els.bubbles[i];
      if (!el) return;
      if (!this._animated) {
        el.setAttribute("opacity", "0");
        return;
      }
      if (b.y === null) {
        b.wait -= dt;
        if (b.wait > 0) return;
        b.y = bottom - 2;
        b.v = 8 + Math.random() * 8;
        b.r = b.r0 * (0.7 + Math.random() * 0.5);
        b.x0 = (bx0 + Math.random() * (bx1 - bx0)) * s.w;
      }
      b.v += dt * 18 * c.wave_speed;
      b.y -= b.v * dt * c.wave_speed;
      const rise = Math.max(0, Math.min(1, 1 - b.y / Math.max(1, bottom)));
      const x = b.x0 + Math.sin(this._time * 3.2 + b.phase) * (1.2 + rise * 2.2);
      const r = b.r * (1 + rise * 0.45);
      const surf = this._surface(x, T, 0);
      if (b.y - r < surf + 0.5) {
        b.y = null;
        b.wait = 0.3 + Math.random() * 2.5;
        el.setAttribute("opacity", "0");
        return;
      }
      const fadeIn = Math.min(1, (bottom - b.y) / 12);
      el.setAttribute("cx", x.toFixed(1));
      el.setAttribute("cy", b.y.toFixed(1));
      el.setAttribute("r", r.toFixed(2));
      el.setAttribute("opacity", (0.9 * fadeIn).toFixed(2));
    });
  }

  /** Surface y (SVG units) for a fill fraction 0..1, volume-aware like the level itself. */
  _yFor(pct) {
    const s = SHAPES[this._config.shape];
    const A = this._config.wave_height;
    // Extend the range by the wave amplitude so 0 % is fully empty and 100 % fully full.
    const lo = s.bottom + A + 2;
    const hi = s.top - A - 2;
    if (this._config.by_volume && s.volume && pct > 0 && pct < 1) pct = s.volume(pct, this._config);
    return lo - pct * (lo - hi);
  }

  _setLevel(pct, animate = true) {
    const s = SHAPES[this._config.shape];
    const y = this._yFor(pct);
    this._rise = Math.max(0, s.bottom - y);
    const el = this._els.level;
    if (!animate) el.style.transition = "none";
    el.style.transform = `translate(0px, ${y.toFixed(2)}px)`;
    el.style.setProperty("--rise", `${this._rise.toFixed(1)}px`);
    if (!animate) {
      el.getBoundingClientRect();
      el.style.transition = "";
    }
  }

  _markerRaw(m) {
    const so = this._hass?.states[m.entity];
    if (!so) return undefined;
    return m.attribute ? so.attributes[m.attribute] : so.state;
  }

  /** Marker lines (inside the container) and scale ticks. Positions follow the level mapping, also for by_volume. */
  _renderMarks() {
    const c = this._config;
    const el = this._els;
    if (!c?._marks || !el?.mk) return;
    const s = SHAPES[c.shape];
    const frac = (v) => (v - c.min) / (c.max - c.min);
    const posY = (f) => Math.max(s.top, Math.min(s.bottom, this._yFor(Math.max(0, Math.min(1, f)))));
    const sc = c._scale;
    const labelSide = sc && sc.side === "right" ? "left" : "right";
    let lines = "";
    let texts = "";
    for (const m of c._markers) {
      let f;
      if (m.entity) {
        const v = num(this._markerRaw(m), null);
        if (v === null) continue;
        f = frac(v);
      } else if (Number.isFinite(num(m.percent, NaN))) f = num(m.percent, 0) / 100;
      else f = frac(num(m.value, 0));
      if (!(f >= -0.001 && f <= 1.001)) continue;
      const y = posY(f).toFixed(1);
      const col = m.color ? escapeHtml(m.color) : "var(--primary-text-color)";
      lines += `<line class="mk ${m.style}" x1="0" x2="${s.w}" y1="${y}" y2="${y}" style="stroke:${col}"/>`;
      if (m.label) {
        const xe = edgeX(s, +y, labelSide);
        const x = labelSide === "right" ? xe - 5 : xe + 5;
        texts += `<text class="mt" x="${x.toFixed(1)}" y="${y}" dy="-0.45em" text-anchor="${labelSide === "right" ? "end" : "start"}" style="fill:${col}">${escapeHtml(m.label)}</text>`;
      }
    }
    const al = c._alert;
    if (al && al.line) {
      // the alert limits as dashed lines, so you can see where the alert triggers
      for (const lim of [al.below, al.above]) {
        if (lim === null) continue;
        const f = al.percent ? lim / 100 : frac(lim);
        if (!(f >= -0.001 && f <= 1.001)) continue;
        const y = posY(f).toFixed(1);
        const col = escapeHtml(al.color);
        lines += `<line class="mk dashed" x1="0" x2="${s.w}" y1="${y}" y2="${y}" style="stroke:${col}"/>`;
        const xe = edgeX(s, +y, labelSide);
        const x = labelSide === "right" ? xe - 5 : xe + 5;
        const txt = `⚠ ${this._format(lim, al.percent ? undefined : c.decimals)}${al.percent ? " %" : ""}`;
        texts += `<text class="mt" x="${x.toFixed(1)}" y="${y}" dy="-0.45em" text-anchor="${labelSide === "right" ? "end" : "start"}" style="fill:${col}">${escapeHtml(txt)}</text>`;
      }
    }
    if (sc) {
      const ticks = [];
      // percent: ticks and numbers in % of the range; value: in the sensor's unit (explicit step / values imply value)
      const pctMode = (sc.unit || (sc.values.length || sc.step ? "value" : "percent")) === "percent";
      const f0 = pctMode ? (v) => v / 100 : frac;
      const base = pctMode ? 0 : c.min;
      const span = pctMode ? 100 : c.max - c.min;
      const fmt = (v) => this._format(v, pctMode ? undefined : c.decimals);
      if (sc.values.length) sc.values.forEach((v) => ticks.push({ f: f0(v), t: fmt(v) }));
      else if (sc.step) for (let i = 0, v = base; v <= base + span + 1e-9 && i < 80; i++, v = base + i * sc.step) ticks.push({ f: f0(v), t: fmt(v) });
      else for (let i = 0; i <= 4; i++) ticks.push({ f: i / 4, t: fmt(base + (span * i) / 4) });
      const opp = sc.side === "left" ? "right" : "left";
      for (const tk of ticks) {
        if (!(tk.f >= -0.001 && tk.f <= 1.001)) continue;
        const y = posY(tk.f);
        const xe = edgeX(s, y, sc.side);
        if (Math.abs(edgeX(s, y, opp) - xe) < 40) continue; // too narrow here (tips of round shapes)
        const dir = sc.side === "left" ? 1 : -1;
        const x1 = xe + dir * 3;
        const x2 = x1 + dir * 10;
        texts += `<line class="tk" x1="${x1.toFixed(1)}" x2="${x2.toFixed(1)}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`;
        if (sc.numbers) texts += `<text class="tn" x="${(x2 + dir * 3).toFixed(1)}" y="${y.toFixed(1)}" dy="0.35em" text-anchor="${dir > 0 ? "start" : "end"}">${escapeHtml(tk.t)}</text>`;
      }
    }
    el.mk.innerHTML = lines;
    el.mt.innerHTML = texts;
  }

  _alertActive(value, pct) {
    const al = this._config._alert;
    if (!al || value === null) return false;
    const v = al.percent ? pct * 100 : value;
    return (al.below !== null && v < al.below) || (al.above !== null && v > al.above);
  }

  /* ---------- trend (from the Home Assistant history) ---------- */

  _trendTick() {
    const tr = this._config?._trend;
    if (!tr || !this._hass || !this._connected || this._visible === false || !this._hass.callWS) return;
    const st = this._trendState;
    const every = Math.max(3 * 60e3, Math.min(30 * 60e3, tr.ms / 40)); // refresh at most every few minutes
    if (st && (st.loading || Date.now() - st.at < every)) return;
    this._fetchTrend();
  }

  async _fetchTrend() {
    const c = this._config;
    const tr = c._trend;
    const prev = this._trendState;
    const st = { at: Date.now(), loading: true, ref: prev ? prev.ref : null };
    this._trendState = st;
    try {
      const end = new Date();
      const start = new Date(end.getTime() - tr.ms);
      const res = await this._hass.callWS({
        type: "history/history_during_period",
        start_time: start.toISOString(),
        end_time: end.toISOString(),
        entity_ids: [c.entity],
        include_start_time_state: true,
        significant_changes_only: false,
        minimal_response: !c.attribute,
        no_attributes: !c.attribute,
      });
      if (this._trendState !== st) return; // config changed meanwhile
      const list = (res && (res[c.entity] || (Array.isArray(res) ? res[0] : null))) || [];
      let attrs = {};
      let ref = null;
      for (const e of list) {
        const a = e.a || e.attributes;
        if (a) attrs = a;
        const raw = c.attribute ? attrs[c.attribute] : e.s !== undefined ? e.s : e.state;
        const v = num(raw, null);
        let time = e.lu ?? e.lc ?? e.last_updated ?? e.last_changed;
        time = typeof time === "number" ? time * 1000 : time ? Date.parse(time) : start.getTime();
        if (v !== null) {
          // the first usable value must lie near the start of the period, otherwise the history is too short
          if (time - start.getTime() <= tr.ms * 0.25) ref = v;
          break;
        }
      }
      st.ref = ref;
    } catch (err) {
      st.ref = null;
    }
    st.loading = false;
    this._renderTrend();
  }

  _renderTrend() {
    const c = this._config;
    const el = this._els?.trend;
    if (!el || !c._trend) return;
    const st = this._trendState;
    const so = this._hass?.states[c.entity];
    const raw = !so ? undefined : c.attribute ? so.attributes[c.attribute] : so.state;
    const value = num(raw, null);
    if (!st || st.ref === null || st.ref === undefined || value === null) {
      el.textContent = "";
      return;
    }
    const tr = c._trend;
    let d = value - st.ref;
    let unit = c.unit ?? (c.attribute ? "" : so?.attributes?.unit_of_measurement) ?? "";
    if (tr.percent) {
      d = (d / (c.max - c.min)) * 100;
      unit = "%";
    }
    d = Math.round(d * 100) / 100;
    const arrow = d > 0 ? "▲" : d < 0 ? "▼" : "▬";
    const num_ = this._format(Math.abs(d), tr.percent ? 1 : c.decimals);
    const sign = d > 0 ? "+" : d < 0 ? "−" : "";
    const per = `${this._format(tr.n, 0)} ${t(this._hass, "unit_" + tr.unit)}`;
    el.innerHTML = `${arrow} <b>${sign}${escapeHtml(num_)}${unit ? " " + escapeHtml(unit) : ""}</b> · ${escapeHtml(per)}`;
    el.title = `${t(this._hass, "f_trend")}: ${per}`;
  }

  _applyColor(color) {
    const e = this._els;
    if (this._config.design) this.style.setProperty("--wtc-c", color);
    if (this._config.wave_style === "classic") {
      for (const el of [e.stopTop, e.stopBottom]) el.style.stopColor = color;
      e.back.style.fill = color;
      return;
    }
    const mix = (pct, other) => (MIX_OK ? `color-mix(in srgb, ${color} ${pct}%, ${other})` : color);
    e.stopTop.style.stopColor = mix(72, "white");
    e.stopMid.style.stopColor = color;
    e.stopBottom.style.stopColor = mix(55, "black");
    if (!MIX_OK) {
      e.stopTop.style.stopOpacity = "0.75";
      e.stopBottom.style.stopOpacity = "1";
    }
    e.back.style.fill = mix(70, "black");
    if (e.mid) e.mid.style.fill = mix(80, "white");
  }

  _colorFor(value) {
    const c = this._config;
    const ex = this._colorExtra;
    if (ex) {
      const v = num(this._extraRaw(ex), null);
      if (v !== null) return pickColor(c.color, ex.thresholds, v);
    }
    return pickColor(c.color, c.thresholds, value);
  }

  _extraRaw(e) {
    const so = this._hass?.states[e.entity];
    if (!so) return undefined;
    return e.attribute ? so.attributes[e.attribute] : so.state;
  }

  _renderExtras() {
    const c = this._config;
    c.extras.forEach((e, i) => {
      const chip = this._els.chips[i];
      if (!chip) return;
      const so = this._hass.states[e.entity];
      const raw = this._extraRaw(e);
      const v = num(raw, null);
      const off = raw === undefined || raw === null || raw === "" || raw === "unavailable" || raw === "unknown";
      let text;
      if (!so) text = "?";
      else if (off) text = "–";
      else if (v !== null && Number.isFinite(Number(raw))) {
        const unit = e.unit ?? (e.attribute ? "" : so.attributes?.unit_of_measurement) ?? "";
        text = this._format(v, e.decimals) + (unit ? " " + unit : "");
      } else text = String(raw);
      chip.classList.toggle("off", off || !so);
      chip.querySelector(".v").textContent = text;

      const icon = e.icon === false || e.icon === "none" ? null : e.icon || so?.attributes?.icon || null;
      const showIcon = icon || (e.icon !== false && e.icon !== "none" && so && customElements.get("ha-state-icon"));
      const fallbackName = so?.attributes?.friendly_name ?? e.entity;
      chip.querySelector(".n").textContent = e.name ?? (showIcon ? "" : fallbackName);
      chip.title = `${e.name ?? fallbackName}: ${text}`;

      const ic = chip.querySelector(".ic");
      const iconKey = icon ? `i:${icon}` : showIcon ? "s" : "";
      if (this._iconKeys[i] !== iconKey) {
        this._iconKeys[i] = iconKey;
        ic.innerHTML = "";
        if (icon) {
          const el = document.createElement("ha-icon");
          el.icon = icon;
          el.setAttribute("icon", icon);
          ic.appendChild(el);
        } else if (showIcon) {
          ic.appendChild(document.createElement("ha-state-icon"));
        }
      }
      const sIcon = ic.querySelector("ha-state-icon");
      if (sIcon) {
        sIcon.hass = this._hass;
        sIcon.stateObj = so;
      }
      ic.style.color = e.thresholds.length && v !== null ? pickColor("", e.thresholds, v) : "";
    });
  }

  /** Limits that come from entities: resolve them to numbers (keeps the last good value while unavailable). */
  _resolveRefs() {
    const c = this._config;
    const h = this._hass;
    let k = "";
    if (c._minRef || c._maxRef) {
      if (c._minRef) {
        const v = resolveNum(c._minRef, h, null);
        if (v !== null) c._minLast = v;
        c.min = c._minLast ?? 0;
        k += `|n${v}`;
      }
      if (c._maxRef) {
        const v = resolveNum(c._maxRef, h, null);
        if (v !== null) c._maxLast = v;
        c.max = c._maxLast ?? 100;
        k += `|x${v}`;
      }
      if (c.max === c.min) c.max = c.min + 1;
    }
    const al = c._alert;
    if (al && (al._bRef || al._aRef)) {
      if (al._bRef) {
        al.below = resolveNum(al._bRef, h, null);
        k += `|b${al.below}`;
      }
      if (al._aRef) {
        al.above = resolveNum(al._aRef, h, null);
        k += `|a${al.above}`;
      }
    }
    return k;
  }

  _update() {
    if (!this._config || !this._hass || !this._els) return;
    const c = this._config;
    const stateObj = this._hass.states[c.entity];
    const raw = !stateObj ? undefined : c.attribute ? stateObj.attributes[c.attribute] : stateObj.state;
    let key = `${c.entity}|${raw}|${stateObj?.attributes?.friendly_name}`;
    for (const e of c.extras) {
      const so = this._hass.states[e.entity];
      key += `#${this._extraRaw(e)}|${so?.attributes?.friendly_name}|${so?.attributes?.unit_of_measurement}|${so?.attributes?.icon}`;
    }
    for (const m of c._markers) if (m.entity) key += `@${this._markerRaw(m)}`;
    key += this._resolveRefs();
    if (key === this._lastKey) return;
    const first = this._lastKey === null;
    this._lastKey = key;

    const value = num(raw, null);
    const available = value !== null;
    const pct = available ? Math.min(1, Math.max(0, (value - c.min) / (c.max - c.min))) : 0;

    this._els.card.classList.toggle("unavailable", !available);
    this._syncTheme();
    if (this._els.name) this._els.name.textContent = c.name ?? stateObj?.attributes?.friendly_name ?? c.entity ?? "";

    const color = this._colorFor(value);
    this._applyColor(color);

    this._setLevel(available ? pct : 0.5, !first);
    if (c._marks) this._renderMarks();
    if (c._alert) this._els.card.classList.toggle("alert", this._alertActive(value, pct));
    if (c._trend) this._renderTrend();
    if (c.extras.length) this._renderExtras();

    if (this._els.value) {
      const unit = c.unit ?? (c.attribute ? "" : stateObj?.attributes?.unit_of_measurement) ?? "";
      let main = "";
      let sub = "";
      if (!stateObj) {
        main = `${escapeHtml(c.entity || "–")}?`;
      } else if (!available) {
        main = t(this._hass, "unavailable");
      } else {
        const valueStr = this._format(value, c.decimals) + (unit ? " " + unit : "");
        const pctStr = `${this._format(pct * 100, 0)} %`;
        if (c.display === "percent") main = pctStr;
        else if (c.display === "both") {
          main = valueStr;
          sub = pctStr;
        } else main = valueStr;
      }
      if (c.design && stateObj && available && c.display !== "percent") {
        // design: number big, unit small
        const m_ = main.match(/^(\S+)\s+(.*)$/);
        this._els.value.innerHTML = m_ ? `${escapeHtml(m_[1])}<small>${escapeHtml(m_[2])}</small>` : escapeHtml(main);
      } else this._els.value.textContent = main;
      this._els.sub.textContent = sub;
      this._els.sub.style.display = sub ? "" : "none";
    }
  }

  _syncTheme() {
    if (!this._config?.design || !this._els || !this.isConnected) return;
    this._dm = this._hass?.themes?.darkMode;
    this._els.card.classList.toggle("lt", this._isLight());
  }

  /** True when the theme's text colour is dark, i.e. a light theme (designs are made for dark ones and soften themselves). */
  _isLight() {
    const m = getComputedStyle(this._els.card).color.match(/\d+(\.\d+)?/g);
    return !!m && m.length >= 3 && 0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2] < 128;
  }

  _format(value, decimals) {
    const d = decimals === undefined || decimals === null || decimals === "" ? undefined : Math.max(0, Math.min(6, parseInt(decimals, 10)));
    const lang = this._hass?.locale?.language || this._hass?.language || navigator.language;
    try {
      return new Intl.NumberFormat(lang, d === undefined ? { maximumFractionDigits: 2 } : { minimumFractionDigits: d, maximumFractionDigits: d }).format(value);
    } catch (e) {
      return d === undefined ? String(value) : value.toFixed(d);
    }
  }

  _moreInfo(entityId) {
    const id = entityId || this._config?.entity;
    if (!id || this._config.tap_action === "none") return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } }));
  }
}

/* ------------------------------------------------------------------ *
 * Visual editor
 * Core settings are always visible; every feature (design, extras, markers, alert, scale,
 * trend) has a small switch and shows its settings only while the switch is on. The switch
 * only controls what the editor shows: it never deletes settings.
 * ------------------------------------------------------------------ */
const FEATURES = ["design", "extras", "markers", "alert", "scale", "trend", "snow"];

/** flat editor field → [config object, property, default (removed when equal)] */
const NESTED = {
  alert_below: ["alert", "below"],
  alert_above: ["alert", "above"],
  alert_percent: ["alert", "percent", false],
  alert_color: ["alert", "color"],
  alert_icon: ["alert", "icon", true],
  alert_line: ["alert", "line", true],
  scale_unit: ["scale", "unit"],
  scale_step: ["scale", "step"],
  scale_values: ["scale", "values"],
  scale_numbers: ["scale", "numbers", true],
  scale_side: ["scale", "side", "right"],
  trend_period: ["trend", "period"],
  trend_unit: ["trend", "unit", "sensor"],
  snow_count: ["snow", "count", 30],
  snow_speed: ["snow", "speed", 1],
  snow_size: ["snow", "size", 1],
  snow_color: ["snow", "color", "#ffffff"],
  snow_pile: ["snow", "pile", true],
};

const TREND_PERIODS = { "1h": "h1", "6h": "h6", "24h": "h24", "7d": "d7" };
const SLIDER_PCT = { number: { min: 0, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } };

/** One form: ha-form inside Home Assistant, plain inputs where ha-form does not exist (e.g. the demo page). */
class FormBox {
  constructor(host, label, onChange) {
    this.host = host;
    this.label = label;
    this.onChange = onChange;
    this.data = {};
    this.ha = !!customElements.get("ha-form");
    this.hass = null;
    if (this.ha) {
      this.el = document.createElement("ha-form");
      this.el.computeLabel = (s) => this.label(s.name);
      this.el.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        this._emit(ev.detail.value);
      });
      host.appendChild(this.el);
    }
  }

  _emit(next) {
    const ch = {};
    for (const k of new Set([...Object.keys(next), ...Object.keys(this.data)])) {
      if (JSON.stringify(next[k]) !== JSON.stringify(this.data[k])) ch[k] = next[k];
    }
    this.data = { ...this.data, ...next };
    if (Object.keys(ch).length) this.onChange(ch);
  }

  setHass(hass) {
    this.hass = hass;
    if (this.el) this.el.hass = hass;
  }

  set(schema, data, hass) {
    this.hass = hass;
    this.data = { ...data };
    if (this.el) {
      this.el.hass = hass;
      // Home Assistant echoes every change back as setConfig: do not rebuild a form that did not change
      // (rebuilding collapses its height for a moment, which upsets the card editor dialog).
      const ssig = JSON.stringify(schema);
      if (ssig !== this._ssig) {
        this._ssig = ssig;
        this.el.schema = schema;
      }
      const dsig = JSON.stringify(data);
      if (dsig !== this._dsig) {
        this._dsig = dsig;
        this.el.data = this.data;
      }
      return;
    }
    // fallback: flat list of plain inputs
    const leaves = [];
    const walk = (list) => list.forEach((f) => (f.type === "grid" ? walk(f.schema) : leaves.push(f)));
    walk(schema);
    const sig = JSON.stringify(leaves.map((f) => [f.name, Object.keys(f.selector || {})[0], JSON.stringify(f.selector), this.label(f.name)]));
    if (this._sig !== sig) {
      this._sig = sig;
      this.host.innerHTML = "";
      const grid = document.createElement("div");
      grid.className = "fallback";
      leaves.forEach((f) => {
        const kind = Object.keys(f.selector || {})[0];
        const lab = document.createElement("label");
        if (kind === "boolean") lab.className = "cb";
        let input;
        if (kind === "select") {
          input = document.createElement("select");
          for (const o of f.selector.select.options) {
            const op = document.createElement("option");
            op.value = o.value;
            op.textContent = o.label;
            input.appendChild(op);
          }
        } else {
          input = document.createElement("input");
          input.type = kind === "number" ? "number" : kind === "boolean" ? "checkbox" : "text";
          if (kind === "number") input.step = "any";
        }
        input.dataset.k = f.name;
        input.addEventListener("change", () => {
          let v = input.type === "checkbox" ? input.checked : input.value;
          if (kind === "number") v = v === "" ? undefined : num(v, undefined);
          this._emit({ ...this.data, [f.name]: v });
        });
        if (kind === "boolean") lab.append(input, " " + this.label(f.name));
        else lab.append(this.label(f.name), input);
        grid.appendChild(lab);
      });
      this.host.appendChild(grid);
    }
    this.host.querySelectorAll("[data-k]").forEach((inp) => {
      if (this.host.getRootNode().activeElement === inp) return;
      const v = this.data[inp.dataset.k];
      if (inp.type === "checkbox") inp.checked = v === true;
      else inp.value = v ?? "";
    });
  }
}

class WaveTankCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._on = {};
    this._boxes = {};
  }

  setConfig(config) {
    // our own change coming back from Home Assistant: nothing to rebuild
    if (this._rendered && JSON.stringify(config) === JSON.stringify(this._config)) return;
    this._config = { ...config };
    for (const f of FEATURES) if (this._on[f] === undefined) this._on[f] = this._has(f);
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    for (const b of Object.values(this._boxes)) b.setHass(hass);
    this._renderAlertStatus();
    if (this._exBoxes) this._exBoxes.forEach((x) => x.form && (x.form.hass = hass));
    if (this._mkBoxes) this._mkBoxes.forEach((x) => x.fb && x.fb.setHass(hass));
    if (first) this._render();
  }

  async connectedCallback() {
    // ha-form is lazy-loaded by Home Assistant; make sure it exists.
    if (!customElements.get("ha-form") && window.loadCardHelpers) {
      try {
        const helpers = await window.loadCardHelpers();
        const card = await helpers.createCardElement({ type: "entities", entities: [] });
        await card.constructor.getConfigElement();
      } catch (e) {
        /* ignore */
      }
    }
    this._render();
  }

  /** Is a feature already configured? Then its switch starts on. */
  _has(f) {
    const c = this._config;
    if (f === "design") return !!c.design && c.design !== "none";
    if (f === "extras") return Array.isArray(c.extras) && c.extras.length > 0;
    if (f === "markers") return Array.isArray(c.markers) && c.markers.length > 0;
    return c[f] !== undefined && c[f] !== null && c[f] !== false;
  }

  /** Flat view of the config for the forms (nested alert / scale / trend become alert_*, scale_*, trend_*). */
  _flat() {
    const c = this._config;
    const obj = (v, short) => (typeof v === "object" && v ? v : short && typeof v === "string" ? { [short]: v } : {});
    const al = obj(c.alert);
    const sc = obj(c.scale);
    const tr = obj(c.trend, "period");
    const sn = obj(c.snow);
    const free = {};
    if (c.value_position === "custom") Object.assign(free, { value_x: 50, value_y: 50 });
    if (c.extras_position === "custom") Object.assign(free, { extras_x: 50, extras_y: 100 });
    if (c.tank_align === "custom") Object.assign(free, { tank_x: 50, tank_y: 50 });
    const f = { ...DEFAULTS, design: "none", ...free, ...c };
    for (const k of ["alert", "scale", "trend", "snow", "markers", "extras", "thresholds"]) delete f[k];
    const lim = { min: c.min ?? DEFAULTS.min, max: c.max ?? DEFAULTS.max, alert_below: al.below, alert_above: al.above };
    for (const [k, v] of Object.entries(lim)) {
      const r = refOf(v);
      f[k + "_mode"] = r ? "entity" : "number";
      f[k] = r ? undefined : v;
      f[k + "_entity"] = r ? r.entity : undefined;
      f[k + "_attribute"] = r ? r.attribute : undefined;
    }
    Object.assign(f, {
      alert_percent: al.percent === true,
      alert_line: al.line !== false,
      alert_icon: al.icon !== false,
      scale_unit: sc.unit || (sc.step || (Array.isArray(sc.values) ? sc.values.length : sc.values) ? "value" : "percent"),
      scale_step: sc.step,
      scale_values: Array.isArray(sc.values) ? sc.values.join(", ") : sc.values ?? "",
      scale_numbers: sc.numbers !== false,
      scale_side: sc.side === "left" ? "left" : "right",
      trend_period: tr.period || "24h",
      trend_unit: tr.unit === "percent" ? "percent" : "sensor",
      snow_count: sn.count ?? 30,
      snow_speed: sn.speed ?? 1,
      snow_size: sn.size ?? 1,
      snow_color: sn.color || "#ffffff",
      snow_pile: sn.pile !== false,
    });
    return f;
  }

  /** A limit field: "Number / Entity" switch, then the number, or the entity (+ attribute). */
  _limitFields(field) {
    const L = (k) => t(this._hass, k);
    const raw = field.startsWith("alert_") ? (typeof this._config.alert === "object" && this._config.alert ? this._config.alert[field.slice(6)] : undefined) : this._config[field];
    const r = refOf(raw);
    const mode = { name: field + "_mode", selector: this._sel([{ value: "number", label: L("mode_number") }, { value: "entity", label: L("mode_entity") }]) };
    if (!r) return [{ type: "grid", name: "", schema: [mode, { name: field, selector: { number: { mode: "box", step: "any" } } }] }];
    return [
      { type: "grid", name: "", schema: [mode, { name: field + "_entity", selector: { entity: { domain: ["sensor", "input_number", "number", "counter"] } } }] },
      ...(r.entity ? [{ name: field + "_attribute", selector: { attribute: { entity_id: r.entity } }, context: { filter_entity: field + "_entity" } }] : []),
    ];
  }

  _sel(options, mode = "dropdown") {
    return { select: { mode, options } };
  }

  _coreSchema() {
    const L = (k) => t(this._hass, k);
    const c = this._config;
    return [
      { name: "entity", required: true, selector: { entity: { domain: ["sensor", "input_number", "number", "counter"] } } },
      { name: "name", selector: { text: {} } },
      ...this._limitFields("min"),
      ...this._limitFields("max"),
      { name: "shape", selector: this._sel(Object.keys(SHAPES).map((v) => ({ value: v, label: L(v) }))) },
      ...(c.shape === "horizontal_dished"
        ? [
            {
              type: "grid",
              name: "",
              schema: [
                { name: "tank_diameter", selector: { number: { mode: "box", min: 0, step: "any" } } },
                { name: "tank_length", selector: { number: { mode: "box", min: 0, step: "any" } } },
              ],
            },
          ]
        : []),
      ...(["round", "horizontal", "horizontal_dished"].includes(c.shape) || c.by_volume ? [{ name: "by_volume", selector: { boolean: {} } }] : []),
    ];
  }

  _designSchema() {
    const L = (k) => t(this._hass, k);
    const d = this._config.design;
    return [
      { name: "design", selector: this._sel(["none", ...DESIGNS].map((v) => ({ value: v, label: L(v) }))) },
      ...(d && d !== "none"
        ? [
            {
              type: "grid",
              name: "",
              schema: [
                ...(d === "neon" ? [{ name: "glow", selector: { number: { min: 0, max: 1, step: 0.1, mode: "slider" } } }] : []),
                { name: "shine", selector: { boolean: {} } },
                { name: "tile", selector: { boolean: {} } },
              ],
            },
          ]
        : []),
    ];
  }

  _extrasPosSchema() {
    const L = (k) => t(this._hass, k);
    return [
      { name: "extras_position", selector: this._sel(EXTRA_POS.map((v) => ({ value: v, label: L(v) }))) },
      ...(this._config.extras_position === "custom"
        ? [
            { name: "extras_x", selector: SLIDER_PCT },
            { name: "extras_y", selector: SLIDER_PCT },
          ]
        : []),
    ];
  }

  _alertSchema() {
    return [
      ...this._limitFields("alert_below"),
      ...this._limitFields("alert_above"),
      {
        type: "grid",
        name: "",
        schema: [
          { name: "alert_percent", selector: { boolean: {} } },
          { name: "alert_icon", selector: { boolean: {} } },
          { name: "alert_line", selector: { boolean: {} } },
        ],
      },
    ];
  }

  _scaleSchema() {
    const L = (k) => t(this._hass, k);
    return [
      {
        type: "grid",
        name: "",
        schema: [
          { name: "scale_unit", selector: this._sel([{ value: "value", label: L("unit_value") }, { value: "percent", label: L("unit_percent") }]) },
          { name: "scale_side", selector: this._sel([{ value: "right", label: L("right") }, { value: "left", label: L("left") }]) },
          { name: "scale_numbers", selector: { boolean: {} } },
          { name: "scale_step", selector: { number: { mode: "box", min: 0, step: "any" } } },
        ],
      },
      { name: "scale_values", selector: { text: {} } },
    ];
  }

  _trendSchema() {
    const L = (k) => t(this._hass, k);
    const cur = this._flat().trend_period;
    const periods = Object.keys(TREND_PERIODS).map((v) => ({ value: v, label: L(TREND_PERIODS[v]) }));
    if (!TREND_PERIODS[cur]) periods.push({ value: cur, label: cur });
    return [
      {
        type: "grid",
        name: "",
        schema: [
          { name: "trend_period", selector: this._sel(periods) },
          { name: "trend_unit", selector: this._sel([{ value: "sensor", label: L("trend_sensor") }, { value: "percent", label: L("trend_percent") }]) },
        ],
      },
    ];
  }

  _snowSchema() {
    return [
      {
        type: "grid",
        name: "",
        schema: [
          { name: "snow_count", selector: { number: { min: 5, max: 100, step: 5, mode: "slider" } } },
          { name: "snow_speed", selector: { number: { min: 0.3, max: 3, step: 0.1, mode: "slider" } } },
          { name: "snow_size", selector: { number: { min: 0.5, max: 3, step: 0.1, mode: "slider" } } },
          { name: "snow_color", selector: { text: {} } },
          { name: "snow_pile", selector: { boolean: {} } },
        ],
      },
    ];
  }

  _advValuesSchema() {
    const L = (k) => t(this._hass, k);
    const c = this._config;
    return [
      { name: "attribute", selector: { attribute: { entity_id: c.entity } }, context: { filter_entity: "entity" } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "unit", selector: { text: {} } },
          { name: "decimals", selector: { number: { mode: "box", min: 0, max: 6, step: 1 } } },
          { name: "show_name", selector: { boolean: {} } },
          { name: "show_value", selector: { boolean: {} } },
          { name: "display", selector: this._sel(["value", "percent", "both"].map((v) => ({ value: v, label: L(v) }))) },
          { name: "value_position", selector: this._sel(VALUE_POS.map((v) => ({ value: v, label: L(v) }))) },
        ],
      },
      ...(c.value_position === "custom"
        ? [
            { name: "value_x", selector: SLIDER_PCT },
            { name: "value_y", selector: SLIDER_PCT },
            { name: "value_size", selector: { number: { min: 8, max: 200, step: 1, mode: "box", unit_of_measurement: "px" } } },
          ]
        : []),
    ];
  }

  _advSizeSchema() {
    const L = (k) => t(this._hass, k);
    const c = this._config;
    return [
      {
        type: "grid",
        name: "",
        schema: [
          { name: "tank_width", selector: { text: {} } },
          { name: "tank_height", selector: { text: {} } },
          { name: "tank_align", selector: this._sel(TANK_ALIGN.map((v) => ({ value: v, label: L(v) }))) },
          ...(c.tank_align === "custom" ? [] : [{ name: "tank_valign", selector: this._sel(TANK_VALIGN.map((v) => ({ value: v, label: L(v) }))) }]),
          { name: "tank_stretch", selector: { boolean: {} } },
        ],
      },
      ...(c.tank_align === "custom"
        ? [
            { name: "tank_x", selector: SLIDER_PCT },
            { name: "tank_y", selector: SLIDER_PCT },
          ]
        : []),
    ];
  }

  _advWavesSchema() {
    const L = (k) => t(this._hass, k);
    return [
      {
        type: "grid",
        name: "",
        schema: [
          { name: "wave_style", selector: this._sel(WAVE_STYLES.map((v) => ({ value: v, label: L(v) }))) },
          { name: "wave_speed", selector: { number: { min: 0, max: 3, step: 0.1, mode: "slider" } } },
          { name: "wave_height", selector: { number: { min: 0, max: 20, step: 1, mode: "slider" } } },
          { name: "height", selector: { number: { min: 80, max: 600, step: 10, mode: "box", unit_of_measurement: "px" } } },
          { name: "bubbles", selector: { boolean: {} } },
        ],
      },
    ];
  }

  _markerSchema(kind, entity) {
    const L = (k) => t(this._hass, k);
    return [
      {
        type: "grid",
        name: "",
        schema: [
          { name: "label", selector: { text: {} } },
          { name: "kind", selector: this._sel(["value", "percent", "entity"].map((v) => ({ value: v, label: L("kind_" + v) }))) },
        ],
      },
      kind === "entity"
        ? {
            type: "grid",
            name: "",
            schema: [
              { name: "entity", required: true, selector: { entity: { domain: ["sensor", "input_number", "number", "counter"] } } },
              { name: "attribute", selector: { attribute: { entity_id: entity } }, context: { filter_entity: "entity" } },
            ],
          }
        : kind === "percent"
        ? { name: "percent", selector: SLIDER_PCT }
        : { name: "value", selector: { number: { mode: "box", step: "any" } } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "style", selector: this._sel(MARKER_STYLES.map((v) => ({ value: v, label: L(v) }))) },
        ],
      },
    ];
  }

  _extraSchema(entity) {
    return [
      { name: "entity", required: true, selector: { entity: {} } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "name", selector: { text: {} } },
          { name: "icon", selector: { icon: {} }, context: { icon_entity: "entity" } },
          { name: "attribute", selector: { attribute: { entity_id: entity } }, context: { filter_entity: "entity" } },
          { name: "unit", selector: { text: {} } },
          { name: "decimals", selector: { number: { mode: "box", min: 0, max: 6, step: 1 } } },
          { name: "color_by", selector: { boolean: {} } },
        ],
      },
    ];
  }

  /** Limit sub-fields (_mode / _entity / _attribute / number) → one config value: number, {entity, attribute} or undefined. */
  _mergeLimits(ch) {
    const out = {};
    const cur = { ...this._config };
    const al = typeof cur.alert === "object" && cur.alert ? cur.alert : {};
    const old = { min: cur.min, max: cur.max, alert_below: al.below, alert_above: al.above };
    for (const [k, v] of Object.entries(ch)) {
      const m = k.match(/^(min|max|alert_below|alert_above)(_mode|_entity|_attribute)?$/);
      if (!m) {
        out[k] = v;
        continue;
      }
      const f = m[1];
      const base = f in out ? out[f] : old[f];
      const r = refOf(base);
      const empty = v === "" || v === undefined || v === null;
      if (!m[2]) out[f] = empty ? undefined : v;
      else if (m[2] === "_mode") out[f] = v === "entity" ? { entity: r ? r.entity : "" } : undefined;
      else if (m[2] === "_entity") out[f] = { entity: empty ? "" : v, ...(r && r.attribute && !empty ? { attribute: r.attribute } : {}) };
      else {
        const o = { entity: r ? r.entity : "" };
        if (!empty) o.attribute = v;
        out[f] = o;
      }
    }
    return out;
  }

  /** A change in one of the forms (flat keys) → new config. */
  _onChange(ch) {
    ch = this._mergeLimits(ch);
    const next = { ...this._config };
    for (const [k, v] of Object.entries(ch)) {
      const empty = v === "" || v === undefined || v === null;
      if (NESTED[k]) {
        const [o, p, dflt] = NESTED[k];
        const cur = next[o];
        const obj = typeof cur === "object" && cur ? { ...cur } : typeof cur === "string" ? { period: cur } : {};
        let val = v;
        if (k === "scale_values") {
          val = String(v ?? "")
            .split(/[;,]/)
            .map((x) => num(x.trim(), NaN))
            .filter(Number.isFinite);
          if (!val.length) val = undefined;
        }
        if (val === undefined || val === null || val === "" || val === dflt) delete obj[p];
        else obj[p] = val;
        next[o] = obj;
      } else if (k === "design") {
        if (empty || v === "none") delete next.design;
        else next.design = v;
      } else if (empty) delete next[k];
      else next[k] = v;
    }
    const al = next.alert;
    if (al && typeof al === "object" && al.below === undefined && al.above === undefined) delete next.alert;
    this._fire(next);
  }

  /** Switching a feature on gives it a first, visible setting; switching off only hides it. */
  _enable(f) {
    const c = this._config;
    const next = { ...c };
    const min = resolveNum(c.min, this._hass, 0);
    const max = resolveNum(c.max, this._hass, 100);
    if (f === "scale" && (c.scale === undefined || c.scale === null)) next.scale = {};
    else if (f === "trend" && (c.trend === undefined || c.trend === null)) next.trend = { period: "24h" };
    else if (f === "alert" && (c.alert === undefined || c.alert === null)) next.alert = { below: Math.round((min + (max - min) * 0.2) * 100) / 100 };
    else if (f === "snow" && (c.snow === undefined || c.snow === null)) next.snow = {};
    else if (f === "markers" && !(Array.isArray(c.markers) && c.markers.length)) next.markers = [{ percent: 20, style: "dashed" }];
    else return;
    this._fire(next);
    this._render();
  }

  _render() {
    if (!this.shadowRoot) return;
    const L = (k) => t(this._hass, k);
    if (!this._root) {
      const feat = (f, inner) =>
        `<div class="feat" data-f="${f}"><label class="sw"><input type="checkbox" data-f="${f}"><span class="track"></span><span class="ft"></span></label><div class="body" hidden>${inner}</div></div>`;
      this.shadowRoot.innerHTML = `
        <style>
          :host { display: block; position: relative; }
          .th-title { font-weight: 500; margin: 20px 0 4px; }
          .hint { font-size: 0.85em; color: var(--secondary-text-color); margin-bottom: 8px; }
          .row { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
          .row input[type=number], .row input[type=text] {
            flex: 1; min-width: 0; padding: 8px; border-radius: 6px;
            border: 1px solid var(--divider-color, #ccc);
            background: var(--card-background-color, #fff); color: var(--primary-text-color);
            font: inherit;
          }
          .row input[type=color] { width: 40px; height: 36px; border: none; background: none; padding: 0; cursor: pointer; }
          button {
            font: inherit; cursor: pointer; border-radius: 6px; padding: 6px 12px;
            border: 1px solid var(--divider-color, #ccc); background: transparent; color: var(--primary-color);
          }
          button.del { color: var(--error-color, #db4437); padding: 6px 10px; }
          .extra { border: 1px solid var(--divider-color, #ccc); border-radius: 8px; padding: 8px 12px 12px; margin-bottom: 10px; }
          .extra-head { display: flex; justify-content: space-between; align-items: center; font-weight: 500; margin-bottom: 6px; }
          .extra .hint { margin: 10px 0 6px; }
          .fallback { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
          .fallback label { display: flex; flex-direction: column; font-size: 0.85em; color: var(--secondary-text-color); gap: 2px; }
          .fallback label.cb { flex-direction: row; align-items: center; gap: 6px; }
          .fallback input[type=text], .fallback input[type=number], .fallback select {
            padding: 6px 8px; border-radius: 6px; border: 1px solid var(--divider-color, #ccc);
            background: var(--card-background-color, #fff); color: var(--primary-text-color); font: inherit;
          }
          .feat { border-top: 1px solid var(--divider-color, rgba(127,127,127,.3)); margin-top: 14px; padding-top: 10px; }
          .feat .body { padding-top: 10px; }
          .feat .body[hidden], details:not([open]) > .adv-body { display: none; }
          .sw { position: relative; display: flex; align-items: center; gap: 10px; cursor: pointer; font-weight: 500; user-select: none; }
          .sw input { position: absolute; left: 0; top: 0; width: 1px; height: 1px; margin: 0; opacity: 0; pointer-events: none; }
          .sw .track { flex: none; width: 36px; height: 20px; border-radius: 10px; background: var(--disabled-text-color, #9e9e9e); position: relative; transition: background .15s; }
          .sw .track::after { content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.4); transition: left .15s; }
          .sw input:checked + .track { background: var(--primary-color, #03a9f4); }
          .sw input:checked + .track::after { left: 18px; }
          .sw input:focus-visible + .track { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
          .crow { margin-top: 8px; }
          .crow .cl { font-size: 0.85em; color: var(--secondary-text-color); }
          .crow .row { margin-bottom: 0; }
          .al-status { margin-top: 10px; padding: 8px 10px; border-radius: 6px; font-size: 0.9em; background: var(--secondary-background-color, rgba(127,127,127,.12)); }
          .al-status:empty { display: none; }
          .al-status.on { background: var(--error-color, #db4437); color: #fff; font-weight: 500; }
          details.adv { border-top: 1px solid var(--divider-color, rgba(127,127,127,.3)); margin-top: 14px; padding-top: 10px; }
          details.adv > summary { cursor: pointer; font-weight: 500; }
          .adv-body .th-title:first-child { margin-top: 12px; }
        </style>
        <div id="core"></div>
        <div class="th-title color-title"></div>
        <div class="row" id="colorrow">
          <input type="color" id="cpick">
          <input type="text" id="ctext" placeholder="#2196f3">
        </div>
        <div class="th-title thr-title"></div>
        <div class="hint thr-hint"></div>
        <div id="th"></div>
        <button id="add"></button>
        ${feat("design", `<div id="f-design"></div>`)}
        ${feat("extras", `<div class="hint ex-hint"></div><div id="f-expos"></div><div id="extras"></div><button id="add-extra"></button>`)}
        ${feat("markers", `<div class="hint mk-hint"></div><div id="markers"></div><button id="add-marker"></button>`)}
        ${feat("alert", `<div class="hint al-hint"></div><div id="f-alert"></div><div id="al-color"></div><div class="al-status" id="al-status"></div>`)}
        ${feat("scale", `<div class="hint sc-hint"></div><div id="f-scale"></div>`)}
        ${feat("trend", `<div class="hint tr-hint"></div><div id="f-trend"></div>`)}
        ${feat("snow", `<div class="hint sn-hint"></div><div id="f-snow"></div>`)}
        <details class="adv"><summary class="adv-sum"></summary><div class="adv-body">
          <div class="th-title adv-t1"></div><div id="f-adv1"></div>
          <div class="th-title adv-t2"></div><div id="f-adv2"></div>
          <div class="th-title adv-t3"></div><div id="f-adv3"></div>
        </div></details>
      `;
      this._root = true;
      const $ = (id) => this.shadowRoot.getElementById(id);
      const mk = (id) => (this._boxes[id] = new FormBox($(id), (k) => t(this._hass, k), (ch) => this._onChange(ch)));
      ["core", "f-design", "f-expos", "f-alert", "f-scale", "f-trend", "f-snow", "f-adv1", "f-adv2", "f-adv3"].forEach(mk);
      const pick = $("cpick");
      const text = $("ctext");
      pick.addEventListener("input", () => {
        text.value = pick.value;
        this._setColor(pick.value);
      });
      text.addEventListener("change", () => {
        this._setColor(text.value.trim());
        this._syncColor();
      });
      $("add").addEventListener("click", () => {
        const list = [...(this._config.thresholds || [])];
        const last = list.length ? num(list[list.length - 1].value, 0) : resolveNum(this._config.min, this._hass, 0);
        list.push({ value: last + 10, color: "#ff9800" });
        this._setThresholds(list);
      });
      $("add-extra").addEventListener("click", () => this._setExtras([...this._extrasList(), { entity: "" }]));
      $("add-marker").addEventListener("click", () => this._setMarkers([...this._markersList(), { percent: 50, style: "dashed" }]));
      this.shadowRoot.querySelectorAll(".sw").forEach((lab) =>
        // a mouse click must not focus the hidden checkbox: focusing makes the browser scroll the dialog
        lab.addEventListener("mousedown", (ev) => ev.preventDefault())
      );
      this.shadowRoot.querySelectorAll(".sw input").forEach((cb) =>
        cb.addEventListener("change", () => {
          const f = cb.dataset.f;
          const keep = this._saveScroll();
          this._on[f] = cb.checked;
          if (cb.checked) this._enable(f);
          this._applyVis();
          keep();
        })
      );
    }

    const $ = (id) => this.shadowRoot.getElementById(id);
    const q = (sel) => this.shadowRoot.querySelector(sel);
    q(".color-title").textContent = L("color");
    q(".thr-title").textContent = L("thresholds");
    q(".thr-hint").textContent = L("thresholds_hint");
    $("add").textContent = `+ ${L("add_threshold")}`;
    q(".ex-hint").textContent = L("extras_hint");
    $("add-extra").textContent = `+ ${L("add_extra")}`;
    q(".mk-hint").textContent = L("markers_hint");
    $("add-marker").textContent = `+ ${L("add_marker")}`;
    q(".al-hint").textContent = L("alert_hint");
    q(".sc-hint").textContent = L("scale_hint");
    q(".tr-hint").textContent = L("trend_hint");
    q(".sn-hint").textContent = L("snow_hint");
    q(".adv-sum").textContent = L("advanced");
    q(".adv-t1").textContent = L("adv_values");
    q(".adv-t2").textContent = L("adv_size");
    q(".adv-t3").textContent = L("adv_waves");
    this.shadowRoot.querySelectorAll(".feat").forEach((el) => (el.querySelector(".ft").textContent = L("f_" + el.dataset.f)));

    const flat = this._flat();
    const B = this._boxes;
    B.core.set(this._coreSchema(), flat, this._hass);
    B["f-design"].set(this._designSchema(), flat, this._hass);
    B["f-expos"].set(this._extrasPosSchema(), flat, this._hass);
    B["f-alert"].set(this._alertSchema(), flat, this._hass);
    B["f-scale"].set(this._scaleSchema(), flat, this._hass);
    B["f-trend"].set(this._trendSchema(), flat, this._hass);
    B["f-snow"].set(this._snowSchema(), flat, this._hass);
    B["f-adv1"].set(this._advValuesSchema(), flat, this._hass);
    B["f-adv2"].set(this._advSizeSchema(), flat, this._hass);
    B["f-adv3"].set(this._advWavesSchema(), flat, this._hass);

    this._acolor = this._acolor || this._colorField($("al-color"), "alert_color", () => (typeof this._config.alert === "object" && this._config.alert ? this._config.alert.color : ""), (v) => this._setAlertColor(v), "#f44336");
    this._acolor.sync();
    this._renderAlertStatus();
    this._applyVis();
    this._syncColor();
    this._renderThresholds();
    this._renderExtras();
    this._renderMarkers();
    this._rendered = true;
  }

  /** Remember the scroll position of every scrollable ancestor; the returned function restores it
   *  (now and while Home Assistant re-renders the editor and the preview). */
  _saveScroll() {
    const list = [];
    let n = this;
    while (n) {
      if (n.scrollTop > 0 || n.scrollLeft > 0) list.push([n, n.scrollTop, n.scrollLeft]);
      n = n.assignedSlot || n.parentElement || (n.getRootNode && n.getRootNode().host) || null;
    }
    const doc = document.scrollingElement;
    if (doc && doc.scrollTop > 0) list.push([doc, doc.scrollTop, doc.scrollLeft]);
    const restore = () => list.forEach(([el, y, x]) => {
      if (Math.abs(el.scrollTop - y) > 1) el.scrollTop = y;
      if (Math.abs(el.scrollLeft - x) > 1) el.scrollLeft = x;
    });
    return () => {
      restore();
      requestAnimationFrame(restore);
      [60, 200, 500].forEach((ms) => setTimeout(restore, ms));
    };
  }

  _applyVis() {
    this.shadowRoot.querySelectorAll(".feat").forEach((el) => {
      const on = !!this._on[el.dataset.f];
      el.querySelector(".body").hidden = !on;
      el.querySelector(".sw input").checked = on;
    });
  }

  _syncColor() {
    const text = this.shadowRoot.getElementById("ctext");
    const pick = this.shadowRoot.getElementById("cpick");
    const val = this._config.color ?? "";
    if (this.shadowRoot.activeElement !== text) text.value = val;
    pick.value = toHex(val || DEFAULTS.color, this) || DEFAULTS.color;
  }

  _setColor(value) {
    const next = { ...this._config };
    if (value) next.color = value;
    else delete next.color;
    this._fire(next);
  }

  _renderThresholds() {
    this._thresholdRows(this.shadowRoot.getElementById("th"), this._config.thresholds || [], (next, rerender) =>
      this._setThresholds(next, rerender)
    );
  }

  /** Render editable threshold rows into host; onChange(list, rerender) is called on edits. */
  _thresholdRows(host, list, onChange) {
    const L = (k) => t(this._hass, k);
    const sig = JSON.stringify(list);
    if (host._sig === sig) return;
    host._sig = sig;
    host.innerHTML = "";
    list.forEach((th, i) => {
      const row = document.createElement("div");
      row.className = "row";
      const hex = toHex(th.color, this);
      row.innerHTML = `
        <span>${escapeHtml(L("from"))}</span>
        <input type="number" step="any" value="${escapeHtml(th.value)}">
        <input type="color" value="${hex || "#ff9800"}">
        <input type="text" value="${escapeHtml(th.color)}">
        <button class="del" title="✕">✕</button>`;
      const [nIn, cIn, tIn] = row.querySelectorAll("input");
      const update = (patch) => {
        const next = list.map((x, j) => (j === i ? { ...x, ...patch } : x));
        list = next;
        host._sig = JSON.stringify(next);
        onChange(next, false);
      };
      nIn.addEventListener("change", () => update({ value: num(nIn.value, 0) }));
      cIn.addEventListener("input", () => {
        tIn.value = cIn.value;
        update({ color: cIn.value });
      });
      tIn.addEventListener("change", () => update({ color: tIn.value }));
      row.querySelector(".del").addEventListener("click", () => onChange(list.filter((_, j) => j !== i), true));
      host.appendChild(row);
    });
  }

  _setThresholds(list, rerender = true) {
    const next = { ...this._config };
    if (list.length) next.thresholds = list;
    else delete next.thresholds;
    this._fire(next);
    if (rerender) this._renderThresholds();
  }

  /** A color setting: color picker + CSS text field + clear button. */
  _colorField(host, labelKey, get, set, dflt) {
    const row = document.createElement("div");
    row.className = "crow";
    row.innerHTML = `<div class="cl"></div><div class="row"><input type="color"><input type="text" placeholder="${dflt}"><button class="del" title="✕">✕</button></div>`;
    const [pick, text] = row.querySelectorAll("input");
    const label = row.querySelector(".cl");
    const sync = () => {
      label.textContent = t(this._hass, labelKey);
      const v = get() || "";
      if (this.shadowRoot.activeElement !== text) text.value = v;
      pick.value = toHex(v || dflt, this) || dflt;
    };
    pick.addEventListener("input", () => {
      text.value = pick.value;
      set(pick.value);
    });
    text.addEventListener("change", () => {
      set(text.value.trim());
      sync();
    });
    row.querySelector(".del").addEventListener("click", () => {
      set("");
      text.value = "";
      sync();
    });
    host.appendChild(row);
    return { sync };
  }

  _setAlertColor(v) {
    const al = this._config.alert;
    if (!al || typeof al !== "object") return;
    const next = { ...al };
    if (v) next.color = v;
    else delete next.color;
    this._fire({ ...this._config, alert: next });
    this._renderAlertStatus();
  }

  /** Shows at which value the alert triggers and whether it is active right now. */
  _renderAlertStatus() {
    const el = this.shadowRoot && this.shadowRoot.getElementById("al-status");
    if (!el) return;
    const L = (k) => t(this._hass, k);
    const c = this._config;
    const al = c.alert && typeof c.alert === "object" ? c.alert : null;
    const below = al ? resolveNum(al.below, this._hass, null) : null;
    const above = al ? resolveNum(al.above, this._hass, null) : null;
    if (below === null && above === null && !(al && (refOf(al.below) || refOf(al.above)))) {
      el.textContent = "";
      el.classList.remove("on");
      return;
    }
    const so = this._hass?.states?.[c.entity];
    const raw = so ? (c.attribute ? so.attributes[c.attribute] : so.state) : undefined;
    const v = num(raw, null);
    const min = resolveNum(c.min, this._hass, 0);
    const max = resolveNum(c.max, this._hass, 100);
    const pctMode = al.percent === true;
    const unit = pctMode ? "%" : c.unit ?? (c.attribute ? "" : so?.attributes?.unit_of_measurement) ?? "";
    const lang = this._hass?.locale?.language || this._hass?.language || navigator.language;
    const fmt = (x) => {
      try {
        return new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(x);
      } catch (e) {
        return String(x);
      }
    };
    const u = unit ? " " + unit : "";
    const part = (x, op, ref) => (x !== null ? `${op} ${fmt(x)}${u}` : ref ? `${op} ?` : "");
    const lim = [part(below, "<", refOf(al.below)), part(above, ">", refOf(al.above))].filter(Boolean).join(" / ");
    let text = `${L("alert_at")}: ${lim}`;
    let active = false;
    if (v === null) text += ` · ${L("alert_nodata")}`;
    else {
      const cur = pctMode ? ((v - min) / (max - min || 1)) * 100 : v;
      active = (below !== null && cur < below) || (above !== null && cur > above);
      text += ` · ${L("alert_now")}: ${fmt(cur)}${u} → ${active ? L("alert_active") : L("alert_inactive")}`;
    }
    el.textContent = text;
    el.classList.toggle("on", active);
  }

  /* ----- markers ----- */

  _markersList() {
    return (Array.isArray(this._config.markers) ? this._config.markers : []).map((m) => ({ ...m }));
  }

  _setMarkers(list) {
    const next = { ...this._config };
    if (list.length) next.markers = list;
    else delete next.markers;
    this._fire(next);
    this._renderMarkers();
  }

  _markerKind(m) {
    return m.entity !== undefined ? "entity" : m.percent !== undefined ? "percent" : "value";
  }

  _patchMarker(i, ch) {
    const list = this._markersList();
    const m = { ...list[i] };
    const min = resolveNum(this._config.min, this._hass, 0);
    const max = resolveNum(this._config.max, this._hass, 100);
    for (const [k, v] of Object.entries(ch)) {
      if (k === "kind") {
        delete m.value;
        delete m.percent;
        delete m.entity;
        delete m.attribute;
        if (v === "percent") m.percent = 50;
        else if (v === "entity") m.entity = "";
        else m.value = Math.round(((min + max) / 2) * 100) / 100;
      } else m[k === "line_color" ? "color" : k] = v;
    }
    for (const k of Object.keys(m)) if (k !== "entity" && (m[k] === "" || m[k] === undefined || m[k] === null)) delete m[k];
    list[i] = m;
    const next = { ...this._config, markers: list };
    this._fire(next);
    if (ch.kind) this._renderMarkers();
  }

  _renderMarkers() {
    const host = this.shadowRoot.getElementById("markers");
    if (!host) return;
    const list = this._markersList();
    const L = (k) => t(this._hass, k);
    const kinds = list.map((m) => this._markerKind(m)).join(",");
    if (!this._mkBoxes || this._mkBoxes.length !== list.length || this._mkKinds !== kinds) {
      this._mkKinds = kinds;
      host.innerHTML = "";
      this._mkBoxes = list.map((_, i) => {
        const box = document.createElement("div");
        box.className = "extra";
        box.innerHTML = `<div class="extra-head"><span></span><button class="del" title="✕">✕</button></div><div class="mk-form"></div>`;
        box.querySelector(".del").addEventListener("click", () => this._setMarkers(this._markersList().filter((_, j) => j !== i)));
        const fb = new FormBox(box.querySelector(".mk-form"), (k) => t(this._hass, k), (ch) => this._patchMarker(i, ch));
        const cf = this._colorField(box, "line_color", () => (this._markersList()[i] || {}).color, (v) => this._patchMarker(i, { line_color: v }), "#e53935");
        host.appendChild(box);
        return { box, fb, cf };
      });
    }
    list.forEach((m, i) => {
      const { box, fb, cf } = this._mkBoxes[i];
      cf.sync();
      box.querySelector(".extra-head span").textContent = `${L("marker")} ${i + 1}`;
      const kind = this._markerKind(m);
      const data = { label: m.label, kind, value: m.value, percent: m.percent, entity: m.entity, attribute: m.attribute, style: m.style || "dashed" };
      fb.set(this._markerSchema(kind, m.entity), data, this._hass);
    });
  }

  /* ----- additional values (extras) ----- */

  _extrasList() {
    return (Array.isArray(this._config.extras) ? this._config.extras : []).map((e) => (typeof e === "string" ? { entity: e } : { ...e }));
  }

  _setExtras(list) {
    const next = { ...this._config };
    if (list.length) next.extras = list;
    else delete next.extras;
    this._fire(next);
    this._renderExtras();
  }

  _patchExtra(i, patch) {
    const list = this._extrasList();
    const e = { ...list[i], ...patch };
    for (const k of Object.keys(e)) if (e[k] === "" || e[k] === undefined || e[k] === null || e[k] === false) delete e[k];
    if (e.entity === undefined) e.entity = "";
    list[i] = e;
    const next = { ...this._config, extras: list };
    this._fire(next);
  }

  _renderExtras() {
    const host = this.shadowRoot.getElementById("extras");
    if (!host) return;
    const list = this._extrasList();
    const L = (k) => t(this._hass, k);
    const useForm = !!customElements.get("ha-form");
    if (!this._exBoxes || this._exBoxes.length !== list.length || this._exForm !== useForm) {
      host.innerHTML = "";
      this._exForm = useForm;
      this._exBoxes = list.map((_, i) => {
        const box = document.createElement("div");
        box.className = "extra";
        box.innerHTML = `
          <div class="extra-head"><span></span><button class="del" title="✕">✕</button></div>
          <div class="ex-form"></div>
          <div class="hint"></div>
          <div class="ex-th"></div>
          <button class="ex-add"></button>`;
        box.querySelector(".del").addEventListener("click", () => this._setExtras(this._extrasList().filter((_, j) => j !== i)));
        box.querySelector(".ex-add").addEventListener("click", () => {
          const th = [...(this._extrasList()[i].thresholds || [])];
          th.push({ value: th.length ? num(th[th.length - 1].value, 0) + 10 : 0, color: th.length ? "#e53935" : "#2196f3" });
          this._patchExtra(i, { thresholds: th });
          this._renderExtras();
        });
        const formHost = box.querySelector(".ex-form");
        let form = null;
        if (useForm) {
          form = document.createElement("ha-form");
          form.computeLabel = (s) => L(s.name);
          form.addEventListener("value-changed", (ev) => {
            ev.stopPropagation();
            const v = { ...ev.detail.value };
            const patch = {};
            for (const k of ["entity", "name", "icon", "attribute", "unit", "decimals", "color_by"]) patch[k] = v[k];
            this._patchExtra(i, patch);
          });
          formHost.appendChild(form);
        } else {
          formHost.innerHTML = `<div class="fallback">
            ${["entity", "name", "icon", "attribute", "unit", "decimals"]
              .map((k) => `<label>${escapeHtml(L(k))}<input type="${k === "decimals" ? "number" : "text"}" data-k="${k}"></label>`)
              .join("")}
            <label class="cb"><input type="checkbox" data-k="color_by"> ${escapeHtml(L("color_by"))}</label></div>`;
          formHost.querySelectorAll("input").forEach((inp) =>
            inp.addEventListener("change", () => {
              const k = inp.dataset.k;
              let val = inp.type === "checkbox" ? inp.checked : inp.value.trim();
              if (k === "decimals" && val !== "") val = num(val, undefined);
              this._patchExtra(i, { [k]: val });
            })
          );
        }
        host.appendChild(box);
        return { box, form };
      });
    }
    list.forEach((e, i) => {
      const { box, form } = this._exBoxes[i];
      box.querySelector(".extra-head span").textContent = `${L("extra")} ${i + 1}`;
      box.querySelector(".hint").textContent = L("extra_thresholds_hint");
      box.querySelector(".ex-add").textContent = `+ ${L("add_threshold")}`;
      if (form) {
        form.hass = this._hass;
        form.schema = this._extraSchema(e.entity);
        form.data = e;
      } else {
        box.querySelectorAll(".fallback input").forEach((inp) => {
          if (this.shadowRoot.activeElement === inp) return;
          const k = inp.dataset.k;
          if (inp.type === "checkbox") inp.checked = e[k] === true;
          else inp.value = e[k] ?? "";
        });
      }
      this._thresholdRows(box.querySelector(".ex-th"), e.thresholds || [], (th, rerender) => {
        this._patchExtra(i, { thresholds: th.length ? th : undefined });
        if (rerender) this._renderExtras();
      });
    });
  }

  _fire(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
    // Home Assistant sends the same config back through setConfig, which is ignored (see there): refresh here instead
    if (this._rendered) this._render();
  }
}

if (!customElements.get(CARD_TAG)) customElements.define(CARD_TAG, WaveTankCard);
if (!customElements.get(EDITOR_TAG)) customElements.define(EDITOR_TAG, WaveTankCardEditor);

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === CARD_TAG)) {
  window.customCards.push({
    type: CARD_TAG,
    name: "Wave Tank Card",
    description: "Animated liquid level with waves / Animierter Füllstand mit Wellen",
    preview: true,
    documentationURL: "https://github.com/OverGurke/wave-tank-card",
  });
}

console.info(
  `%c WAVE-TANK-CARD %c v${CARD_VERSION} `,
  "color:#fff;background:#2196f3;font-weight:700;border-radius:3px 0 0 3px",
  "color:#2196f3;background:#e3f2fd;font-weight:700;border-radius:0 3px 3px 0"
);
