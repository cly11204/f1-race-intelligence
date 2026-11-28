'use client';
/**
 * APEX-01 — procedural Formula-style car.
 *
 * PLACEHOLDER ASSET. Built entirely from Three.js primitives so the prototype has no
 * licensing dependency. It is art-directed to read well at hero scale, but it is NOT a
 * production-quality model. Replace by exporting a <CarModel/> that loads a licensed GLB
 * (see /docs/ASSETS.md) — the scene, camera rig and homepage do not need to change.
 *
 * Axes: +X = forward (nose), +Y = up, Z = width. Ground at y = 0.
 */
import type { ThreeElements } from '@react-three/fiber';
import { forwardRef, useMemo } from 'react';
import * as THREE from 'three';

/* ---------------- materials ---------------- */
function useCarbonTexture() {
  return useMemo(() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#0b0b0d';
    g.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const on = (x + y) % 2 === 0;
        const grd = on ? g.createLinearGradient(x * 8, 0, x * 8 + 8, 0) : g.createLinearGradient(0, y * 8, 0, y * 8 + 8);
        grd.addColorStop(0, '#0a0a0c');
        grd.addColorStop(0.5, '#26272b');
        grd.addColorStop(1, '#0a0a0c');
        g.fillStyle = grd;
        g.fillRect(x * 8 + 0.5, y * 8 + 0.5, 7, 7);
      }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(10, 10);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);
}

function useMaterials() {
  const carbonMap = useCarbonTexture();
  return useMemo(
    () => ({
      paint: new THREE.MeshPhysicalMaterial({ color: '#d40800', metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
      paintDark: new THREE.MeshPhysicalMaterial({ color: '#6e0300', metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }),
      carbon: new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: carbonMap ?? undefined, metalness: 0.5, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
      gloss: new THREE.MeshPhysicalMaterial({ color: '#0c0c0e', metalness: 0.6, roughness: 0.18, clearcoat: 1 }),
      white: new THREE.MeshPhysicalMaterial({ color: '#f2efe8', metalness: 0.1, roughness: 0.35, clearcoat: 1 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#101012', roughness: 0.92, metalness: 0 }),
      rim: new THREE.MeshStandardMaterial({ color: '#1b1c1f', roughness: 0.28, metalness: 1 }),
      titanium: new THREE.MeshStandardMaterial({ color: '#2b2d31', roughness: 0.35, metalness: 1 }),
      compound: new THREE.MeshStandardMaterial({ color: '#E10600', roughness: 0.6, emissive: '#3a0000' }),
      intake: new THREE.MeshStandardMaterial({ color: '#000000', roughness: 1 }),
      visor: new THREE.MeshPhysicalMaterial({ color: '#050505', metalness: 1, roughness: 0.05, clearcoat: 1 }),
      glow: new THREE.MeshBasicMaterial({ color: '#ff1a0a', toneMapped: false }),
    }),
    [carbonMap],
  );
}

/* ---------------- geometry helpers ---------------- */
/** Extrude a side profile (x,y) across Z, centred on z = 0, with optional taper along X. */
function profileGeo(
  pts: [number, number][],
  width: number,
  opts: { bevel?: number; taper?: (x: number) => { s: number; dz?: number } } = {},
) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const bevel = opts.bevel ?? 0.03;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 8,
  });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  if (opts.taper) {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const { s, dz = 0 } = opts.taper(p.getX(i));
      p.setZ(i, p.getZ(i) * s + dz);
    }
    p.needsUpdate = true;
  }
  g.computeVertexNormals();
  return g;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

function Rod({ a, b, r = 0.012, material }: { a: [number, number, number]; b: [number, number, number]; r?: number; material: THREE.Material }) {
  const { pos, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    return {
      pos: va.clone().add(vb).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
      len: dir.length(),
    };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat} material={material}>
      <cylinderGeometry args={[r, r, len, 8]} />
    </mesh>
  );
}

