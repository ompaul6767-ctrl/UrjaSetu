import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const HAZE = '#efdfbc';

// shared input: raw cursor (nx, ny), smoothed cursor (sx, sy),
// raw scroll (scroll), smoothed scroll (s), scroll speed (vel)
const input = { nx: 0, ny: 0, sx: 0, sy: 0, scroll: 0, s: 0, vel: 0, lastY: 0 };

const lerp = THREE.MathUtils.lerp;

function hash(a, b) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function heightAt(x, z) {
  const k = THREE.MathUtils.clamp((20 - z) / 70, 0.1, 1);
  const rolling =
    Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) * 3.2 +
    Math.sin(x * 0.11 + z * 0.07) * 1.1 +
    Math.cos(x * 0.021 - z * 0.05) * 4.5;
  const ridge = Math.max(0, -z - 60) * 0.12;
  return rolling * k + ridge;
}

/* ---------- Sky ---------- */
function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color('#5f9bd8') },
          mid: { value: new THREE.Color('#a9cde8') },
          horizon: { value: new THREE.Color(HAZE) },
          sunDir: { value: new THREE.Vector3(-0.85, 0.16, -0.5).normalize() },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, 0.0, 1.0);
            vec3 col = mix(horizon, mid, smoothstep(0.1, 0.4, h));
            col = mix(col, top, smoothstep(0.35, 0.95, h));
            float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
            col += vec3(1.0, 0.78, 0.45) * pow(s, 18.0) * 0.55;
            col += vec3(1.0, 0.92, 0.75) * pow(s, 250.0) * 1.6;
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    []
  );
  return (
    <mesh scale={400} renderOrder={-1}>
      <sphereGeometry args={[1, 32, 32]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}

/* ---------- Clouds (drift faster when you scroll) ---------- */
function Clouds() {
  const group = useRef();
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  const clouds = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        x: (hash(i, 1) - 0.5) * 460,
        y: 45 + hash(i, 2) * 45,
        z: -150 - hash(i, 3) * 60,
        w: 50 + hash(i, 4) * 60,
        h: 14 + hash(i, 5) * 10,
        o: 0.35 + hash(i, 6) * 0.3,
      })),
    []
  );
  useFrame((_, dt) => {
    const speed = 1.5 + Math.min(Math.abs(input.vel) * 0.6, 14);
    group.current.children.forEach((c) => {
      c.position.x += dt * speed;
      if (c.position.x > 230) c.position.x = -230;
    });
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <sprite key={i} position={[c.x, c.y, c.z]} scale={[c.w, c.h, 1]}>
          <spriteMaterial map={texture} transparent opacity={c.o} depthWrite={false} fog={false} />
        </sprite>
      ))}
    </group>
  );
}

/* ---------- Terrain ---------- */
const FIELD = ['#4f7f2a', '#6f9a35', '#8fae3f', '#b4bd4c', '#c9b94e', '#5d8a30'].map(
  (h) => new THREE.Color(h)
);

function Terrain({ segs }) {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(320, 320, segs, segs);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -110);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = heightAt(x, z);
      pos.setY(i, y);
      const cx = Math.floor((x + 400) / 16);
      const cz = Math.floor((z + 400) / 12);
      const h = hash(cx, cz);
      const base = FIELD[Math.floor(h * FIELD.length)];
      const stripe = 0.94 + 0.06 * Math.sin(x * 0.9 + z * 0.35 + h * 6);
      const shade = 0.85 + THREE.MathUtils.clamp(y / 14, 0, 1) * 0.3;
      c.copy(base).multiplyScalar(stripe * shade);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [segs]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={1} metalness={0} />
    </mesh>
  );
}

