// マウスの端末の、最初の画面だけに使う（指の端末は assets/works/hero_*.webp を重ねる）
import { hero } from './hero.js';
/** 立体を el に置く。描けない端末では null（呼ぶ側は、いまの動画の枠をそのまま見せる） */
export function mount(el, opt = {}) { try { const s = hero(el, opt); el.classList.add('is-3d'); return s; } catch (e) { console.warn('3D を使わずに表示します', e); el.querySelector('canvas.gl')?.remove(); return null; } }
