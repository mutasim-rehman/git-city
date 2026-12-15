"use client";

/** Base ground plane under the city — edit color via props from theme. */
export function GroundPlane({color,extent=20000}:{color:string;extent?:number}) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -3, 0]} receiveShadow renderOrder={-10}>
      <planeGeometry args={[extent, extent]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.08}
        roughness={0.96}
      />
    </mesh>
  );
}