/* ---------------- wheel ---------------- */
function Wheel({ position, radius, width, m }: { position: [number, number, number]; radius: number; width: number; m: ReturnType<typeof useMaterials> }) {
  const tyre = useMemo(() => {
    const rIn = radius * 0.64, h = width / 2, c = 0.06;
    const pts: THREE.Vector2[] = [];
    pts.push(new THREE.Vector2(rIn, -h));
    for (let i = 0; i <= 6; i++) {
      const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
      pts.push(new THREE.Vector2(radius - c + Math.cos(a) * c, -h + c + Math.sin(a) * c));
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      pts.push(new THREE.Vector2(radius - c + Math.cos(a) * c, h - c + Math.sin(a) * c));
    }
    pts.push(new THREE.Vector2(rIn, h));
    const g = new THREE.LatheGeometry(pts, 64);
    g.rotateX(Math.PI / 2);
    return g;
  }, [radius, width]);
  const side = Math.sign(position[2]);
  return (
    <group position={position}>
      <mesh geometry={tyre} material={m.rubber} castShadow />
      <mesh rotation-x={Math.PI / 2} material={m.rim}>
        <cylinderGeometry args={[radius * 0.64, radius * 0.64, width * 0.9, 40]} />
      </mesh>
      {/* aero wheel cover */}
      <mesh rotation-x={Math.PI / 2} position-z={side * (width / 2 + 0.002)} material={m.gloss}>
        <cylinderGeometry args={[radius * 0.62, radius * 0.62, 0.01, 40]} />
      </mesh>
      {/* compound marking ring */}
      <mesh position-z={side * (width / 2 + 0.004)} material={m.compound}>
        <torusGeometry args={[radius * 0.8, 0.007, 6, 64]} />
      </mesh>
      <mesh position-z={side * (width / 2 + 0.008)} material={m.titanium}>
        <cylinderGeometry args={[0.04, 0.04, 0.02, 6]} />
      </mesh>
    </group>
  );
}

