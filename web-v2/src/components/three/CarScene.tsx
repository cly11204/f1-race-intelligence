'use client';
/**
 * The APEX studio: lighting, reflective floor, camera rig and choreography.
 * Asset-agnostic — swap <CarModel/> for a GLB-backed component without touching this file.
 */
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import type { MotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CarModel } from './CarModel';

export interface SceneControl {
  /** performance.now() when the intro started; null = intro not running */
  introStart: number | null;
  /** jump straight to the final state */
  skipped: boolean;
  autoRotate: boolean;
  /** user yaw offset (radians), driven by drag + rotate buttons */
  yaw: number;
  yawTarget: number;
  dragging: boolean;
  /** 0..1 how far the hero composition is shifted right (desktop) */
  heroShift: number;
}

const INTRO = 4.0; // seconds
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* Camera stations for the scroll story. [position, target, shift] */
const STATIONS: { pos: [number, number, number]; target: [number, number, number]; shift: number }[] = [
  { pos: [8.4, 2.7, 8.8], target: [0, 0.5, 0], shift: 1 }, // hero
  { pos: [5.0, 0.75, 2.4], target: [2.5, 0.22, 0], shift: 0.7 }, // front wing
  { pos: [1.6, 3.3, 2.1], target: [0.4, 0.7, 0], shift: 0.7 }, // halo / cockpit
  { pos: [-0.2, 0.9, 4.6], target: [-0.4, 0.35, 0], shift: 0.7 }, // sidepod & floor
  { pos: [-5.6, 1.9, 2.8], target: [-2.2, 0.75, 0], shift: 0.7 }, // rear wing
];

function Rig({ progress, control }: { progress?: MotionValue<number>; control: React.RefObject<SceneControl> }) {
  const car = useRef<THREE.Group>(null);
  const sweep = useRef<THREE.PointLight>(null);
  const key = useRef<THREE.SpotLight>(null);
  const { camera, size, scene } = useThree();
  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();
  const look = useRef(new THREE.Vector3(0, 0.42, 0));
  const spin = useRef(0);

  useFrame((_, dt) => {
    const c = control.current;
    if (!c || !car.current) return;
    const now = performance.now();
    const t = c.skipped || c.introStart == null ? 99 : (now - c.introStart) / 1000;

    /* --- intro choreography --- */
    const ignition = smooth(0, 1.2, t); // red light + silhouette
    const reveal = smooth(1, 2.2, t); // light sweep
    const rotation = easeInOut(Math.min(1, Math.max(0, (t - 1.8) / 2.2))); // 360°
    scene.environmentIntensity = 0.08 + 0.92 * smooth(0.6, 2.6, t);
    if (key.current) key.current.intensity = 45 * smooth(1.2, 3, t);
    if (sweep.current) {
      sweep.current.position.x = THREE.MathUtils.lerp(4, -4, reveal);
      sweep.current.intensity = t < 99 ? 40 * Math.sin(Math.PI * reveal) + 8 * ignition : 0;
    }

    /* --- scroll story --- */
    const p = progress?.get() ?? 0;
    const seg = Math.min(STATIONS.length - 1.0001, p * (STATIONS.length - 1));
    const i = Math.floor(seg);
    const f = easeInOut(seg - i);
    const A = STATIONS[i], B = STATIONS[i + 1];
    tmpPos.set(...A.pos).lerp(new THREE.Vector3(...B.pos), f);
    tmpTarget.set(...A.target).lerp(new THREE.Vector3(...B.target), f);
    const story = smooth(0.0, 0.08, p); // 0 at hero, 1 once the story starts

    // portrait screens: pull back so the whole car fits the narrow frame
    const aspect = size.width / Math.max(1, size.height);
    let k = 1;
    if (aspect < 1) {
      k = 1 + (1 - aspect) * 1.5 * (1 - story) + (1 - aspect) * 0.4 * story;
      tmpPos.sub(tmpTarget).multiplyScalar(k).add(tmpTarget);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.near = 9 * k;
      scene.fog.far = 22 * k;
    }

    // intro dolly: start wide and low
    const introPull = 1 - smooth(0, INTRO, t);
    tmpPos.add(new THREE.Vector3(3 * introPull, -0.8 * introPull, 2 * introPull));
    camera.position.lerp(tmpPos, t < INTRO ? 1 : Math.min(1, dt * 6));
    look.current.lerp(tmpTarget, t < INTRO ? 1 : Math.min(1, dt * 6));
    camera.lookAt(look.current);

    // hero composition: push the frustum so the car sits right of the headline
    const shiftAmt = c.heroShift * THREE.MathUtils.lerp(A.shift, B.shift, f);
    const off = size.width * 0.16 * shiftAmt;
    // mobile: lift the car into the empty upper half, above the headline
    const offY = c.heroShift === 0 ? size.height * 0.25 * (1 - story) : 0;
    if (off > 0.5 || offY > 0.5) (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, -off, offY, size.width, size.height);
    else (camera as THREE.PerspectiveCamera).clearViewOffset();

    /* --- car yaw: intro spin + idle auto-rotate + user drag, fades out during story --- */
    if (t >= INTRO && c.autoRotate && !c.dragging && story < 0.01) c.yawTarget += dt * 0.18;
    c.yaw = THREE.MathUtils.lerp(c.yaw, c.yawTarget, Math.min(1, dt * 8));
    spin.current = rotation * Math.PI * 2;
    const baseYaw = -0.35 + spin.current;
    car.current.rotation.y = THREE.MathUtils.lerp(baseYaw + c.yaw, 0, story);
    car.current.position.y = 0.005 * Math.sin(now / 900) * (1 - story);
  });

  return (
    <>
      <CarModel ref={car} />
      <spotLight ref={key} position={[3, 6, 4]} angle={0.5} penumbra={0.8} intensity={0} color="#fff3ea" castShadow={false} />
      <pointLight ref={sweep} position={[4, 1.4, 1.8]} color="#ff2410" distance={8} decay={1.6} intensity={0} />
      <pointLight position={[-4, 0.6, -2.5]} color="#e10600" intensity={9} distance={10} decay={1.4} />
      <pointLight position={[0, 0.25, 3]} color="#ff3b2f" intensity={1.2} distance={5} decay={2} />
    </>
  );
}

