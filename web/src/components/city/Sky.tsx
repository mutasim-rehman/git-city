"use client";

import { useEffect,useMemo,useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { seededRng } from "@/components/city/utils/seededRng";

// ─── Sky Dome ─────────────────────────────────────────────────────────────────

export function SkyDome({ stops, radius=3800 }: { stops: [number, string][]; radius?:number }) {
  const dome=useRef<THREE.Mesh>(null);
  useFrame(({camera})=>{dome.current?.position.copy(camera.position)});
  const material = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 4;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d")!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 1024);
    for (const [stop, color] of stops) gradient.addColorStop(stop, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 4, 1024);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      depthTest: false,
    });
  }, [stops]);

  useEffect(()=>()=>{material.map?.dispose();material.dispose()},[material]);
  return (
    <mesh ref={dome} material={material} renderOrder={-1000} frustumCulled={false}>
      <sphereGeometry args={[radius, 32, 48]} />
    </mesh>
  );
}

// ─── Stars ────────────────────────────────────────────────────────────────────

export function Stars() {
  const points = useMemo(() => {
    const count = 1400;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = seededRng(i * 991) * Math.PI * 2;
      const phi = Math.acos(seededRng(i * 577) * 0.62 + 0.38);
      const r = 3600 + seededRng(i * 313) * 200;
      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return positions;
  }, []);

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(points, 3));
    return g;
  }, [points]);

  return (
    <points geometry={geo}>
      <pointsMaterial color="#E8D5A5" size={3.2} sizeAttenuation fog={false} transparent opacity={0.78} />
    </points>
  );
}

/** Sun disc in the sky — edit colors/sizes here. */
export function SunDisc({ position }: { position: [number, number, number] }) {
  return (
    <>
      <mesh position={position}>
        <sphereGeometry args={[65, 24, 24]} />
        <meshBasicMaterial color="#ffe5b0" fog={false} />
      </mesh>
      <mesh position={position}>
        <sphereGeometry args={[120, 18, 18]} />
        <meshBasicMaterial
          color="#ffad42"
          transparent
          opacity={0.18}
          fog={false}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </>
  );
}
