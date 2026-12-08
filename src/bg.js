// Background scene. It reads one number, capability c in [0, 1], and grows stranger with it.
// If WebGL or the CDN is unavailable the game still runs on a plain dark page.

export async function startBackground(canvas) {
  let c = 0;
  let shown = 0;
  const api = { set: (v) => { c = v; } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
    const THREE = await import('three');
    const { EffectComposer } = await import('three/addons/postprocessing/EffectComposer.js');
    const { RenderPass } = await import('three/addons/postprocessing/RenderPass.js');
    const { UnrealBloomPass } = await import('three/addons/postprocessing/UnrealBloomPass.js');

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04060a);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    camera.position.set(0, 0, 26);

    // The field: every point is compute. More of it lights up as capability grows.
    const N = 9000;
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = 6 + Math.pow(Math.random(), 0.6) * 34;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.55;
      pos[i * 3 + 2] = r * Math.cos(ph);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size: 0.09, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
    const field = new THREE.Points(geo, mat);
    scene.add(field);

    // The core: the model itself. A wireframe that gains detail and a second shell.
    const coreMat = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0.55 });
    let core = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 0), coreMat);
    scene.add(core);
    const shellMat = new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, opacity: 0 });
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(5.2, 2), shellMat);
    scene.add(shell);
    let detail = 0;

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.7, 0.1);
    composer.addPass(bloom);

    const resize = () => {
      const w = innerWidth, h = innerHeight;
      renderer.setSize(w, h, false);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    addEventListener('resize', resize);
    resize();

    const color = new THREE.Color();
    const hueOf = (v) => (v < 0.5 ? 38 + (185 - 38) * (v / 0.5) : 185 + (275 - 185) * ((v - 0.5) / 0.5));
    let last = performance.now();

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      shown += (c - shown) * Math.min(1, dt * 1.5);
      const v = shown;

      color.setHSL(hueOf(v) / 360, 0.9, 0.5 + 0.18 * v);
      mat.color.copy(color);
      coreMat.color.copy(color);
      shellMat.color.copy(color);
      geo.setDrawRange(0, Math.floor(N * (0.12 + 0.88 * v)));
      mat.size = 0.07 + 0.09 * v;
      bloom.strength = 0.2 + 1.0 * v;

      const want = v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : 3;
      if (want !== detail) {
        detail = want;
        core.geometry.dispose();
        core.geometry = new THREE.IcosahedronGeometry(3, detail);
      }
      const speed = calm ? 0.02 : 0.05 + 0.5 * v * v;
      field.rotation.y += dt * speed * 0.4;
      core.rotation.x += dt * speed;
      core.rotation.y += dt * speed * 1.3;
      const pulse = 1 + (calm ? 0 : 0.06 * v * Math.sin(now / (520 - 300 * v)));
      core.scale.setScalar((0.7 + 1.1 * v) * pulse);
      shell.rotation.y -= dt * speed * 0.6;
      shell.scale.setScalar(0.8 + 0.9 * v);
      shellMat.opacity = Math.max(0, (v - 0.5) * 0.5);

      composer.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  } catch (err) {
    console.warn('Background disabled:', err);
    canvas.style.display = 'none';
  }
  return api;
}
