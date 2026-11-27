import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// shared input: cursor -1..1, scroll 0..1
const input = { x: 0, y: 0, scroll: 0 };
const TOWER_H = 6;

/* ---------- terrain height (flat near the hero turbine, hills far away) ---------- */
function hill(x, z) {
  const d = Math.hypot(x, z);
  const f = THREE.MathUtils.smoothstep(d, 14, 45);
  return f * (Math.sin(x * 0.06) * Math.cos(z * 0.05) * 3 + Math.sin(x * 0.13 + z * 0.1) * 0.8 + 2);
}

/* ---------- realistic blade: tapered chord, twist, airfoil cross-section ---------- */
function makeBladeGeometry(length = 4.2, segs = 28, pts = 18) {
  const pos = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = 0.15 + t * length;
    const chord = 0.12 + 0.75 * Math.pow(1 - t, 0.85) * (0.55 + 0.45 * Math.min(t * 6, 1));
    const thick = THREE.MathUtils.lerp(0.2, 0.07, t);
    const twist = (1 - t) * 0.55; // more pitch at the root, flat at the tip
    for (let j = 0; j < pts; j++) {
      const th = (j / pts) * Math.PI * 2;
      const u = (Math.cos(th) + 1) / 2; // 0 = leading edge, 1 = trailing edge
      const x = (u - 0.25) * chord;
      const z = Math.sin(th) * thick * chord * (1 - u * 0.6);
      const xr = x * Math.cos(twist) - z * Math.sin(twist);
      const zr = x * Math.sin(twist) + z * Math.cos(twist);
      pos.push(xr, r, zr);
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < pts; j++) {
      const a = i * pts + j;
      const b = i * pts + ((j + 1) % pts);
      const c = (i + 1) * pts + j;
      const d = (i + 1) * pts + ((j + 1) % pts);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ---------- turbine ---------- */
function Turbine({ position = [0, 0, 0], scale = 1, follow = false, phase = 0, speed = 1 }) {
  const yaw = useRef();
  const rotor = useRef();
  const blade = useMemo(() => makeBladeGeometry(), []);

  useFrame((state, dt) => {
    const target = follow
      ? input.x * 0.55
      : Math.sin(state.clock.elapsedTime * 0.1 + phase) * 0.2;
    yaw.current.rotation.y = THREE.MathUtils.damp(yaw.current.rotation.y, target, 2, dt);
    const boost = 0.7 + input.scroll * 5 + (follow ? Math.abs(input.x) * 0.6 : 0);
    rotor.current.rotation.z -= dt * speed * boost;
  });

  return (
    <group position={position} scale={scale}>
      {/* tapered tubular tower */}
      <mesh castShadow position={[0, TOWER_H / 2, 0]}>
        <cylinderGeometry args={[0.09, 0.17, TOWER_H, 40]} />
        <meshStandardMaterial color="#eef1f4" roughness={0.45} />
      </mesh>

      <group ref={yaw} position={[0, TOWER_H, 0]}>
        {/* nacelle */}
        <mesh castShadow position={[0, 0.05, -0.1]}>
          <boxGeometry args={[0.3, 0.32, 0.95]} />
          <meshStandardMaterial color="#e6eaee" roughness={0.4} />
        </mesh>
        <mesh castShadow position={[0, 0.05, -0.62]}>
          <sphereGeometry args={[0.16, 20, 20]} />
          <meshStandardMaterial color="#e6eaee" roughness={0.4} />
        </mesh>

        {/* rotor */}
        <group ref={rotor} position={[0, 0.05, 0.42]}>
          <mesh castShadow>
            <sphereGeometry args={[0.17, 24, 24]} />
            <meshStandardMaterial color="#f5f7f9" roughness={0.3} />
          </mesh>
          <mesh castShadow position={[0, 0, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.16, 0.42, 28]} />
            <meshStandardMaterial color="#f5f7f9" roughness={0.3} />
          </mesh>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
              <mesh geometry={blade} castShadow>
                <meshStandardMaterial
                  color="#f7f9fb"
                  roughness={0.3}
                  metalness={0.05}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}

/* ---------- ground with rolling hills ---------- */
function Ground() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(240, 240, 160, 160);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      p.setZ(i, hill(p.getX(i), -p.getY(i)));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <meshStandardMaterial color="#4b8a3e" roughness={1} />
    </mesh>
  );
}

/* ---------- sky gradient dome ---------- */
function Sky() {
  return (
    <mesh>
      <sphereGeometry args={[180, 32, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        uniforms={{
          top: { value: new THREE.Color('#2f6fc4') },
          bottom: { value: new THREE.Color('#cfe3f2') },
        }}
        vertexShader={`varying float h;
          void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
        fragmentShader={`uniform vec3 top; uniform vec3 bottom; varying float h;
          void main(){ gl_FragColor = vec4(mix(bottom, top, pow(max(h,0.0), 0.6)), 1.0); }`}
      />
    </mesh>
  );
}

/* ---------- drifting clouds ---------- */
function Cloud({ start, y, z, s, v }) {
  const ref = useRef();
  useFrame((_, dt) => {
    ref.current.position.x += dt * v;
    if (ref.current.position.x > 90) ref.current.position.x = -90;
  });
  return (
    <group ref={ref} position={[start, y, z]} scale={s}>
      {[[0, 0, 0, 3], [2.8, -0.3, 0.5, 2.4], [-2.8, -0.4, 0, 2.2], [1, 0.8, -0.5, 2.2]].map(([x, yy, zz, r], i) => (
        <mesh key={i} position={[x, yy, zz]}>
          <sphereGeometry args={[r, 16, 16]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.9} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- camera follows cursor + scroll ---------- */
function Rig() {
  const t = useRef(0);
  const look = useRef(new THREE.Vector3(0, 3.2, 0));
  useFrame(({ camera }, dt) => {
    t.current = THREE.MathUtils.damp(t.current, input.scroll, 3, dt);
    const s = t.current;
    const tx = THREE.MathUtils.lerp(0, 2.2, s) + input.x * 1.8;
    const ty = THREE.MathUtils.lerp(2.6, TOWER_H + 0.4, s) + input.y * 0.9;
    const tz = THREE.MathUtils.lerp(16, 4.6, s);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 4, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tz, 4, dt);
    look.current.set(0, THREE.MathUtils.lerp(3.4, TOWER_H + 0.1, s), 0);
    camera.lookAt(look.current);
  });
  return null;
}

/* ---------- scene ---------- */
const FAR_TURBINES = [
  [-24, -34, 0.9, 1], [-38, -52, 1.0, 2], [26, -40, 0.95, 3],
  [42, -60, 1.1, 4], [-8, -70, 1.0, 5], [60, -35, 0.8, 6], [-58, -30, 0.85, 7],
];

export default function WindScene() {
  useEffect(() => {
    const onMove = (e) => {
      input.x = (e.clientX / window.innerWidth) * 2 - 1;
      input.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      input.scroll = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 2.6, 16], fov: 45 }}>
      <fog attach="fog" args={['#cfe3f2', 45, 150]} />
      <Sky />
      <hemisphereLight args={['#bcd8ff', '#4b6b3a', 0.7]} />
      <directionalLight
        position={[18, 24, 12]}
        intensity={2.4}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-far={80}
        shadow-bias={-0.0004}
      />

      <Ground />
      <Turbine follow speed={1.1} />
      {FAR_TURBINES.map(([x, z, sc, ph]) => (
        <Turbine key={ph} position={[x, hill(x, z), z]} scale={sc * 1.6} phase={ph} speed={0.8 + ph * 0.05} />
      ))}

      <Cloud start={-50} y={38} z={-60} s={2.2} v={0.8} />
      <Cloud start={10} y={45} z={-80} s={2.8} v={0.5} />
      <Cloud start={60} y={34} z={-50} s={2} v={0.9} />
      <Cloud start={-20} y={50} z={-100} s={3} v={0.4} />
      <Cloud start={35} y={30} z={-40} s={1.6} v={0.7} />

      <Rig />
    </Canvas>
  );
}