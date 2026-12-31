/**
 * <reloj-solar> — reloj con sol interactivo que recorre el borde.
 * Web Component sin dependencias: funciona en HTML, React, Vue, Svelte, Angular…
 * Guía de uso: README.md
 */

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const DAY = 1440;
const N = 4.6;          // exponente de la superelipse (forma del cuerpo)
const HORIZON = -0.4;   // altura de la línea del horizonte (−1 arriba, 1 abajo)
const EXT = 1.9;        // el lienzo mide 1.9 veces el cuerpo, para que quepa el halo
const SAMPLES = 1440;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mod = (x, m) => ((x % m) + m) % m;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ───────────────────────── Textos ───────────────────────── */

const TEXT = {
  es: {
    night: 'Noche', dawn: 'Alba', sunrise: 'Amanecer', golden: 'Hora dorada', morning: 'Mañana',
    afternoon: 'Tarde', sunset: 'Atardecer', dusk: 'Crepúsculo',
    toSunset: '{t} al atardecer', toSunrise: '{t} al amanecer',
    lSunrise: 'Amanecer', lHeight: 'Altura sol', lDaylight: 'Luz de día', lSunset: 'Atardecer',
    slider: 'Hora del día. Arrastra el sol para recorrerla',
  },
  en: {
    night: 'Night', dawn: 'Dawn', sunrise: 'Sunrise', golden: 'Golden hour', morning: 'Morning',
    afternoon: 'Afternoon', sunset: 'Sunset', dusk: 'Dusk',
    toSunset: '{t} to sunset', toSunrise: '{t} to sunrise',
    lSunrise: 'Sunrise', lHeight: 'Sun height', lDaylight: 'Daylight', lSunset: 'Sunset',
    slider: 'Time of day. Drag the sun to scrub',
  },
};

/* Coordenadas aproximadas por zona horaria: así no hace falta pedir la ubicación. */
const ZONES = {
  'America/Lima': [-12.05, -77.04], 'America/Bogota': [4.71, -74.07], 'America/Guayaquil': [-2.19, -79.89],
  'America/Mexico_City': [19.43, -99.13], 'America/Monterrey': [25.69, -100.32], 'America/Tijuana': [32.51, -117.04],
  'America/Santiago': [-33.45, -70.67], 'America/Argentina/Buenos_Aires': [-34.6, -58.38], 'America/Buenos_Aires': [-34.6, -58.38],
  'America/Montevideo': [-34.9, -56.16], 'America/Asuncion': [-25.26, -57.58], 'America/La_Paz': [-16.49, -68.12],
  'America/Caracas': [10.48, -66.9], 'America/Panama': [8.98, -79.52], 'America/Costa_Rica': [9.93, -84.08],
  'America/Guatemala': [14.63, -90.51], 'America/El_Salvador': [13.69, -89.22], 'America/Tegucigalpa': [14.07, -87.19],
  'America/Managua': [12.11, -86.24], 'America/Santo_Domingo': [18.49, -69.93], 'America/Havana': [23.11, -82.37],
  'America/Puerto_Rico': [18.47, -66.11], 'America/Sao_Paulo': [-23.55, -46.63], 'America/New_York': [40.71, -74.01],
  'America/Chicago': [41.88, -87.63], 'America/Denver': [39.74, -104.99], 'America/Phoenix': [33.45, -112.07],
  'America/Los_Angeles': [34.05, -118.24], 'America/Toronto': [43.65, -79.38], 'America/Vancouver': [49.28, -123.12],
  'Europe/Madrid': [40.42, -3.7], 'Atlantic/Canary': [28.12, -15.43], 'Europe/Lisbon': [38.72, -9.14],
  'Europe/London': [51.51, -0.13], 'Europe/Paris': [48.86, 2.35], 'Europe/Berlin': [52.52, 13.4],
  'Europe/Rome': [41.9, 12.5], 'Europe/Amsterdam': [52.37, 4.9], 'Europe/Istanbul': [41.01, 28.98],
  'Europe/Moscow': [55.76, 37.62], 'Africa/Cairo': [30.04, 31.24], 'Africa/Johannesburg': [-26.2, 28.05],
  'Asia/Dubai': [25.2, 55.27], 'Asia/Baku': [40.41, 49.87], 'Asia/Kolkata': [28.61, 77.21], 'Asia/Calcutta': [28.61, 77.21],
  'Asia/Singapore': [1.35, 103.82], 'Asia/Hong_Kong': [22.32, 114.17], 'Asia/Shanghai': [31.23, 121.47],
  'Asia/Seoul': [37.57, 126.98], 'Asia/Tokyo': [35.68, 139.69], 'Australia/Sydney': [-33.87, 151.21],
  'Pacific/Auckland': [-36.85, 174.76],
};

/* ───────────────────────── Tiempo y sol ───────────────────────── */

function zoneClock(date, timeZone) {
  const p = {};
  for (const { type, value } of new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(date)) p[type] = +value;
  const local = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return {
    minutes: p.hour * 60 + p.minute + p.second / 60,
    offset: Math.round((local - Math.floor(date.getTime() / 1000) * 1000) / 60000),
    dayOfYear: Math.floor((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(p.year, 0, 1)) / 864e5) + 1,
  };
}

