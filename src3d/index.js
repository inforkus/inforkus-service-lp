import { hero } from './hero.js';
import { origin } from './origin.js';
import { flow } from './flow.js';
import { waza } from './waza.js';
const make = { hero, origin, flow, totonoeru: waza('totonoeru'), tsutaeru: waza('tsutaeru'), todokeru: waza('todokeru') };
/** 立体の図を el に置く。描けない端末では null（呼ぶ側は平らな図を出す） */
export function mount(el, name, opt = {}) { try { const s = make[name](el, opt); el.classList.add('is-3d'); return s; } catch (e) { console.warn('3D を使わずに表示します', e); el.querySelector('canvas.gl')?.remove(); return null; } }
