/* === 1. Canvas Creation & Injection ============= */
const canvas = document.createElement('canvas');
canvas.id = 'bg-canvas';
canvas.setAttribute('aria-hidden', 'true');
document.body.prepend(canvas);

Object.assign(canvas.style, {
  position:  'fixed',
  top:       '0',
  left:      '0',
  width:     '100vw',
  height:    '100vh',
  zIndex:    '-1',
  display:   'block',
  pointerEvents: 'none',
});

/* === 2. Scene, Camera & Renderer ================ */
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);
camera.position.set(0, 0, 5);

const renderer = new THREE.WebGLRenderer({
  canvas:    canvas,
  antialias: true,
  alpha:     true,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);

/* === 3. Geometry ================================ */
const geometry = new THREE.TorusKnotGeometry(
  1.2,
  0.38,
  200,
  24,
  2,
  3
);

/* === 4. Materials & Meshes ====================== */
const solidMaterial = new THREE.MeshBasicMaterial({
  color:       0x003355,
  transparent: true,
  opacity:     0.55,
  side:        THREE.FrontSide,
});
const solidMesh = new THREE.Mesh(geometry, solidMaterial);
scene.add(solidMesh);

const wireMaterial = new THREE.MeshBasicMaterial({
  color:       0x00d4ff,
  wireframe:   true,
  transparent: true,
  opacity:     0.55,
});
const wireMesh = new THREE.Mesh(geometry, wireMaterial);
scene.add(wireMesh);

/* === 5. Particle Field ========================== */
const particleCount = 280;
const positions = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount * 3; i++) {
  positions[i] = (Math.random() - 0.5) * 22;
}
const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

const particleMat = new THREE.PointsMaterial({
  color:       0x00a8e8,
  size:        0.045,
  transparent: true,
  opacity:     0.55,
  sizeAttenuation: true,
});
const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

/* === 3b. GLTF Model Reference ==================== */
let model = null; // will be assigned once the loader callback fires

/* === 3c. GLTFLoader — Load External .glb Model === */

// GLTFLoader is available as THREE.GLTFLoader after the CDN script runs
const loader = new THREE.GLTFLoader();

loader.load(
  './Walking%20character.glb',   // ← replace with the actual path, e.g. './models/robot.glb'

  // ── onLoad callback ─────────────────────────────────────────────────────
  function (gltf) {
    model = gltf.scene;

    // ── Scale ──────────────────────────────────────────────────────────────
    // Apply a uniform scale on all three axes
    model.scale.setScalar(1.5); // ← replace with a number, e.g. 1.5

    // ── Position: centre of the world ─────────────────────────────────────
    // First, compute the bounding box of the loaded geometry so we can
    // account for any off-centre pivot point baked into the .glb file.
    const box    = new THREE.Box3().setFromObject(model);
    const centre = new THREE.Vector3();
    box.getCenter(centre);

    // Translate the model so its geometric centre sits at world origin (0,0,0)
    model.position.sub(centre);

    // ── Traverse: ensure materials receive scene lighting ─────────────────
    model.traverse(function (child) {
      if (child.isMesh) {
        child.castShadow    = true;
        child.receiveShadow = true;

        // If the material exists and is standard, ensure it responds to lights
        if (child.material) {
          child.material.envMapIntensity = 1;
          child.material.needsUpdate     = true;
        }
      }
    });

    scene.add(model);
    console.log('[bg.js] GLB model loaded and added to scene.');
  },

  // ── onProgress callback ─────────────────────────────────────────────────
  function (xhr) {
    if (xhr.lengthComputable) {
      const pct = Math.round((xhr.loaded / xhr.total) * 100);
      console.log('[bg.js] Model loading: ' + pct + '%');
    }
  },

  // ── onError callback ────────────────────────────────────────────────────
  function (error) {
    console.error('[bg.js] GLTFLoader failed to load model:', error);
    console.error('[bg.js] Check that the path "./Walking character.glb" is correct');
    console.error('[bg.js] and that the file is being served (file:// protocol blocks XHR).');
  }
);

/* === 6. Lighting ================================ */
const ambientLight = new THREE.AmbientLight(0x00d4ff, 0.4);
scene.add(ambientLight);

const pointLight = new THREE.PointLight(0x0077ff, 2.5, 18);
pointLight.position.set(3, 4, 4);
scene.add(pointLight);

/* === 7. Resize Handler ========================== */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

/* === 8. Mouse Parallax ========================== */
const mouse = { x: 0, y: 0 };
const target = { x: 0, y: 0 };

window.addEventListener('mousemove', (e) => {
  mouse.x = (e.clientX / window.innerWidth  - 0.5) * 2;
  mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
});

/* === 9. Animation Loop ========================== */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  solidMesh.rotation.x = elapsed * 0.09;
  solidMesh.rotation.y = elapsed * 0.13;
  solidMesh.rotation.z = elapsed * 0.04;

  wireMesh.rotation.copy(solidMesh.rotation);

  // ── Rotate loaded GLB model on Y axis ──────────────────────────────────
  // Guard with null check — model is null until the loader callback fires
  if (model) {
    model.rotation.y = elapsed * 0.35;  // slow, steady Y rotation
                                         // increase the multiplier for faster spin
                                         // decrease it (e.g. 0.1) for near-stillness
  }

  particles.rotation.y = elapsed * 0.018;
  particles.rotation.x = elapsed * 0.009;

  target.x += (mouse.x - target.x) * 0.035;
  target.y += (mouse.y - target.y) * 0.035;

  solidMesh.rotation.x += target.y * 0.3;
  solidMesh.rotation.y += target.x * 0.3;
  wireMesh.rotation.x  += target.y * 0.3;
  wireMesh.rotation.y  += target.x * 0.3;

  const pulse = 1 + Math.sin(elapsed * 0.55) * 0.042;
  solidMesh.scale.setScalar(pulse);
  wireMesh.scale.setScalar(pulse);

  renderer.render(scene, camera);
}

animate();

/* === 10. Performance Guard ====================== */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clock.stop();
  } else {
    clock.start();
  }
});

/* === 11. Cleanup on Unload ======================== */
window.addEventListener('beforeunload', () => {
  if (model) {
    model.traverse((child) => {
      if (child.isMesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    });
    scene.remove(model);
  }
  renderer.dispose();
});