/** Amanecer, atardecer y altura del sol (fórmulas de NOAA). Minutos en hora local. */
function solarDay({ lat, lng, offset, dayOfYear, sunrise, sunset }) {
  const g = (TAU / 365) * (dayOfYear - 0.5);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const phi = clamp(lat, -89, 89) * RAD;
  const cosH = Math.cos(90.833 * RAD) / (Math.cos(phi) * Math.cos(dec)) - Math.tan(phi) * Math.tan(dec);
  const polar = cosH > 1 ? 'night' : cosH < -1 ? 'day' : null;
  const h0 = Math.acos(clamp(cosH, -0.9999, 0.9999));
  let noon = mod(720 - 4 * lng - eq + offset, DAY);
  let half = (h0 / RAD) * 4;
  const manual = sunrise != null && sunset != null;
  if (manual) { half = mod(sunset - sunrise, DAY) / 2; noon = mod(sunrise + half, DAY); }
  half = clamp(half, 1, DAY / 2 - 1);

  return {
    noon, half, polar: manual ? null : polar,
    sunrise: mod(noon - half, DAY), sunset: mod(noon + half, DAY), daylight: half * 2,
    altitude(t) {
      const x = mod(t - noon + DAY / 2, DAY) - DAY / 2;
      const a = Math.abs(x);
      const H = a <= half ? (a / half) * h0 : h0 + ((a - half) / (DAY / 2 - half)) * (Math.PI - h0);
      const h = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / RAD;
      return h + 0.833 * Math.exp(-Math.abs(h + 0.833) / 3); // refracción cerca del horizonte
    },
  };
}

const parseTime = (s) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec((s || '').trim());
  return m ? mod(+m[1] * 60 + +m[2], DAY) : null;
};
const pad = (n) => String(n).padStart(2, '0');
const clock = (t, h12) => {
  const m = mod(Math.round(t), DAY);
  const h = Math.floor(m / 60);
  return `${h12 ? h % 12 || 12 : pad(h)}:${pad(m % 60)}`;
};
const span = (t) => {
  const m = Math.round(t);
  const h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : `${m}m`;
};

/* ───────────────────────── Geometría del borde ───────────────────────── */

/* Puntos repartidos por longitud de arco, en sentido horario desde arriba al centro. */
const EDGE = (() => {
  const raw = [];
  const n = 7200;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const x = Math.sin(a), y = -Math.cos(a);
    const k = Math.pow(Math.pow(Math.abs(x), N) + Math.pow(Math.abs(y), N), -1 / N);
    raw.push([x * k, y * k]);
  }
  const len = [0];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const pts = [];
  for (let i = 0, j = 0; i < SAMPLES; i++) {
    const L = (i / SAMPLES) * len[n];
    while (len[j + 1] < L) j++;
    const f = (L - len[j]) / (len[j + 1] - len[j]);
    pts.push([lerp(raw[j][0], raw[j + 1][0], f), lerp(raw[j][1], raw[j + 1][1], f)]);
  }
  // fracción del perímetro (desde arriba) donde el borde cruza el horizonte
  const cross = pts.findIndex((p) => p[1] >= HORIZON) / SAMPLES;
  return { pts, cross };
})();

const edgeAt = (s) => {
  const i = mod(s, 1) * SAMPLES;
  const a = EDGE.pts[Math.floor(i) % SAMPLES], b = EDGE.pts[(Math.floor(i) + 1) % SAMPLES];
  const f = i - Math.floor(i);
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
};
const normalAt = ([x, y]) => {
  const nx = Math.sign(x) * Math.pow(Math.abs(x), N - 1), ny = Math.sign(y) * Math.pow(Math.abs(y), N - 1);
  const l = Math.hypot(nx, ny) || 1;
  return [nx / l, ny / l];
};

