/*!
 * Wave Tank Card for Home Assistant
 * Animated liquid level card with waves / Animierte Füllstandsanzeige mit Wellen
 * License: MIT
 */
const CARD_VERSION = "0.5.0";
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
    top: 13,
    bottom: 287,
  },
  cylinder: {
    w: 200,
    h: 300,
    outline: `<path d="M10,34 V266 A90,22 0 0 0 190,266 V34"/><ellipse cx="100" cy="34" rx="90" ry="22"/>`,
    clip: `<path d="M16,34 A84,17 0 0 1 184,34 V266 A84,17 0 0 1 16,266 Z"/>`,
    top: 17,
    bottom: 283,
  },
  round: {
    w: 200,
    h: 200,
    outline: `<circle cx="100" cy="100" r="94"/>`,
    clip: `<circle cx="100" cy="100" r="87"/>`,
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
    top: 13,
    bottom: 287,
    bubbleX: [0.42, 0.58],
  },
};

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
  },
};

const num = (v, fallback) => {
  const n = typeof v === "number" ? v : parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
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
        .d-glass .vessel::after { content: ""; position: absolute; left: 14%; right: 14%; bottom: -9px; height: 12px; background: radial-gradient(closest-side, rgba(0,0,0,.6), transparent); filter: blur(2px); pointer-events: none; }
        ha-card.lt.d-glass { background: linear-gradient(160deg, ${cm(14, "rgba(255,255,255,.7)")} 0%, ${cm(4, "rgba(255,255,255,.4)")} 100%); border: 1px solid rgba(0,0,0,.1); box-shadow: 0 6px 18px rgba(0,0,0,.14), inset 0 1px 0 rgba(255,255,255,.8); }
        .lt.d-glass .glass { fill: rgba(255,255,255,.35); stroke: rgba(0,0,0,.3); }
        .lt.d-glass .vessel::after { background: radial-gradient(closest-side, rgba(0,0,0,.25), transparent); }`;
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
    cfg.min = num(cfg.min, 0);
    cfg.max = num(cfg.max, 100);
    if (cfg.max === cfg.min) cfg.max = cfg.min + 1;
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
    cfg._tw = parseSize(cfg.tank_width);
    cfg._th = parseSize(cfg.tank_height);
    cfg.extras = (Array.isArray(cfg.extras) ? cfg.extras : [])
      .map((e) => (typeof e === "string" ? { entity: e } : e))
      .filter((e) => e && typeof e === "object" && e.entity)
      .map((e) => ({ ...e, thresholds: normThresholds(e.thresholds) }));
    this._colorExtra = cfg.extras.find((e) => e.color_by === true || e.color_by === "true") || null;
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
      });
      this._io.observe(this);
    }
    this._syncLoop();
    this._observe();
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
        ${fx ? designCss(c, id) : ""}
      </style>
      <ha-card${fx ? ` class="d-${c.design}${c.tile ? "" : " notile"}"` : ""}>
        ${c.show_name ? `<div class="name"></div>` : ""}
        <div class="vessel ${dur ? "" : "still"} ${real ? "real" : ""} ${js ? "js" : ""} ${c._layout ? "layout" : ""} ${c.tank_stretch ? "stretch" : ""}">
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
            <g class="gloss" clip-path="url(#clip-${id})">
              ${s.gloss ? s.gloss(s.w, s.h) : `<rect x="${s.w * 0.14}" y="0" width="${s.w * 0.08}" height="${s.h}" rx="${s.w * 0.04}"/>`}
            </g>
            ${fx ? fx.top : ""}
          </svg>
          ${valueIn || extrasIn ? `<div class="label">${valueIn ? `<div class="value"></div><div class="sub"></div>` : ""}${extrasIn ? extras : ""}</div>` : ""}
          </div>
          ${valueSide || extrasSide ? `<div class="label side">${valueSide ? `<div class="value"></div><div class="sub"></div>` : ""}${extrasSide ? extras : ""}</div>` : ""}
        </div>
        ${c.show_value && c.value_position === "below" ? `<div class="label below"><div class="value"></div><div class="sub"></div></div>` : ""}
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
      under: [q(".label.below"), q(".extras.under")].filter(Boolean),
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
    this._setLevel(0, false);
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
    if (!this._config?._layout || !this._els || !this._connected) return;
    if ("ResizeObserver" in window) {
      this._ro = new ResizeObserver(() => this._layout());
      this._ro.observe(this._els.vessel);
    }
    this._layout();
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

  _setLevel(pct, animate = true) {
    const s = SHAPES[this._config.shape];
    const A = this._config.wave_height;
    // Extend the range by the wave amplitude so 0 % is fully empty and 100 % fully full.
    const lo = s.bottom + A + 2;
    const hi = s.top - A - 2;
    if (this._config.by_volume && s.volume && pct > 0 && pct < 1) pct = s.volume(pct, this._config);
    const y = lo - pct * (lo - hi);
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
 * ------------------------------------------------------------------ */
class WaveTankCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
  }

  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (this._form) this._form.hass = hass;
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

  _schema() {
    const L = (k) => t(this._hass, k);
    return [
      {
        name: "entity",
        required: true,
        selector: { entity: { domain: ["sensor", "input_number", "number", "counter"] } },
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "name", selector: { text: {} } },
          { name: "attribute", selector: { attribute: { entity_id: this._config.entity } }, context: { filter_entity: "entity" } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "min", selector: { number: { mode: "box", step: "any" } } },
          { name: "max", selector: { number: { mode: "box", step: "any" } } },
          { name: "unit", selector: { text: {} } },
          { name: "decimals", selector: { number: { mode: "box", min: 0, max: 6, step: 1 } } },
        ],
      },
      {
        name: "shape",
        selector: {
          select: {
            mode: "dropdown",
            options: Object.keys(SHAPES).map((v) => ({ value: v, label: L(v) })),
          },
        },
      },
      ...(this._config.shape === "horizontal_dished"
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
      {
        type: "grid",
        name: "",
        schema: [
          { name: "tank_width", selector: { text: {} } },
          { name: "tank_height", selector: { text: {} } },
          {
            name: "tank_align",
            selector: { select: { mode: "dropdown", options: TANK_ALIGN.map((v) => ({ value: v, label: L(v) })) } },
          },
          ...(this._config.tank_align === "custom"
            ? []
            : [{ name: "tank_valign", selector: { select: { mode: "dropdown", options: TANK_VALIGN.map((v) => ({ value: v, label: L(v) })) } } }]),
          { name: "tank_stretch", selector: { boolean: {} } },
        ],
      },
      ...(this._config.tank_align === "custom"
        ? [
            { name: "tank_x", selector: { number: { min: 0, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } } },
            { name: "tank_y", selector: { number: { min: 0, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } } },
          ]
        : []),
      {
        name: "design",
        selector: { select: { mode: "dropdown", options: ["none", ...DESIGNS].map((v) => ({ value: v, label: L(v) })) } },
      },
      ...(this._config.design && this._config.design !== "none"
        ? [
            {
              type: "grid",
              name: "",
              schema: [
                ...(this._config.design === "neon" ? [{ name: "glow", selector: { number: { min: 0, max: 1, step: 0.1, mode: "slider" } } }] : []),
                { name: "shine", selector: { boolean: {} } },
                { name: "tile", selector: { boolean: {} } },
              ],
            },
          ]
        : []),
      {
        type: "grid",
        name: "",
        schema: [
          {
            name: "wave_style",
            selector: { select: { mode: "dropdown", options: WAVE_STYLES.map((v) => ({ value: v, label: L(v) })) } },
          },
          { name: "wave_speed", selector: { number: { min: 0, max: 3, step: 0.1, mode: "slider" } } },
          { name: "wave_height", selector: { number: { min: 0, max: 20, step: 1, mode: "slider" } } },
          { name: "height", selector: { number: { min: 80, max: 600, step: 10, mode: "box", unit_of_measurement: "px" } } },
          { name: "bubbles", selector: { boolean: {} } },
          { name: "by_volume", selector: { boolean: {} } },
        ],
      },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_name", selector: { boolean: {} } },
          { name: "show_value", selector: { boolean: {} } },
          {
            name: "display",
            selector: { select: { mode: "dropdown", options: ["value", "percent", "both"].map((v) => ({ value: v, label: L(v) })) } },
          },
          {
            name: "value_position",
            selector: { select: { mode: "dropdown", options: VALUE_POS.map((v) => ({ value: v, label: L(v) })) } },
          },
          {
            name: "extras_position",
            selector: { select: { mode: "dropdown", options: EXTRA_POS.map((v) => ({ value: v, label: L(v) })) } },
          },
        ],
      },
      ...(this._config.value_position === "custom"
        ? [
            { name: "value_x", selector: { number: { min: 0, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } } },
            { name: "value_y", selector: { number: { min: 0, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } } },
            { name: "value_size", selector: { number: { min: 8, max: 200, step: 1, mode: "box", unit_of_measurement: "px" } } },
          ]
        : []),
      ...(this._config.extras_position === "custom"
        ? [
            { name: "extras_x", selector: { number: { min: 0, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } } },
            { name: "extras_y", selector: { number: { min: 0, max: 100, step: 1, mode: "slider", unit_of_measurement: "%" } } },
          ]
        : []),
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

  _render() {
    if (!this.shadowRoot) return;
    if (!this._root) {
      this.shadowRoot.innerHTML = `
        <style>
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
          .fallback label.cb { flex-direction: row; align-items: center; gap: 6px; grid-column: 1 / -1; }
          .fallback input[type=text], .fallback input[type=number] {
            padding: 6px 8px; border-radius: 6px; border: 1px solid var(--divider-color, #ccc);
            background: var(--card-background-color, #fff); color: var(--primary-text-color); font: inherit;
          }
        </style>
        <div id="form"></div>
        <div class="th-title color-title"></div>
        <div class="row" id="colorrow">
          <input type="color" id="cpick">
          <input type="text" id="ctext" placeholder="#2196f3">
        </div>
        <div class="th-title"></div>
        <div class="hint"></div>
        <div id="th"></div>
        <button id="add"></button>
        <div class="th-title ex-title"></div>
        <div class="hint ex-hint"></div>
        <div id="extras"></div>
        <button id="add-extra"></button>
      `;
      this._root = true;
      const pick = this.shadowRoot.getElementById("cpick");
      const text = this.shadowRoot.getElementById("ctext");
      pick.addEventListener("input", () => {
        text.value = pick.value;
        this._setColor(pick.value);
      });
      text.addEventListener("change", () => {
        this._setColor(text.value.trim());
        this._syncColor();
      });
      this.shadowRoot.getElementById("add").addEventListener("click", () => {
        const list = [...(this._config.thresholds || [])];
        const last = list.length ? num(list[list.length - 1].value, 0) : num(this._config.min, 0);
        list.push({ value: last + 10, color: "#ff9800" });
        this._setThresholds(list);
      });
      this.shadowRoot.getElementById("add-extra").addEventListener("click", () => {
        this._setExtras([...this._extrasList(), { entity: "" }]);
      });
    }

    const L = (k) => t(this._hass, k);
    this.shadowRoot.querySelector(".th-title").textContent = L("thresholds");
    this.shadowRoot.querySelector(".hint").textContent = L("thresholds_hint");
    this.shadowRoot.getElementById("add").textContent = `+ ${L("add_threshold")}`;
    this.shadowRoot.querySelector(".ex-title").textContent = L("extras");
    this.shadowRoot.querySelector(".ex-hint").textContent = L("extras_hint");
    this.shadowRoot.getElementById("add-extra").textContent = `+ ${L("add_extra")}`;

    // ha-form (only available inside Home Assistant)
    const formHost = this.shadowRoot.getElementById("form");
    if (customElements.get("ha-form")) {
      if (!this._form) {
        this._form = document.createElement("ha-form");
        this._form.computeLabel = (s) => L(s.name);
        this._form.addEventListener("value-changed", (ev) => {
          ev.stopPropagation();
          const next = { ...this._config, ...ev.detail.value };
          if (this._config.color !== undefined) next.color = this._config.color;
          else delete next.color;
          for (const k of Object.keys(next)) if (next[k] === "" || next[k] === undefined) delete next[k];
          if (next.design === "none") delete next.design;
          this._fire(next);
        });
        formHost.appendChild(this._form);
      }
      this._form.hass = this._hass;
      this._form.schema = this._schema();
      const free = {};
      if (this._config.value_position === "custom") Object.assign(free, { value_x: 50, value_y: 50 });
      if (this._config.extras_position === "custom") Object.assign(free, { extras_x: 50, extras_y: 100 });
      if (this._config.tank_align === "custom") Object.assign(free, { tank_x: 50, tank_y: 50 });
      this._form.data = { ...DEFAULTS, design: "none", ...free, ...this._config };
    }

    this.shadowRoot.querySelector(".color-title").textContent = L("color");
    this._syncColor();
    this._renderThresholds();
    this._renderExtras();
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
    if (this._form) this._form.data = { ...DEFAULTS, ...next };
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