/* ---------- Trees ---------- */
function Trees({ count }) {
  const ref = useRef();
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const col = new THREE.Color();
    let i = 0;
    for (let k = 0; k < 40 && i < count; k++) {
      const cx = (hash(k, 1) - 0.5) * 220;
      const cz = -10 - hash(k, 2) * 200;
      for (let j = 0; j < 10 && i < count; j++) {
        const x = cx + (hash(k, j + 10) - 0.5) * 14;
        const z = cz + (hash(k, j + 50) - 0.5) * 8;
        const sc = 1.2 + hash(k, j + 90) * 1.6;
        p.set(x, heightAt(x, z) + sc * 0.8, z);
        s.set(sc, sc * 1.4, sc);
        m.compose(p, q, s);
        ref.current.setMatrixAt(i, m);
        col.set('#2f5a24').offsetHSL(0, 0, (hash(k, j) - 0.5) * 0.08);
        ref.current.setColorAt(i, col);
        i++;
      }
    }
    ref.current.count = i;
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[null, null, count]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={1} flatShading />
    </instancedMesh>
  );
}

/* ---------- Turbine: reacts to cursor + scroll ---------- */
const bladeGeometry = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.07, 0);
  s.lineTo(0.22, 0.4);
  s.lineTo(0.14, 2.4);
  s.lineTo(0.03, 4.6);
  s.lineTo(-0.03, 2.4);
  s.lineTo(-0.1, 0.4);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false });
  g.translate(0, 0, -0.025);
  return g;
})();

function Turbine({ x, z, scale = 1, yaw = 0, speed = 1, phase = 0 }) {
  const body = useRef();
  const rotor = useRef();
  const spin = useRef(1);
  const y = heightAt(x, z);

  useFrame((_, dt) => {
    // turbines near the cursor catch more "wind"
    const near = Math.max(0, 1 - Math.abs(input.sx * 45 - x) / 50);
    // scrolling and fast scroll bursts spin the blades up
    const target =
      0.8 + near * 2.4 + input.s * 2 + Math.min(Math.abs(input.vel) * 0.25, 6);
    spin.current = lerp(spin.current, target, 0.06);
    rotor.current.rotation.z -= dt * speed * spin.current;
    // turn to face the cursor
    body.current.rotation.y = lerp(body.current.rotation.y, yaw + input.sx * 0.5, 0.05);
  });

  const white = <meshStandardMaterial color="#f6f8fb" roughness={0.45} />;
  return (
    <group ref={body} position={[x, y, z]} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, 4.5, 0]}>
        <cylinderGeometry args={[0.14, 0.26, 9, 16]} />
        {white}
      </mesh>
      <mesh position={[0, 1.8, 0]}>
        <cylinderGeometry args={[0.24, 0.25, 0.6, 16]} />
        <meshStandardMaterial color="#d8362f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 9.1, 0]}>
        <boxGeometry args={[0.36, 0.36, 1.1]} />
        {white}
      </mesh>
      <group ref={rotor} position={[0, 9.1, 0.7]} rotation={[0, 0, phase]}>
        <mesh scale={[1, 1, 1.6]}>
          <sphereGeometry args={[0.2, 16, 16]} />
          {white}
        </mesh>
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
            <mesh geometry={bladeGeometry} position={[0, 0.15, 0]} rotation={[0, 0.12, 0]}>
              {white}
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const TURBINES = [
  { x: 12, z: -6, scale: 1.25, yaw: -0.35, speed: 0.9 },
  { x: -14, z: -20, scale: 1.2, yaw: 0.25, speed: 0.7 },
  { x: 26, z: -32, scale: 1.3, yaw: -0.5, speed: 0.8 },
  { x: -34, z: -44, scale: 1.3, yaw: 0.4, speed: 0.6 },
  { x: 3, z: -52, scale: 1.4, yaw: 0.1, speed: 0.75 },
  { x: -10, z: -75, scale: 1.6, yaw: -0.2, speed: 0.65 },
  { x: 38, z: -70, scale: 1.6, yaw: -0.3, speed: 0.85 },
  { x: -52, z: -90, scale: 1.8, yaw: 0.3, speed: 0.55 },
  { x: 18, z: -100, scale: 1.8, yaw: 0.0, speed: 0.7 },
  { x: -25, z: -120, scale: 1.9, yaw: 0.2, speed: 0.6 },
  { x: 55, z: -115, scale: 1.9, yaw: -0.2, speed: 0.8 },
];