/* El día ocupa el arco sobre el horizonte y la noche el de abajo, dure lo que dure cada uno. */
const timeToEdge = (t, sun) => {
  const x = mod(t - sun.noon + DAY / 2, DAY) - DAY / 2;
  const a = Math.abs(x), c = EDGE.cross;
  const s = a <= sun.half ? (a / sun.half) * c : c + ((a - sun.half) / (DAY / 2 - sun.half)) * (0.5 - c);
  return x < 0 ? -s : s;
};
const edgeToTime = (s, sun) => {
  const u = mod(s + 0.5, 1) - 0.5;
  const a = Math.abs(u), c = EDGE.cross;
  const x = a <= c ? (a / c) * sun.half : sun.half + ((a - c) / (0.5 - c)) * (DAY / 2 - sun.half);
  return sun.noon + (u < 0 ? -x : x);
};
const nearestEdge = (x, y) => {
  let best = 0, bd = Infinity;
  for (let i = 0; i < SAMPLES; i++) {
    const p = EDGE.pts[i], d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best / SAMPLES;
};

/* ───────────────────────── Color según la altura del sol ───────────────────────── */

/* [altura, profundo, medio, núcleo, potencia] */
const EVENING = [
  [-60, [3, 12, 92], [12, 58, 236], [84, 190, 255], 0.7],
  [-18, [3, 10, 88], [12, 50, 230], [66, 164, 255], 0.76],
  [-7.5, [4, 20, 92], [14, 82, 232], [92, 200, 255], 0.9],
  [-5.6, [52, 8, 48], [160, 34, 74], [255, 120, 130], 0.86],
  [-4, [88, 9, 4], [222, 44, 14], [255, 118, 52], 0.88],
  [0, [98, 20, 4], [232, 78, 14], [255, 192, 72], 1.06],
  [4, [94, 36, 6], [226, 112, 24], [255, 208, 104], 1.02],
  [8, [58, 34, 12], [204, 134, 52], [255, 224, 150], 0.98],
  [15, [36, 28, 17], [178, 146, 88], [255, 240, 204], 0.96],
  [28, [33, 31, 29], [158, 151, 140], [255, 251, 244], 0.94],
];
const MORNING = [
  EVENING[0], EVENING[1],
  [-5.2, [4, 20, 92], [14, 82, 232], [92, 200, 255], 0.9],
  [-3.9, [50, 26, 48], [138, 84, 108], [238, 182, 178], 0.86],
  [-2.4, [66, 34, 18], [190, 116, 54], [255, 206, 128], 0.9],
  [1, [74, 42, 12], [208, 138, 54], [255, 224, 148], 0.98],
  [6, [46, 35, 21], [186, 148, 92], [255, 238, 200], 0.98],
  [15, [36, 32, 27], [166, 154, 134], [255, 248, 234], 0.95],
  EVENING[9],
];
function palette(alt, isMorning) {
  const K = isMorning ? MORNING : EVENING;
  if (alt <= K[0][0]) return K[0].slice(1);
  for (let i = 1; i < K.length; i++) {
    if (alt <= K[i][0]) {
      const f = (alt - K[i - 1][0]) / (K[i][0] - K[i - 1][0]);
      const mix = (a, b) => a.map((v, j) => lerp(v, b[j], f));
      return [mix(K[i - 1][1], K[i][1]), mix(K[i - 1][2], K[i][2]), mix(K[i - 1][3], K[i][3]), lerp(K[i - 1][4], K[i][4], f)];
    }
  }
  return K[K.length - 1].slice(1);
}
const rgba = (c, a) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join(',')},${a.toFixed(3)})`;
const mixc = (a, b, f) => a.map((v, i) => lerp(v, b[i], f));

/* ───────────────────────── Luz (WebGL compartido por todos los relojes) ───────────────────────── */

const FRAG = `
precision highp float;
uniform vec2 uRes, uLight;
uniform vec3 uDeep, uMid, uCore;
uniform float uPower, uGlow;
const float N = ${N.toFixed(1)};

