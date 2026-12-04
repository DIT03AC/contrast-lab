export type RGB = [number, number, number];

export function normalizeHex(input: string): string | null {
  let h = input.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(h)) h = h.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/.test(h) ? `#${h}` : null;
}

export function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}

export function rgbToHex([r, g, b]: RGB): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");
}

function channel(v: number) {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.x relative luminance. */
export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const checks = [
  { id: "aa", label: "AA", detail: "Body text", min: 4.5 },
  { id: "aa-large", label: "AA Large", detail: "18pt+ or 14pt bold", min: 3 },
  { id: "aaa", label: "AAA", detail: "Body text", min: 7 },
  { id: "aaa-large", label: "AAA Large", detail: "18pt+ or 14pt bold", min: 4.5 },
  { id: "ui", label: "UI", detail: "Icons, borders, focus rings", min: 3 },
] as const;

export function grade(ratio: number) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA18";
  return "Fail";
}

// HSL helpers for the "fix it" search.
function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb([h, s, l]: [number, number, number]): RGB {
  if (s === 0) return [l * 255, l * 255, l * 255];
  const hue = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255];
}

/**
 * Closest colour to `fg` (same hue and saturation, only lightness moves)
 * that reaches `target` against `bg`. Returns null if no lightness works.
 */
export function nearestPassing(fg: string, bg: string, target: number): string | null {
  if (contrast(fg, bg) >= target) return fg;
  const [h, s, l] = rgbToHsl(hexToRgb(fg));
  let best: string | null = null;
  let bestDist = Infinity;
  for (let i = 0; i <= 200; i++) {
    const nl = i / 200;
    const cand = rgbToHex(hslToRgb([h, s, nl]));
    if (contrast(cand, bg) >= target && Math.abs(nl - l) < bestDist) {
      bestDist = Math.abs(nl - l);
      best = cand;
    }
  }
  return best;
}

// Colour-vision simulation (Machado et al. 2009, severity 1.0), applied in linear RGB.
const matrices = {
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritanopia: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
} as const;

export type Vision = "normal" | keyof typeof matrices;
export const visions: { id: Vision; label: string }[] = [
  { id: "normal", label: "Typical" },
  { id: "protanopia", label: "Protanopia" },
  { id: "deuteranopia", label: "Deuteranopia" },
  { id: "tritanopia", label: "Tritanopia" },
];

export function simulate(hex: string, vision: Vision): string {
  if (vision === "normal") return hex;
  const m = matrices[vision];
  const lin = hexToRgb(hex).map(channel);
  const out = [0, 1, 2].map((row) => m[row * 3] * lin[0] + m[row * 3 + 1] * lin[1] + m[row * 3 + 2] * lin[2]);
  const toSrgb = (v: number) => {
    const c = Math.min(1, Math.max(0, v));
    return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  };
  return rgbToHex(out.map(toSrgb) as RGB);
}

/** Text colour (black or white) that reads best on `bg`. */
export function readableOn(bg: string) {
  return contrast("#000000", bg) >= contrast("#ffffff", bg) ? "#000000" : "#ffffff";
}