/* ---------------- car ---------------- */
export const CarModel = forwardRef<THREE.Group, ThreeElements['group']>(function CarModel(props, ref) {
  const m = useMaterials();

  const geos = useMemo(() => {
    const monocoque = profileGeo(
      [[-0.45, 0.12], [1.4, 0.14], [1.4, 0.42], [0.75, 0.56], [0.35, 0.6], [-0.45, 0.64]],
      0.64,
      { bevel: 0.05, taper: (x) => ({ s: lerp(1, 0.78, (x - 0.4) / 1.0) }) },
    );
    const engineCover = profileGeo(
      [[0.0, 0.15], [0.0, 0.66], [-0.14, 1.0], [-0.58, 1.0], [-1.35, 0.64], [-2.1, 0.38], [-2.1, 0.15]],
      0.46,
      { bevel: 0.05, taper: (x) => ({ s: lerp(1, 0.38, (-x - 0.4) / 1.7) }) },
    );
    const finGeo = profileGeo([[-0.6, 0.98], [-2.02, 0.66], [-2.02, 0.92], [-1.0, 1.02]], 0.012, { bevel: 0.003 });
    const pod = (side: number) =>
      profileGeo(
        [[0.8, 0.14], [0.8, 0.5], [0.62, 0.58], [-0.2, 0.55], [-1.3, 0.32], [-1.7, 0.2], [-1.7, 0.14]],
        0.5,
        { bevel: 0.07, taper: (x) => { const t = (-x + 0.1) / 1.8; return { s: lerp(1, 0.35, t), dz: -side * lerp(0, 0.22, t) }; } },
      );
    const nose = new THREE.CylinderGeometry(0.06, 0.22, 1.55, 28, 1);
    nose.rotateZ(-Math.PI / 2);
    nose.scale(1, 0.62, 1.25);
    const floor = profileGeo(
      [[-1.95, 0.0], [1.3, 0.0], [1.45, 0.03], [1.3, 0.06], [-1.95, 0.08]],
      1.55,
      { bevel: 0.01, taper: (x) => ({ s: x > 0.9 ? lerp(1, 0.45, (x - 0.9) / 0.5) : 1 }) },
    );
    return { monocoque, engineCover, finGeo, podL: pod(1), podR: pod(-1), nose, floor };
  }, []);

  const F = { x: 1.82, r: 0.355, w: 0.3, z: 0.79 };
  const R = { x: -1.58, r: 0.37, w: 0.4, z: 0.75 };

  return (
    <group ref={ref} {...props}>
      {/* floor & plank */}
      <mesh geometry={geos.floor} material={m.carbon} position-y={0.04} castShadow />
      <mesh position={[-0.3, 0.035, 0]} material={m.gloss}>
        <boxGeometry args={[3.2, 0.02, 0.28]} />
      </mesh>

      {/* survival cell + nose */}
      <mesh geometry={geos.monocoque} material={m.paint} castShadow />
      <mesh geometry={geos.nose} material={m.paint} position={[2.12, 0.29, 0]} rotation-z={-0.1} castShadow />
      <mesh material={m.carbon} position={[2.86, 0.215, 0]} scale={[1, 0.55, 0.9]}>
        <sphereGeometry args={[0.07, 20, 12]} />
      </mesh>
      {/* black spine stripe on nose */}
      <mesh material={m.gloss} position={[1.75, 0.405, 0]} rotation-z={-0.13}>
        <boxGeometry args={[0.9, 0.012, 0.09]} />
      </mesh>

      {/* engine cover, airbox and fin */}
      <mesh geometry={geos.engineCover} material={m.paint} castShadow />
      <mesh material={m.intake} position={[-0.1, 0.9, 0]}>
        <boxGeometry args={[0.05, 0.14, 0.16]} />
      </mesh>
      <mesh geometry={geos.finGeo} material={m.carbon} />
      <mesh material={m.white} position={[-0.9, 0.86, 0]} rotation-z={0.42}>
        <boxGeometry args={[1.1, 0.012, 0.25]} />
      </mesh>

      {/* sidepods */}
      <group position-z={0.52}>
        <mesh geometry={geos.podL} material={m.paint} castShadow />
        <mesh material={m.intake} position={[0.81, 0.33, 0.02]}>
          <boxGeometry args={[0.02, 0.3, 0.38]} />
        </mesh>
      </group>
      <group position-z={-0.52}>
        <mesh geometry={geos.podR} material={m.paint} castShadow />
        <mesh material={m.intake} position={[0.81, 0.33, -0.02]}>
          <boxGeometry args={[0.02, 0.3, 0.38]} />
        </mesh>
      </group>
      {/* lower carbon sidepod undercut */}
      <mesh material={m.carbon} position={[-0.3, 0.13, 0]}>
        <boxGeometry args={[2.1, 0.06, 1.5]} />
      </mesh>
      {/* red light strip (rear rain light) */}
      <mesh material={m.glow} position={[-2.13, 0.3, 0]}>
        <boxGeometry args={[0.02, 0.06, 0.07]} />
      </mesh>

      {/* cockpit: driver helmet + halo */}
      <mesh material={m.white} position={[0.18, 0.68, 0]} castShadow>
        <sphereGeometry args={[0.13, 32, 20]} />
      </mesh>
      <mesh material={m.visor} position={[0.24, 0.7, 0]} rotation-z={-0.2} scale={[0.7, 0.5, 1]}>
        <sphereGeometry args={[0.13, 24, 12, 0, Math.PI]} />
      </mesh>
      <mesh material={m.paint} position={[0.18, 0.75, 0]} scale={[1.02, 0.5, 1.02]}>
        <sphereGeometry args={[0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <group position={[0.3, 0.8, 0]}>
        <mesh material={m.titanium} rotation={[Math.PI / 2, 0, -Math.PI / 2]} scale={[1.25, 1, 1]}>
          <torusGeometry args={[0.29, 0.028, 12, 40, Math.PI]} />
        </mesh>
      </group>
      <Rod a={[0.66, 0.8, 0]} b={[0.82, 0.56, 0]} r={0.025} material={m.titanium} />
      <Rod a={[0.3, 0.8, 0.29]} b={[0.05, 0.62, 0.27]} r={0.025} material={m.titanium} />
      <Rod a={[0.3, 0.8, -0.29]} b={[0.05, 0.62, -0.27]} r={0.025} material={m.titanium} />

      {/* mirrors */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Rod a={[0.6, 0.56, s * 0.3]} b={[0.58, 0.66, s * 0.46]} r={0.01} material={m.carbon} />
          <mesh material={m.paint} position={[0.58, 0.67, s * 0.48]}>
            <boxGeometry args={[0.06, 0.06, 0.14]} />
          </mesh>
        </group>
      ))}

      {/* front wing */}
      <group position={[2.72, 0, 0]}>
        <mesh material={m.carbon} position={[0.02, 0.09, 0]}>
          <boxGeometry args={[0.36, 0.022, 1.86]} />
        </mesh>
        <mesh material={m.paint} position={[-0.1, 0.14, 0]} rotation-z={0.28}>
          <boxGeometry args={[0.2, 0.016, 1.72]} />
        </mesh>
        <mesh material={m.paintDark} position={[-0.2, 0.2, 0]} rotation-z={0.48}>
          <boxGeometry args={[0.16, 0.014, 1.6]} />
        </mesh>
        <mesh material={m.white} position={[-0.27, 0.255, 0]} rotation-z={0.62}>
          <boxGeometry args={[0.1, 0.012, 1.5]} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} material={m.carbon} position={[-0.05, 0.16, s * 0.94]}>
            <boxGeometry args={[0.5, 0.2, 0.018]} />
          </mesh>
        ))}
        {[0.12, -0.12].map((z) => (
          <mesh key={z} material={m.carbon} position={[0.02, 0.15, z]}>
            <boxGeometry args={[0.22, 0.12, 0.014]} />
          </mesh>
        ))}
      </group>

      {/* rear wing */}
      <group position={[-2.28, 0, 0]}>
        {[1, -1].map((s) => (
          <mesh key={s} material={m.carbon} position={[0, 0.74, s * 0.5]}>
            <boxGeometry args={[0.62, 0.52, 0.02]} />
          </mesh>
        ))}
        <mesh material={m.paint} position={[0.02, 0.88, 0]} rotation-z={-0.08}>
          <boxGeometry args={[0.36, 0.03, 0.99]} />
        </mesh>
        <mesh material={m.gloss} position={[-0.14, 0.97, 0]} rotation-z={-0.45}>
          <boxGeometry args={[0.22, 0.022, 0.99]} />
        </mesh>
        <mesh material={m.white} position={[-0.21, 1.02, 0]} rotation-z={-0.45}>
          <boxGeometry args={[0.04, 0.024, 0.99]} />
        </mesh>
        <mesh material={m.carbon} position={[0.0, 0.42, 0]} rotation-z={-0.1}>
          <boxGeometry args={[0.24, 0.02, 0.9]} />
        </mesh>
        <mesh material={m.carbon} position={[0.12, 0.62, 0]}>
          <boxGeometry args={[0.1, 0.5, 0.03]} />
        </mesh>
        {/* diffuser strakes */}
        {[-0.45, -0.22, 0, 0.22, 0.45].map((z) => (
          <mesh key={z} material={m.carbon} position={[0.22, 0.12, z]} rotation-z={-0.3}>
            <boxGeometry args={[0.38, 0.14, 0.012]} />
          </mesh>
        ))}
      </group>

      {/* suspension */}
      {[1, -1].map((s) => (
        <group key={s}>
          <Rod a={[1.55, 0.42, s * 0.22]} b={[F.x, 0.4, s * (F.z - 0.12)]} material={m.carbon} />
          <Rod a={[2.05, 0.4, s * 0.18]} b={[F.x, 0.4, s * (F.z - 0.12)]} material={m.carbon} />
          <Rod a={[1.55, 0.22, s * 0.28]} b={[F.x, 0.26, s * (F.z - 0.12)]} material={m.carbon} />
          <Rod a={[2.05, 0.22, s * 0.24]} b={[F.x, 0.26, s * (F.z - 0.12)]} material={m.carbon} />
          <Rod a={[-1.25, 0.4, s * 0.25]} b={[R.x, 0.44, s * (R.z - 0.16)]} material={m.carbon} />
          <Rod a={[-1.95, 0.4, s * 0.2]} b={[R.x, 0.44, s * (R.z - 0.16)]} material={m.carbon} />
          <Rod a={[-1.25, 0.22, s * 0.3]} b={[R.x, 0.24, s * (R.z - 0.16)]} material={m.carbon} />
        </group>
      ))}

      {/* wheels */}
      <Wheel position={[F.x, F.r, F.z]} radius={F.r} width={F.w} m={m} />
      <Wheel position={[F.x, F.r, -F.z]} radius={F.r} width={F.w} m={m} />
      <Wheel position={[R.x, R.r, R.z]} radius={R.r} width={R.w} m={m} />
      <Wheel position={[R.x, R.r, -R.z]} radius={R.r} width={R.w} m={m} />
    </group>
  );
});
