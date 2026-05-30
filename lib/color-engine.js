function hexToHsl(hex) {
  hex = hex.replace('#', '');
  let r = parseInt(hex.substring(0, 2), 16) / 255;
  let g = parseInt(hex.substring(2, 4), 16) / 255;
  let b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s));
  l = Math.max(0, Math.min(100, l));
  const hNorm = h / 360, sNorm = s / 100, lNorm = l / 100;

  if (sNorm === 0) {
    const v = Math.round(lNorm * 255);
    return '#' + [v, v, v].map(c => c.toString(16).padStart(2, '0')).join('');
  }

  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };

  const q = lNorm < 0.5 ? lNorm * (1 + sNorm) : lNorm + sNorm - lNorm * sNorm;
  const p = 2 * lNorm - q;
  const r = Math.round(hue2rgb(p, q, hNorm + 1/3) * 255);
  const g = Math.round(hue2rgb(p, q, hNorm) * 255);
  const b = Math.round(hue2rgb(p, q, hNorm - 1/3) * 255);

  return '#' + [r, g, b].map(c => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('');
}

function lightenColor(hex, amount) {
  const hsl = hexToHsl(hex);
  hsl.l = Math.min(100, hsl.l + amount);
  return hslToHex(hsl.h, hsl.s, hsl.l);
}

function saturateColor(hex, amount) {
  const hsl = hexToHsl(hex);
  hsl.s = Math.max(0, Math.min(100, hsl.s + amount));
  return hslToHex(hsl.h, hsl.s, hsl.l);
}

function makeBranchGradient(hex) {
  const hsl = hexToHsl(hex);
  return {
    fill: hex,
    fillLight: hslToHex(hsl.h, hsl.s, Math.min(100, hsl.l + 12)),
    fillLighter: hslToHex(hsl.h, Math.max(0, hsl.s - 10), Math.min(100, hsl.l + 22)),
    fillLightest: hslToHex(hsl.h, Math.max(0, hsl.s - 15), Math.min(100, hsl.l + 32)),
    textOnFill: hsl.l < 55 ? '#FFFFFF' : '#1A1A1A',
    textOnFillLight: hsl.l + 12 < 55 ? '#FFFFFF' : '#2C2C2C',
    textOnFillLighter: '#2C2C2C',
    line: hex,
    lineLight: hslToHex(hsl.h, hsl.s, Math.min(100, hsl.l + 5))
  };
}

function contrastText(bgHex) {
  const hsl = hexToHsl(bgHex);
  return hsl.l < 55 ? '#FFFFFF' : '#1A1A1A';
}

module.exports = { hexToHsl, hslToHex, lightenColor, saturateColor, makeBranchGradient, contrastText };
