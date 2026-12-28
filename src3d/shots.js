// 指の端末で重ねる絵（ノートPC・カメラ）を、立体から透過で書き出す。3d.js には入れない。手順は shots.sh
import { T, C, laptop, camera, draw } from './kit.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
// 画面には、古くなる数字を入れない（棒と線の形だけ）
const screen = () => draw(1280, 804, (c, W, H) => {
  const b = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  b(0, 0, W, H, 0, '#FBFAF7'); b(0, 0, 210, H, 0, C.green);
  b(36, 54, 120, 26, 13, '#fff'); [128, 104, 118, 86].forEach((w, i) => b(38, 150 + i * 62, w, 18, 9, i ? 'rgba(255,255,255,.5)' : '#8FD0B4'));
  [0, 1].forEach((i) => { const x = 254 + i * 500; b(x, 44, 474, 170, 22, '#E7F0EB'); b(x + 32, 80, 150, 22, 11, '#A9C7BA'); b(x + 32, 126, [300, 240][i], 48, 16, i ? '#6FA691' : C.green); });
  b(254, 262, 210, 24, 12, '#CFCAC1');
  [.2, .26, .22, .34, .3, .44, .38, .5, .46, .62, .56, .74, .7, 1].forEach((v, i, a) => b(254 + i * 70, 752 - v * 420, 54, v * 420, 10, i === a.length - 1 ? C.akari : '#6FA691'));
  b(254, 752, 974, 4, 2, '#A7A196');
});
window.shot = (name, W, H) => {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(W, H); r.toneMapping = T.NeutralToneMapping;
  const s = new T.Scene(), cam = new T.PerspectiveCamera(24, W / H, 0.1, 50), pm = new T.PMREMGenerator(r);
  s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.75;
  const k = new T.DirectionalLight('#fff4e6', 2.1); k.position.set(-3, 5, 6); const m = new T.DirectionalLight('#bfe5d6', 1.3); m.position.set(5, 2, -3);
  const o = name === 'laptop' ? laptop(screen(), 1.9) : camera(); o.rotation.set(0.2, name === 'laptop' ? -0.5 : 0.55, name === 'laptop' ? 0.03 : -0.1);
  s.add(k, m, o); const bx = new T.Box3().setFromObject(o), c = bx.getCenter(new T.Vector3()); o.position.sub(c); const z = bx.getSize(new T.Vector3());
  cam.position.z = Math.max(z.y / 2, z.x / 2 / (W / H)) / Math.tan(12 * Math.PI / 180) + z.z / 2; r.render(s, cam); return r.domElement.toDataURL('image/png');
};