vec3 ramp(float h){
  vec3 c = uDeep * smoothstep(0.0, 0.34, h);
  c = mix(c, uMid, smoothstep(0.22, 0.62, h));
  c = mix(c, uCore, smoothstep(0.55, 0.96, h));
  return mix(c, vec3(1.0), smoothstep(0.98, 1.4, h) * 0.95);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float wave(float a){ return 0.5 + 0.5 * sin(a * 13.0 + 1.3) * sin(a * 7.0 + 0.4) + 0.22 * sin(a * 29.0); }

void main(){
  vec2 p = (gl_FragCoord.xy / uRes * 2.0 - 1.0) * ${EXT.toFixed(2)};
  p.y = -p.y;
  float px = 2.0 * ${EXT.toFixed(2)} / uRes.x;
  vec2 q = max(abs(p), 1e-4);
  float f = pow(pow(q.x, N) + pow(q.y, N), 1.0 / N);
  vec2 g = pow(q / f, vec2(N - 1.0));
  float d = (f - 1.0) / length(g);
  vec2 v = p - uLight;
  float r = length(v);

  // Fuera: halo alrededor del sol y resplandor pegado al borde
  float o = max(d, 0.0);
  float hOut = 0.40 * exp(-o * 17.0) * exp(-r * r * 1.3)
             + 0.62 * exp(-r * 4.0)
             + 0.36 * exp(-o * 4.2) * exp(-r * 0.95);
  hOut *= uPower * uGlow * (1.0 - smoothstep(1.55, ${EXT.toFixed(2)}, max(q.x, q.y)));
  vec3 cOut = ramp(hOut) + vec3(0.085, 0.085, 0.095) * exp(-o * 9.0) * uGlow;
  float aOut = max(cOut.r, max(cOut.g, cOut.b));

  // Dentro: cristal oscuro bañado por la luz
  float i = max(-d, 0.0);
  float rays = 1.0 + 0.04 * (wave(atan(v.y, v.x)) - 0.5) * smoothstep(0.1, 0.5, r);
  float hIn = 0.61 * exp(-r * 0.62 - r * r * 0.5) * rays
            + 0.50 * exp(-i * 8.5) * exp(-r * r * 1.0)
            + 0.14 * exp(-i * 12.0) * exp(-r * 0.8)
            + 0.34 * exp(-r * r * 15.0);
  vec3 cIn = vec3(0.030, 0.030, 0.034) + ramp(hIn * uPower);
  cIn += vec3(0.13, 0.13, 0.142) * exp(-i * 11.0) * (0.45 + 0.55 * smoothstep(0.9, -0.9, p.y));

  // Filo del cristal
  float w = 0.005 + 0.013 * exp(-r * r * 2.6);
  float rim = exp(-abs(d + w * 0.5) / w);
  float lit = exp(-r * 0.5 - r * r * 0.28);
  vec3 edge = vec3(0.17, 0.17, 0.18) * exp(-abs(d + 0.004) / 0.005)
            + ramp(1.35 * lit * uPower) * rim * (0.2 + 0.7 * lit);

  float inside = smoothstep(px, -px, d);
  vec3 c = mix(cOut, cIn, inside) + edge * mix(uGlow * 0.8, 1.0, inside);
  float a = max(mix(aOut, 1.0, inside), max(c.r, max(c.g, c.b)));
  c += (hash(gl_FragCoord.xy) - 0.5) / 160.0 * min(a * 6.0, 1.0);
  a = clamp(a, 0.0, 1.0);
  gl_FragColor = vec4(clamp(c, 0.0, a), a);
}`;

let shared; // undefined = sin intentar, null = no disponible
function lightRenderer() {
  if (shared !== undefined) return shared;
  shared = null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const make = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  try {
    const prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    for (const k of ['uRes', 'uLight', 'uDeep', 'uMid', 'uCore', 'uPower', 'uGlow']) u[k] = gl.getUniformLocation(prog, k);
    canvas.addEventListener('webglcontextlost', () => { shared = undefined; }, { once: true });
    shared = (size, light, [deep, mid, core, power], glow) => {
      if (canvas.width !== size) canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
      gl.uniform2f(u.uRes, size, size);
      gl.uniform2f(u.uLight, light[0], light[1]);
      gl.uniform3fv(u.uDeep, deep.map((v) => v / 255));
      gl.uniform3fv(u.uMid, mid.map((v) => v / 255));
      gl.uniform3fv(u.uCore, core.map((v) => v / 255));
      gl.uniform1f(u.uPower, power);
      gl.uniform1f(u.uGlow, glow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    };
  } catch (err) {
    console.warn('[reloj-solar] WebGL no disponible, uso la versión simple.', err);
  }
  return shared;
}

/* Versión simple con degradados, para equipos sin WebGL. */
function paintFallback(ctx, size, light, [deep, mid, core], glow) {
  const k = size / 2 / EXT, X = size / 2 + light[0] * k, Y = size / 2 + light[1] * k;
  const body = new Path2D();
  EDGE.pts.forEach((p, i) => body[i ? 'lineTo' : 'moveTo'](size / 2 + p[0] * k, size / 2 + p[1] * k));
  body.closePath();
  const grad = (R, stops) => {
    const g = ctx.createRadialGradient(X, Y, 0, X, Y, R);
    stops.forEach(([o, c, a]) => g.addColorStop(o, rgba(c, a)));
    return g;
  };
  ctx.fillStyle = grad(k * 0.85, [[0, core, glow], [0.25, mid, 0.6 * glow], [0.6, deep, 0.3 * glow], [1, deep, 0]]);
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#09090a';
  ctx.fill(body);
  ctx.fillStyle = grad(k * 1.7, [[0, core, 1], [0.12, mid, 0.9], [0.45, deep, 0.75], [1, deep, 0]]);
  ctx.fill(body);
  ctx.lineWidth = k * 0.014;
  ctx.strokeStyle = grad(k * 2, [[0, [255, 255, 255], 1], [0.4, core, 0.8], [1, [255, 255, 255], 0.2]]);
  ctx.stroke(body);
}

/* ───────────────────────── Componente ───────────────────────── */

const CSS = `
:host{display:inline-block;flex:none;width:320px;vertical-align:top;-webkit-tap-highlight-color:transparent}
:host([hidden]){display:none}
.root{position:relative;width:100%;aspect-ratio:1;container-type:inline-size;user-select:none;-webkit-user-select:none;
  font-family:var(--reloj-font,'Urbanist','Outfit','Century Gothic',system-ui,sans-serif);color:#fff;line-height:1;
  font-feature-settings:'lnum' 1}
canvas{position:absolute;left:50%;top:50%;width:${EXT * 100}%;height:${EXT * 100}%;transform:translate(-50%,-50%);pointer-events:none}
.time{position:absolute;inset:0;font-size:33.8cqw;font-weight:var(--reloj-weight,200)}
.slot,.colon{position:absolute;top:49.3%;width:0;height:0}
.slot span{position:absolute;left:0;top:0;white-space:nowrap;transform:translate(-50%,-50%);will-change:transform,filter,opacity;
  text-shadow:var(--sx,0) var(--sy,0) 1.7cqw rgba(0,0,0,var(--sa,.3))}
.colon{left:49.8%}
.colon i{position:absolute;width:2cqw;height:2cqw;margin:-1cqw;border-radius:50%;background:#f1efed}
.colon i:first-child{top:-5.9cqw}.colon i:last-child{top:9.1cqw}
.row{position:absolute;left:13.9%;right:14.2%;display:flex;justify-content:space-between;white-space:nowrap}
.status{top:66.1%;font-size:4.15cqw;font-weight:500}
.status span:last-child{font-weight:400;color:rgba(255,255,255,.66)}
.stats{top:76.6%}
.stats div{text-align:center}
.stats div:first-child{text-align:left}.stats div:last-child{text-align:right}
.stats small{display:block;font-size:2.8cqw;font-weight:400;color:rgba(255,255,255,.52);margin-bottom:1.45cqw}
.stats b{font-size:4.05cqw;font-weight:500}
.sun{position:absolute;width:4.5cqw;height:4.5cqw;min-width:12px;min-height:12px;left:0;top:0;border-radius:50%;
  transform:translate(-50%,-50%);background:#fff;outline:none;cursor:grab;touch-action:none;
  box-shadow:0 0 0 .3cqw rgba(120,112,100,var(--ring,.6)),0 0 2.4cqw rgba(255,255,255,.45)}
.sun::before{content:'';position:absolute;inset:50%;width:44px;height:44px;margin:-22px;border-radius:50%}
.sun:focus-visible{box-shadow:0 0 0 3px #000,0 0 0 5px #fff}
.sun[data-drag]{cursor:grabbing}
:host([static]) .sun{cursor:default;pointer-events:none}
@container (max-width:210px){
  .stats{display:none}
  .status{top:69%;font-size:7cqw;justify-content:center}
  .status span:last-child{display:none}
  .time{top:2cqw}
}
@container (max-width:130px){.status{display:none}.time{top:7cqw}}
`;

const SLOTS = [21.9, 38.5, 60.9, 77.6]; // centro de cada cifra, en % del ancho

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

export class RelojSolar extends Base {
  static observedAttributes = ['time', 'timezone', 'lat', 'lng', 'sunrise', 'sunset', 'lang', 'hour-format', 'glow', 'static', 'font'];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div class="root" part="root">
      <canvas aria-hidden="true"></canvas>
      <div class="time" part="time" aria-hidden="true">
        ${SLOTS.map((x) => `<div class="slot" style="left:${x}%"></div>`).join('')}
        <div class="colon"><i></i><i></i></div>
      </div>
      <div class="row status" part="status" aria-hidden="true"><span></span><span></span></div>
      <div class="row stats" part="stats">${'<div><small></small><b></b></div>'.repeat(4)}</div>
      <div class="sun" part="sun" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="1439"></div>
    </div>`;
    const $ = (s) => root.querySelector(s);
    this._el = {
      root: $('.root'), canvas: $('canvas'), time: $('.time'), sun: $('.sun'),
      slots: [...root.querySelectorAll('.slot')], status: [...root.querySelectorAll('.status span')],
      labels: [...root.querySelectorAll('.stats small')], values: [...root.querySelectorAll('.stats b')],
    };
    this._ctx = this._el.canvas.getContext('2d');
    this._mode = 'live';     // live | drag | hold | return | play
    this._light = null;      // minuto (continuo) donde está la luz
    this._target = 0;        // minuto hacia el que va
    this._shown = null;      // minuto que marcan las cifras
    this._digits = [];
    this._lastFlip = 0;
    this._bindPointer();
  }

  /* ── API pública ── */

  /** Hora mostrada, "HH:MM". */
  get value() { return clock(this._shown ?? 0); }
  /** noche/alba/… → night | dawn | sunrise | golden | morning | afternoon | sunset | dusk */
  get phase() { return this._phase; }
  /** Datos del sol para hoy: amanecer, atardecer ("HH:MM") y minutos de luz. */
  get sun() { const s = this._sun; return s && { sunrise: clock(s.sunrise), sunset: clock(s.sunset), daylight: Math.round(s.daylight) }; }

  /** Lleva el sol a una hora ("18:30") y lo deja ahí hasta llamar a release(). */
  goTo(time) {
    const t = parseTime(time);
    if (t == null) return;
    this._mode = 'hold';
    this._target = this._unwrap(t);
    this._wake();
  }
  /** Vuelve a la hora real. */
  release() {
    this._mode = 'return';
    this._target = this._unwrap(this._base());
    this._wake();
  }
  /** Recorre un día completo en `ms` y vuelve a la hora real. */
  playDay(ms = 12000) {
    if (this._reduced()) return;
    this._mode = 'play';
    this._play = { from: this._light ?? this._base(), start: performance.now(), ms };
    this._wake();
  }

  /* ── Ciclo de vida ── */

  connectedCallback() {
    this._loadFont();
    this._ro = new ResizeObserver(() => { this._dirty = true; this._wake(); });
    this._ro.observe(this);
    this._io = new IntersectionObserver(([e]) => { this._visible = e.isIntersecting; if (this._visible) this._sync(); }, { rootMargin: '120px' });
    this._io.observe(this);
    this._onVis = () => { if (!document.hidden) this._sync(); };
    document.addEventListener('visibilitychange', this._onVis);
    this._visible = true;
    this._configure();
  }
  disconnectedCallback() {
    this._ro?.disconnect();
    this._io?.disconnect();
    document.removeEventListener('visibilitychange', this._onVis);
    clearTimeout(this._timer);
    cancelAnimationFrame(this._raf);
    this._raf = 0;
  }
  attributeChangedCallback() { if (this.isConnected && this._ro) this._configure(); }

  _loadFont() {
    if (this.getAttribute('font') === 'none' || document.querySelector('link[data-reloj-solar]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.dataset.relojSolar = '';
    l.href = 'https://fonts.googleapis.com/css2?family=Urbanist:wght@200;400;500&display=swap';
    document.head.append(l);
  }

  _configure() {
    const lang = (this.getAttribute('lang') || document.documentElement.lang || 'es').slice(0, 2);
    this._t = TEXT[lang] || TEXT.en;
    this._h12 = this.getAttribute('hour-format') === '12';
    const glow = parseFloat(this.getAttribute('glow'));
    this._glow = Number.isFinite(glow) ? clamp(glow, 0, 1.5) : 1;
    this._tz = this.getAttribute('timezone') || Intl.DateTimeFormat().resolvedOptions().timeZone;
    try { zoneClock(new Date(), this._tz); } catch { console.warn(`[reloj-solar] Zona horaria no válida: ${this._tz}`); this._tz = 'UTC'; }
    const sun = this._el.sun;
    const fixed = this.hasAttribute('static');
    sun.tabIndex = fixed ? -1 : 0;
    sun.setAttribute('aria-disabled', String(fixed));
    sun.setAttribute('aria-label', this._t.slider);
    [this._t.lSunrise, this._t.lHeight, this._t.lDaylight, this._t.lSunset].forEach((s, i) => { this._el.labels[i].textContent = s; });
    this._shown = null;
    this._dirty = true;
    this._sync();
  }

  /* Actualiza hora real y datos del sol; se repite al empezar cada minuto. */
  _sync() {
    clearTimeout(this._timer);
    const now = new Date();
    const z = zoneClock(now, this._tz);
    const known = ZONES[this._tz];
    const num = (k, d) => { const v = parseFloat(this.getAttribute(k)); return Number.isFinite(v) ? v : d; };
    this._now = z.minutes;
    this._sun = solarDay({
      lat: num('lat', known ? known[0] : 0), lng: num('lng', known ? known[1] : z.offset / 4),
      offset: z.offset, dayOfYear: z.dayOfYear,
      sunrise: parseTime(this.getAttribute('sunrise')), sunset: parseTime(this.getAttribute('sunset')),
    });
    if (this._light == null) this._light = this._target = this._base();
    if (this._mode === 'live' || this._mode === 'return') this._target = this._unwrap(this._base());
    this._dirty = true;
    this._wake();
    this._timer = setTimeout(() => this._sync(), 60050 - (now.getTime() % 60000));
  }

  _base() { return parseTime(this.getAttribute('time')) ?? Math.floor(this._now ?? 0); }
  _unwrap(t) { const l = this._light ?? t; return l + mod(t - l + DAY / 2, DAY) - DAY / 2; }
  _reduced() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* ── Interacción ── */

  _bindPointer() {
    const { sun } = this._el;
    const move = (e) => {
      const b = this._el.root.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width) * 2 - 1, y = ((e.clientY - b.top) / b.height) * 2 - 1;
      let t = edgeToTime(nearestEdge(x, y), this._sun);
      for (const m of [this._sun.sunrise, this._sun.sunset]) { // imán suave en amanecer y atardecer
        if (Math.abs(mod(t - m + DAY / 2, DAY) - DAY / 2) < 4) t = m;
      }
      const prev = this._target;
      this._target = prev + mod(t - prev + DAY / 2, DAY) - DAY / 2;
      this._wake();
    };
    sun.addEventListener('pointerdown', (e) => {
      if (e.button || this.hasAttribute('static')) return;
      sun.setPointerCapture(e.pointerId);
      sun.dataset.drag = '';
      if (this._mode !== 'drag') this._target = this._light;
      this._mode = 'drag';
      move(e);
    });
    sun.addEventListener('pointermove', (e) => { if (this._mode === 'drag' && sun.hasPointerCapture(e.pointerId)) move(e); });
    const end = () => {
      if (this._mode !== 'drag') return;
      delete sun.dataset.drag;
      if (this.hasAttribute('keep')) { this._mode = 'hold'; this._wake(); } else this.release();
    };
    sun.addEventListener('pointerup', end);
    sun.addEventListener('pointercancel', end);
    sun.addEventListener('lostpointercapture', end);
    sun.addEventListener('keydown', (e) => {
      if (this.hasAttribute('static')) return;
      const step = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key];
      if (step) {
        if (this._mode !== 'hold') this._target = this._light;
        this._mode = 'hold';
        this._target += step;
        this._wake();
      } else if (e.key === 'Escape' || e.key === 'Home') this.release();
      else return;
      e.preventDefault();
    });
    sun.addEventListener('blur', () => { if (this._mode === 'hold' && !this.hasAttribute('keep')) this.release(); });
  }

  /* ── Animación ── */

  _wake() {
    if (this._raf || !this.isConnected) return;
    this._last = performance.now();
    this._raf = requestAnimationFrame((t) => this._frame(t));
  }

  _frame(now) {
    this._raf = 0;
    if (!this._sun) return;
    const dt = clamp((now - this._last) / 1000, 0.001, 0.05);
    this._last = now;
    const before = this._light;

    if (this._mode === 'play') {
      const f = clamp((now - this._play.start) / this._play.ms, 0, 1);
      this._light = this._target = this._play.from + DAY * (f + Math.sin(TAU * f) * -0.06);
      if (f >= 1) this.release();
    } else if (this._reduced()) {
      this._light = this._target;
    } else {
      const speed = this._mode === 'drag' ? 11 : 4.6;
      this._light += (this._target - this._light) * (1 - Math.exp(-dt * speed));
      if (Math.abs(this._target - this._light) < 0.05) this._light = this._target;
    }
    const settled = this._light === this._target && this._mode !== 'play';
    if (settled && this._mode === 'return') this._mode = 'live';

    const pending = this._readout(now, Math.abs(this._light - before) / dt, settled);
    if (this._visible || this._mode === 'drag') this._paint();
    if (!settled || pending) this._raf = requestAnimationFrame((t) => this._frame(t));
    else { this._light = this._target = mod(this._light, DAY); }
  }

  /* Cifras y textos. Al ir rápido saltan de 5 en 5 o de 10 en 10, como un selector. */
  _readout(now, speed, settled) {
    const step = settled ? 1 : speed > 160 ? 10 : speed > 45 ? 5 : 1;
    const t = mod(Math.round(this._light / step) * step, DAY);
    if (t === this._shown) return false;
    if (this._shown != null && now - this._lastFlip < 120) return true;
    const first = this._shown == null;
    const dir = first || mod(t - this._shown + DAY / 2, DAY) - DAY / 2 >= 0 ? 1 : -1;
    this._shown = t;
    this._lastFlip = now;

    const s = this._sun, T = this._t, alt = s.altitude(t);
    const near = (m) => Math.abs(mod(t - m + DAY / 2, DAY) - DAY / 2) < 0.5;
    const rising = mod(t - s.noon, DAY) >= DAY / 2;
    const isDay = !near(s.sunset) && mod(t - (s.noon - s.half) + 0.5, DAY) < s.half * 2;
    const phase = !s.polar && near(s.sunset) ? 'sunset' : !s.polar && near(s.sunrise) ? 'sunrise'
      : alt >= 6 ? (rising ? 'morning' : 'afternoon')
      : (s.polar ? alt > 0 : isDay) ? 'golden'
      : alt > -12 ? (rising ? 'dawn' : 'dusk') : 'night';

    const h = Math.floor(t / 60);
    this._flip([...(pad(this._h12 ? h % 12 || 12 : h) + pad(t % 60))], first ? 0 : dir);

    const el = this._el;
    el.status[0].textContent = T[phase] + (this._h12 ? ` · ${h < 12 ? 'AM' : 'PM'}` : '');
    el.status[1].textContent = s.polar ? ''
      : isDay ? T.toSunset.replace('{t}', span(mod(Math.round(s.sunset) - t, DAY)))
      : T.toSunrise.replace('{t}', span(mod(Math.round(s.sunrise) - t, DAY)));
    const deg = Math.round(alt);
    el.values[0].textContent = s.polar ? '–' : clock(s.sunrise, this._h12);
    el.values[1].textContent = `${deg < 0 ? '−' : ''}${Math.abs(deg)}°`;
    el.values[2].textContent = s.polar ? (s.polar === 'day' ? '24h' : '0h') : span(s.daylight);
    el.values[3].textContent = s.polar ? '–' : clock(s.sunset, this._h12);
    el.sun.setAttribute('aria-valuenow', t);
    el.sun.setAttribute('aria-valuetext', `${clock(t, this._h12)}, ${T[phase]}`);

    const detail = { time: clock(t), minutes: t, phase, altitude: alt, live: this._mode === 'live' };
    this.dispatchEvent(new CustomEvent('timechange', { detail, bubbles: true, composed: true }));
    if (phase !== this._phase) {
      this._phase = phase;
      this.setAttribute('data-phase', phase);
      this.dispatchEvent(new CustomEvent('phasechange', { detail, bubbles: true, composed: true }));
    }
    return false;
  }

  /* Cada cifra que cambia sale desenfocada y la nueva entra desde el lado contrario. */
  _flip(chars, dir) {
    chars.forEach((c, i) => {
      if (this._digits[i] === c) return;
      this._digits[i] = c;
      const slot = this._el.slots[i];
      const old = slot.lastElementChild;
      const el = document.createElement('span');
      el.textContent = c;
      if (!dir || !old || this._reduced()) { slot.replaceChildren(el); return; }
      slot.replaceChildren(old, el);
      const at = (y) => `translate(-50%, calc(-50% + ${y}cqw))`;
      const o = { duration: 230, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'both' };
      old.animate([{ transform: at(0), filter: 'blur(0)', opacity: 1 }, { transform: at(-2.6 * dir), filter: 'blur(1.7cqw)', opacity: 0 }], o)
        .finished.then(() => old.remove(), () => {});
      el.animate([{ transform: at(3 * dir), filter: 'blur(1.7cqw)', opacity: 0 }, { transform: at(0), filter: 'blur(0)', opacity: 1 }], { ...o, duration: 260 });
    });
  }

  _paint() {
    const el = this._el, s = this._sun, ctx = this._ctx;
    const css = el.root.clientWidth;
    if (!css) return;
    const size = Math.round(css * EXT * Math.min(window.devicePixelRatio || 1, 2));
    if (el.canvas.width !== size) el.canvas.width = el.canvas.height = size;

    const t = this._light;
    const light = edgeAt(timeToEdge(t, s));
    const alt = s.altitude(t);
    const rising = mod(t - s.noon, DAY) >= DAY / 2;
    const pal = palette(alt, rising);
    const [, mid, core] = pal;

    // Luz
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const render = lightRenderer();
    if (render) ctx.drawImage(render(Math.min(size, 1400), light, pal, this._glow), 0, 0, size, size);
    else paintFallback(ctx, size, light, pal, this._glow);

    // Marcas: una cada 10 minutos, más larga en cada hora
    const k = size / 2 / EXT;
    ctx.setTransform(k, 0, 0, k, size / 2, size / 2);
    const day = smooth(-5, -2, alt);
    for (let m = 0; m < DAY; m += 10) {
      const p = edgeAt(timeToEdge(m, s)), n = normalAt(p);
      const hour = m % 60 === 0;
      const r = Math.hypot(p[0] - light[0], p[1] - light[1]);
      const a = s.altitude(m);
      const above = p[1] < HORIZON;
      const hot = Math.exp(-r * r * 2.4);
      const tint = above && a < 6 ? [255, 176, 112] : [255, 255, 255];
      const lit = mixc(tint, mixc(core, [255, 255, 255], 0.35), hot);
      const dark = smooth(0.3, 0.52, hot) * day;
      const alpha = (above ? 0.36 : 0.2) + (hour ? 0.16 : 0) + hot * 0.5 * (1 - day * 0.4);
      ctx.strokeStyle = dark > 0.5 ? rgba(mid.map((v) => v * 0.16), 0.25 + (dark - 0.5) * 1.1) : rgba(lit, alpha * (1 - dark * 1.5));
      ctx.lineWidth = hour ? 0.0085 : 0.007;
      ctx.beginPath();
      ctx.moveTo(p[0] - n[0] * 0.08, p[1] - n[1] * 0.08);
      const inner = hour ? 0.13 : 0.112;
      ctx.lineTo(p[0] - n[0] * inner, p[1] - n[1] * inner);
      ctx.stroke();
    }

    // Horizonte
    const g = ctx.createLinearGradient(-0.83, 0, 0.83, 0);
    const c = mixc([255, 255, 255], core, 0.6);
    for (const x of [0, 0.25, 0.5, 0.75, 1]) {
      const d = Math.hypot(-0.83 + 1.66 * x - light[0], HORIZON - light[1]);
      g.addColorStop(x, rgba(c, 0.17 + 0.25 * Math.exp(-d * 1.4)));
    }
    ctx.fillStyle = g;
    ctx.fillRect(-0.83, HORIZON - 0.003, 1.66, 0.006);

    // Sol: al arrastrar va pegado al puntero y la luz lo sigue
    const sp = this._mode === 'drag' ? edgeAt(timeToEdge(this._target, s)) : light;
    el.sun.style.left = `${50 + sp[0] * 50}%`;
    el.sun.style.top = `${50 + sp[1] * 50}%`;
    el.sun.style.setProperty('--ring', (0.65 * day).toFixed(2));

    // Cifras: sombra opuesta al sol y un poco de su color
    const time = el.time.style;
    time.setProperty('--sx', `${(-light[0] * 1.5).toFixed(2)}cqw`);
    time.setProperty('--sy', `${(-light[1] * 0.9).toFixed(2)}cqw`);
    time.setProperty('--sa', (0.2 + 0.4 * day).toFixed(2));
    SLOTS.forEach((x, i) => {
      const d = Math.hypot(x / 50 - 1 - light[0], -light[1]);
      el.slots[i].style.color = rgba(mixc([244, 242, 240], core, 0.42 * Math.exp(-d * d * 1.6)), 1);
    });
    this._dirty = false;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('reloj-solar')) customElements.define('reloj-solar', RelojSolar);
