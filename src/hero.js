import * as THREE from "three";

/* A shell of points that breathes. One idea, executed properly:
   fibonacci-distributed sphere, displaced in the vertex shader,
   tinted between two palette colours, moved by pointer and scroll. */

export function createHeroScene(canvas) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = window.matchMedia("(max-width: 860px)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    return null;
  }
  if (!renderer || !renderer.getContext()) return null;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
  camera.position.set(0, 0, 4.35);

  const COUNT = isSmall ? 4200 : 8600;
  const RADIUS = 1.18;

  const positions = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const seeds = new Float32Array(COUNT);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const jitter = 1 + (Math.random() - 0.5) * 0.06;
    positions[i * 3] = Math.cos(theta) * r * RADIUS * jitter;
    positions[i * 3 + 1] = y * RADIUS * jitter;
    positions[i * 3 + 2] = Math.sin(theta) * r * RADIUS * jitter;
    sizes[i] = 0.9 + Math.pow(Math.random(), 2.4) * 2.6;
    seeds[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

  const palette = () => {
    const styles = getComputedStyle(document.documentElement);
    const a = styles.getPropertyValue("--hero-a").trim() || "#d8ff3e";
    const b = styles.getPropertyValue("--hero-b").trim() || "#8e7bff";
    return [new THREE.Color(a), new THREE.Color(b)];
  };

  const [colorA, colorB] = palette();

  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uScroll: { value: 0 },
    uPixelRatio: { value: dpr },
    uOpacity: { value: 0.9 },
    uColorA: { value: colorA },
    uColorB: { value: colorB },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aSeed;
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uScroll;
      uniform float uPixelRatio;
      varying float vMix;

      void main() {
        vec3 p = position;
        float wave = sin(p.x * 2.6 + uTime * 0.55 + aSeed * 6.283)
                   * cos(p.y * 2.2 + uTime * 0.42 + aSeed * 3.141)
                   * sin(p.z * 2.9 + uTime * 0.36 + aSeed * 4.712);
        p += normalize(position) * wave * (0.085 + uScroll * 0.16);

        float pull = 0.16 * (0.4 + aSeed);
        p.x += uMouse.x * pull;
        p.y += uMouse.y * pull;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (9.0 / max(0.001, -mv.z));
        vMix = clamp((p.y / 1.6) * 0.5 + 0.5, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uOpacity;
      varying float vMix;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.04, d);
        vec3 tint = mix(uColorA, uColorB, smoothstep(0.15, 0.9, vMix));
        gl_FragColor = vec4(tint, alpha * uOpacity * 0.7);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  const group = new THREE.Group();
  group.add(points);
  group.rotation.z = 0.18;
  scene.add(group);

  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  let scrollProgress = 0;
  let frame = 0;
  let visible = true;
  let width = 0;
  let height = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const wide = width > 860;
    group.position.x = wide ? 1.12 : 0;
    group.position.y = wide ? 0.05 : 0.62;
    uniforms.uPixelRatio.value = wide ? dpr : Math.min(dpr, 1.6);
  }

  function onPointer(e) {
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = (e.clientY / window.innerHeight) * 2 - 1;
  }

  function onScroll() {
    const heroHeight = canvas.closest(".hero")?.offsetHeight || window.innerHeight;
    scrollProgress = Math.min(1, Math.max(0, window.scrollY / heroHeight));
  }

  const clock = new THREE.Clock();

  function tick() {
    frame = requestAnimationFrame(tick);
    if (!visible || document.hidden) return;

    const t = clock.getElapsedTime();
    pointer.x += (target.x - pointer.x) * 0.045;
    pointer.y += (target.y - pointer.y) * 0.045;

    uniforms.uTime.value = t;
    uniforms.uMouse.value.set(pointer.x, -pointer.y);
    uniforms.uScroll.value = scrollProgress;
    const base = width > 860 ? 0.9 : 0.62;
    uniforms.uOpacity.value = Math.max(0.1, base - scrollProgress * 0.6);

    group.rotation.y = t * 0.06 + pointer.x * 0.35;
    group.rotation.x = -pointer.y * 0.28;
    camera.position.z = 4.35 + scrollProgress * 1.6;

    renderer.render(scene, camera);
  }

  resize();
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => { visible = entries[0].isIntersecting; },
      { threshold: 0 }
    );
    io.observe(canvas);
  }

  function setPalette() {
    const [a, b] = palette();
    uniforms.uColorA.value.copy(a);
    uniforms.uColorB.value.copy(b);
  }

  if (reduce) {
    uniforms.uOpacity.value = 0.85;
    renderer.render(scene, camera);
  } else {
    tick();
  }

  return {
    setPalette,
    dispose() {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