function Floor({ quality }: { quality: 'high' | 'low' }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0}>
      <planeGeometry args={[60, 60]} />
      {quality === 'high' ? (
        <MeshReflectorMaterial
          resolution={512}
          mixBlur={1}
          mixStrength={1.6}
          blur={[400, 120]}
          roughness={0.9}
          depthScale={1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.2}
          color="#0a0a0b"
          metalness={0.6}
          mirror={0.6}
        />
      ) : (
        <meshStandardMaterial color="#0a0a0b" roughness={0.6} metalness={0.4} />
      )}
    </mesh>
  );
}

function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={2.6} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 2.2, 1]} />
      <Lightformer form="rect" intensity={1.2} position={[0, 5, 3]} rotation-x={Math.PI / 2.4} scale={[10, 0.4, 1]} />
      <Lightformer form="rect" color="#ff2a1a" intensity={3} position={[-6, 1, -1]} rotation-y={Math.PI / 2} scale={[10, 1.4, 1]} />
      <Lightformer form="rect" color="#ffffff" intensity={1.6} position={[6, 1.2, 2]} rotation-y={-Math.PI / 2} scale={[10, 0.5, 1]} />
      <Lightformer form="ring" color="#e10600" intensity={3} position={[0, 2, -7]} scale={4} />
    </Environment>
  );
}

function Resize({ control }: { control: React.RefObject<SceneControl> }) {
  const { size } = useThree();
  useEffect(() => {
    if (control.current) control.current.heroShift = size.width >= 900 ? 1 : 0;
  }, [size.width, control]);
  return null;
}

export default function CarScene({
  progress,
  control,
  onReady,
  active = true,
}: {
  progress?: MotionValue<number>;
  control: React.RefObject<SceneControl>;
  onReady?: () => void;
  active?: boolean;
}) {
  const quality: 'high' | 'low' =
    typeof window !== 'undefined' && (window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4) ? 'low' : 'high';
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={quality === 'high' ? [1, 1.75] : [1, 1.25]}
      camera={{ fov: 30, near: 0.1, far: 60, position: [9.7, 1.5, 7.9] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, powerPreference: 'high-performance' }}
      onCreated={({ gl, scene }) => {
        gl.toneMappingExposure = 1.05;
        scene.background = new THREE.Color('#050505');
        scene.fog = new THREE.Fog('#050505', 9, 22);
        onReady?.();
      }}
    >
      <Resize control={control} />
      <Studio />
      <Rig progress={progress} control={control} />
      <Floor quality={quality} />
      <ContactShadows position={[0, 0.002, 0]} opacity={0.85} scale={9} blur={2.4} far={1.2} resolution={512} color="#000000" />
    </Canvas>
  );
}