/* ---------- Lights: golden hour shifts toward sunset as you scroll ---------- */
function Lights() {
  const sun = useRef();
  useFrame(() => {
    const t = input.s;
    sun.current.position.set(-50 + t * 70, 45 - t * 28, 40);
    sun.current.intensity = 2.4 - t * 0.7;
    sun.current.color.setHSL(0.095 - t * 0.04, 0.95, 0.78 - t * 0.12);
  });
  return (
    <>
      <hemisphereLight args={['#bcd6ff', '#6b8f3a', 1.1]} />
      <directionalLight ref={sun} position={[-50, 45, 40]} intensity={2.4} color="#ffdca8" />
    </>
  );
}

/* ---------- Camera rig: responsive + cursor + scroll ---------- */
function Rig() {
  const { size } = useThree();
  useFrame(({ camera, clock }) => {
    // smooth the raw inputs
    input.sx = lerp(input.sx, input.nx, 0.06);
    input.sy = lerp(input.sy, input.ny, 0.06);
    input.s = lerp(input.s, input.scroll, 0.06);
    input.vel *= 0.9;

    // idle sway so touch screens and still cursors never look frozen
    const t = clock.elapsedTime;
    const swayX = Math.sin(t * 0.25) * 1.2;
    const swayY = Math.cos(t * 0.2) * 0.4;

    // responsive framing for phones / tablets / desktops
    const aspect = size.width / size.height;
    const portrait = aspect < 0.85;
    const mid = aspect < 1.25;
    const targetFov = portrait ? 74 : mid ? 60 : 50;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = lerp(camera.fov, targetFov, 0.1);
      camera.updateProjectionMatrix();
    }
    const back = portrait ? 5 : mid ? 2 : 0;

    const s = input.s;
    camera.position.x = lerp(camera.position.x, input.sx * 7 + swayX, 0.08);
    camera.position.y = lerp(camera.position.y, 7 + input.sy * 3 + s * 3 + swayY, 0.08);
    camera.position.z = lerp(camera.position.z, 26 + back - s * 26, 0.08);
    camera.lookAt(input.sx * -5, 10 + s * 2 + input.sy * 2, -40 - s * 25);
    camera.rotation.z += input.sx * -0.015; // subtle banking toward the cursor
  });
  return null;
}

export default function Background3D() {
  // lighter scene on small screens
  const { segs, trees, dpr } = useMemo(() => {
    const small = typeof window !== 'undefined' && window.innerWidth < 768;
    return small
      ? { segs: 80, trees: 200, dpr: [1, 1.25] }
      : { segs: 160, trees: 420, dpr: [1, 1.75] };
  }, []);

  useEffect(() => {
    const onMove = (e) => {
      input.nx = (e.clientX / window.innerWidth) * 2 - 1;
      input.ny = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      input.scroll = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      input.vel += window.scrollY - input.lastY; // scroll speed
      input.lastY = window.scrollY;
    };
    window.addEventListener('pointermove', onMove); // mouse + touch + pen
    window.addEventListener('scroll', onScroll, { passive: true });
    input.lastY = window.scrollY;
    onScroll();
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 bg-slate-950">
      <Canvas
        flat
        camera={{ position: [0, 7, 26], fov: 50, near: 0.5, far: 900 }}
        dpr={dpr}
        gl={{ antialias: true }}
      >
        <fog attach="fog" args={[HAZE, 50, 240]} />
        <Lights />
        <Sky />
        <Clouds />
        <Terrain segs={segs} />
        <Trees count={trees} />
        {TURBINES.map((t, i) => (
          <Turbine key={i} {...t} phase={i * 1.3} />
        ))}
        <Rig />
      </Canvas>

      {/* lighter overlay: darkest behind the text, scene stays bright at the edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 38%, rgba(2,6,23,0.68) 0%, rgba(2,6,23,0.4) 55%, rgba(2,6,23,0.2) 100%), linear-gradient(to bottom, rgba(2,6,23,0) 55%, rgba(2,6,23,0.65) 100%)',
        }}
      />
    </div>
  );
}