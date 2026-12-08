/* =========================================================
   离线 3D 交互舞台（点击后才懒加载）
   - three + OrbitControls + GLTFLoader + DRACOLoader 均为本站本地文件
   - 支持 Draco 压缩模型切换、360° 拖拽、已绑骨模型切换骨骼姿势
   ========================================================= */
import * as THREE from "../vendor/three-stage.min.js";

const ease = (t) => 1 - Math.pow(1 - t, 3);
// 姿势：骨骼名 → 绕「世界前向轴 Z」的角度（度）。按世界轴换算到骨骼局部，
// 不依赖各家绑骨软件的骨骼局部朝向，银发机能少女与国风看板娘通用。
// 注意：GLTFLoader 会去掉节点名里的「.」，所以写 DEF-upper_armR 而不是 DEF-upper_arm.R
const POSES = [
  {},
  { "DEF-upper_armR": -112, "DEF-forearmR": 42 },
  { "DEF-upper_armR": -160, "DEF-upper_armL": 160 },
  { "DEF-upper_armR": -78, "DEF-upper_armL": 78 },
];

export function supported() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch { return false; }
}

export function mount(host, { accent = "#E13B2F", point = "#D8B376" } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.autoRotate = true; controls.autoRotateSpeed = 1.4; controls.enablePan = false;
  controls.addEventListener("start", () => (controls.autoRotate = false));

  // 布光：暖主光 + 品牌色轮廓光 + 点睛色补光
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2.5, 4, 3); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.near = 0.1; key.shadow.camera.far = 20;
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0x222233, 0.5));
  const rim = new THREE.DirectionalLight(new THREE.Color(accent), 2.4); rim.position.set(-3, 2.5, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(new THREE.Color(point), 0.9); fill.position.set(3, 1, -2); scene.add(fill);
  // 地台：投影 + 精密刻度环
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.ShadowMaterial({ opacity: 0.35 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const grid = new THREE.PolarGridHelper(1.2, 24, 6, 96, new THREE.Color(point), new THREE.Color(point));
  grid.material.transparent = true; grid.material.opacity = 0.28; scene.add(grid);

  const draco = new THREE.DRACOLoader();
  draco.setDecoderPath("assets/vendor/draco/");
  draco.setDecoderConfig({ type: "wasm" });
  const loader = new THREE.GLTFLoader();
  loader.setDRACOLoader(draco);

  let root = null, bones = {}, rest = {}, poseAnim = null, visible = true, disposed = false;
  const clock = new THREE.Clock();

  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(host); size();
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

  function clear() {
    if (!root) return;
    scene.remove(root);
    root.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { Object.values(m).forEach((v) => v?.isTexture && v.dispose()); m.dispose(); }); });
    root = null; bones = {}; rest = {};
  }

  // 图生 3D 网格里，垂手时手掌会和胯部表面熔接成同一片三角形；抬手后这些「桥接三角形」被拉成细长条。
  // 这里只剪掉肩部以下、一端属于手臂骨骼另一端属于躯干骨骼的三角形，肩关节的正常过渡不受影响。
  function cutBridges(mesh) {
    const g = mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position;
    if (!g.index || !si || !sw) return;
    const bonesArr = mesh.skeleton.bones, arm = new Set();
    bonesArr.forEach((b, i) => { if (/arm|hand|f_|thumb|palm/i.test(b.name)) arm.add(i); });
    let shoulderY = -Infinity;
    bonesArr.forEach((b, i) => { if (/upper_arm/i.test(b.name)) shoulderY = Math.max(shoulderY, new THREE.Matrix4().copy(mesh.skeleton.boneInverses[i]).invert().elements[13]); });
    if (!isFinite(shoulderY)) return;
    g.computeBoundingBox(); const H = g.boundingBox.max.y - g.boundingBox.min.y, limit = shoulderY - H * 0.15;
    const aw = new Float32Array(pos.count);
    for (let v = 0; v < pos.count; v++) for (let k = 0; k < 4; k++) if (arm.has(si.getComponent(v, k))) aw[v] += sw.getComponent(v, k);
    const src = g.index.array, keep = [];
    for (let i = 0; i < src.length; i += 3) {
      const a = src[i], b = src[i + 1], c = src[i + 2];
      const hi = Math.max(aw[a], aw[b], aw[c]), lo = Math.min(aw[a], aw[b], aw[c]);
      if (hi - lo > 0.6 && Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) < limit) continue;
      keep.push(a, b, c);
    }
    if (keep.length < src.length) g.setIndex(keep);
  }

  async function load(url, { cut = true } = {}) {
    const gltf = await loader.loadAsync(url);
    clear();
    root = gltf.scene;
    root.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      if (o.isSkinnedMesh && cut) cutBridges(o);
      if (o.isBone) { bones[o.name] = o; rest[o.name] = o.quaternion.clone(); }
    });
    // 统一尺度：最高边缩放到 1.7，脚底落地、居中
    const box = new THREE.Box3().setFromObject(root), s = new THREE.Vector3(); box.getSize(s);
    const k = 1.7 / Math.max(s.x, s.y, s.z); root.scale.setScalar(k);
    box.setFromObject(root); const c = new THREE.Vector3(); box.getCenter(c);
    root.position.x -= c.x; root.position.z -= c.z; root.position.y -= box.min.y;
    scene.add(root);
    box.setFromObject(root); box.getSize(s);
    const h = s.y, r = Math.max(s.x, s.z, h * 0.55);
    controls.target.set(0, h * 0.5, 0);
    camera.position.set(r * 1.1, h * 0.62, r * 2.6 + 0.6);
    controls.autoRotate = true; controls.update();
    key.shadow.camera.left = key.shadow.camera.bottom = -2; key.shadow.camera.right = key.shadow.camera.top = 2; key.shadow.camera.updateProjectionMatrix();
    return { rigged: Object.keys(bones).some((n) => n.startsWith("DEF-")) };
  }

  function pose(i) {
    const deg = THREE.MathUtils.degToRad, Z = new THREE.Vector3(0, 0, 1);
    // 先回到静止姿态，再按父→子顺序叠加世界轴旋转
    const from = {}; Object.keys(rest).forEach((n) => (from[n] = bones[n].quaternion.clone(), bones[n].quaternion.copy(rest[n])));
    root.updateMatrixWorld(true);
    const target = {}; Object.keys(rest).forEach((n) => (target[n] = rest[n].clone()));
    Object.entries(POSES[i] || {}).forEach(([n, a]) => {
      const b = bones[n]; if (!b) return;
      const pw = new THREE.Quaternion(); b.parent.getWorldQuaternion(pw);
      const r = new THREE.Quaternion().setFromAxisAngle(Z, deg(a));
      const q = pw.clone().invert().multiply(r).multiply(pw).multiply(b.quaternion);
      b.quaternion.copy(q); b.updateMatrixWorld(true); target[n] = q.clone();
    });
    Object.keys(rest).forEach((n) => bones[n].quaternion.copy(from[n]));
    poseAnim = { t0: performance.now(), from, target };
  }

  function tick() {
    if (disposed) return;
    requestAnimationFrame(tick);
    if (!visible || document.hidden) return;
    clock.getDelta();
    if (poseAnim) {
      const t = Math.min(1, (performance.now() - poseAnim.t0) / 700), e = ease(t);
      Object.keys(poseAnim.target).forEach((n) => bones[n].quaternion.slerpQuaternions(poseAnim.from[n], poseAnim.target[n], e));
      if (t >= 1) poseAnim = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  tick();

  return {
    load, pose,
    boneNames: () => Object.keys(bones).filter((n) => n.startsWith("DEF-")),
    get triangles() { let n = 0; root?.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(n); },
    destroy() { disposed = true; clear(); renderer.dispose(); renderer.domElement.remove(); },
  };
}
