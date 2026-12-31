// Pone las tareas y eventos de hoy alrededor del reloj solar, en su hora.
import { h, $ } from './nucleo.js';
/* La misma curva del componente: superelipse 4.6 con el horizonte a -0.4 */
const N = 4.6, S = 720, PTS = (() => {
  const c = []; for (let n = 0; n <= 5760; n++) { const a = n / 5760 * Math.PI * 2, x = Math.sin(a), y = -Math.cos(a), k = (Math.abs(x) ** N + Math.abs(y) ** N) ** (-1 / N); c.push([x * k, y * k]); }
  const l = [0]; for (let n = 1; n < c.length; n++) l.push(l[n - 1] + Math.hypot(c[n][0] - c[n - 1][0], c[n][1] - c[n - 1][1]));
  const r = []; for (let n = 0, j = 0; n < S; n++) { while (l[j + 1] < n / S * l.at(-1)) j++; r.push(c[j]); } return r;
})(), CRUCE = PTS.findIndex(p => p[1] >= -.4) / S;
const min = s => +s.slice(0, 2) * 60 + +s.slice(3);
export function lugar(hora, sol) {
  const m = min(hora), a = min(sol.sunrise), medio = sol.daylight / 2, x = ((m - a - medio + 2160) % 1440) - 720, d = Math.abs(x);
  const s = d <= medio ? d / medio * CRUCE : CRUCE + (d - medio) / (720 - medio) * (.5 - CRUCE), p = PTS[Math.round(((x < 0 ? 1 - s : s) % 1) * S) % S];
  return [50 + p[0] * 50, 50 + p[1] * 50];
}
export function marcarReloj(raiz, cosas) {
  const r = $('reloj-solar', raiz), o = $('.marcas', raiz); if (!r?.sun || !o) return;
  o.innerHTML = String(h`${cosas.filter(c => c.hora).map(c => { const [x, y] = lugar(c.hora, r.sun); return h`<button type="button" class="${c.hecho ? 'hecho' : ''}" style="left:${x}%;top:${y}%" data-a="${c.a}" data-id="${c.id}" data-tip="${c.hora} ${c.t}" aria-label="${c.hora} ${c.t}"></button>`; })}`);
}
const LUZ = { night: '#2f7bff', dawn: '#5b7dff', sunrise: '#ff9a4a', golden: '#ff9a2e', morning: '#ffc47a', afternoon: '#ffb45e', sunset: '#ff5a26', dusk: '#e8485c' };
document.addEventListener('phasechange', e => document.documentElement.style.setProperty('--luz', LUZ[e.detail.phase] || LUZ.night));
{ const n = new Date().getHours(); document.documentElement.style.setProperty('--luz', LUZ[n < 5 || n > 18 ? 'night' : n < 6 ? 'dawn' : n < 7 ? 'sunrise' : n < 12 ? 'morning' : n < 17 ? 'afternoon' : 'golden']); }
