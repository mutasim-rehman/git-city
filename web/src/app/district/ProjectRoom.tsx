"use client";
import type { Project } from "@/lib/district/district";
import { hash } from "@/lib/district/architecture";

type V = [number, number, number];
function Box({ at, size, color }: { at: V; size: V; color: string }) {
  return (
    <mesh position={at} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.34, 0]}>
        <cylinderGeometry args={[0.36, 0.23, 0.68, 12]} />
        <meshStandardMaterial color="#a65e44" />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh
          key={i}
          position={[
            Math.cos(i) * 0.22,
            0.96 + (i % 3) * 0.13,
            Math.sin(i) * 0.22,
          ]}
          rotation={[Math.sin(i) * 0.4, 0, Math.cos(i) * 0.5]}
          scale={[0.18, 0.52, 0.2]}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={i % 2 ? "#506e43" : "#77925a"} />
        </mesh>
      ))}
    </group>
  );
}
export default function ProjectRoom({ repo }: { repo: Project }) {
  const signals = [repo.name, ...(repo.topics ?? []), repo.description ?? ""]
    .join(" ")
    .toLowerCase();
  const lab = /robot|hardware|arduino|sensor|embedded/.test(signals),
    data = /model|data|learning|classif|analytics|prediction/.test(signals);
  const accent = lab
    ? "#b6783c"
    : data
      ? "#45776e"
      : ["#576e95", "#795478", "#89643d"][hash(repo.name) % 3];
  return (
    <group>
      <Box at={[0, -0.2, 0]} size={[9, 0.4, 6.2]} color="#70503b" />
      {Array.from({ length: 16 }, (_, i) => (
        <Box
          key={i}
          at={[-4.18 + i * 0.555, 0.037, 0]}
          size={[0.542, 0.07, 6.12]}
          color={i % 4 === 0 ? "#bd9871" : "#cba77e"}
        />
      ))}
      <Box at={[0, 1.94, -3]} size={[9, 3.88, 0.18]} color="#e6d8bf" />
      <Box at={[-4.42, 1.94, -0.1]} size={[0.18, 3.88, 6]} color={accent} />
      <Box at={[0, 3.92, -3]} size={[9, 0.16, 0.25]} color="#5a5147" />
      <Box
        at={[-4.42, 3.92, -0.05]}
        size={[0.26, 0.16, 6.12]}
        color="#5a5147"
      />
      <Box at={[-1.05, 1.24, -1.62]} size={[5.4, 0.2, 1.6]} color="#996947" />
      {[-3.4, 1.28].map((x) => (
        <Box
          key={x}
          at={[x, 0.63, -1.64]}
          size={[0.16, 1.2, 1.35]}
          color="#344141"
        />
      ))}
      {[-2.3, -0.46].map((x, k) => (
        <group key={x} position={[x, 0, -1.91]}>
          <Box at={[0, 1.55, 0]} size={[0.13, 0.52, 0.14]} color="#384346" />
          <Box at={[0, 2.05, 0]} size={[1.66, 1.02, 0.11]} color="#293638" />
          <Box
            at={[0, 2.05, 0.064]}
            size={[1.5, 0.86, 0.025]}
            color="#29434e"
          />
          {Array.from({ length: 8 }, (_, i) => {
            const width = 0.2 + (hash(repo.name + i) % 80) / 100;
            return (
              <Box
                key={i}
                at={[-0.67 + width * 0.5, 2.37 - i * 0.086, 0.09]}
                size={[width, 0.032, 0.018]}
                color={(i + k) % 3 ? "#93c6aa" : "#efb378"}
              />
            );
          })}
          <Box at={[0, 1.37, 0.6]} size={[1.14, 0.07, 0.35]} color="#525d58" />
        </group>
      ))}
      <Box at={[-0.8, 0.68, 0.15]} size={[1.05, 0.22, 0.92]} color={accent} />
      <Box at={[-0.8, 1.05, 0.59]} size={[1.05, 0.8, 0.14]} color={accent} />
      <Box at={[-0.8, 0.34, 0.15]} size={[0.18, 0.68, 0.18]} color="#4c5552" />
      <Box at={[2.9, 1.26, -2.3]} size={[2.03, 2.5, 0.55]} color="#815d46" />
      {[0.45, 1.22, 2].map((y, i) => (
        <group key={y}>
          {Array.from({ length: 7 }, (_, j) => (
            <Box
              key={j}
              at={[2.11 + j * 0.24, y, -1.95]}
              size={[0.17, 0.45 + (j % 3) * 0.09, 0.38]}
              color={["#6b8690", accent, "#e1be83", "#ad685c"][(j + i) % 4]}
            />
          ))}
        </group>
      ))}
      <Plant x={3.4} z={1.2} />
      <Plant x={-3.6} z={1.7} />
      <Box at={[1.9, 0.56, 0.8]} size={[1.8, 0.13, 1.08]} color="#af8057" />
      {[-0.6, 0.6].map((dx) => (
        <Box
          key={dx}
          at={[1.9 + dx, 0.27, 0.8]}
          size={[0.12, 0.53, 0.82]}
          color="#414944"
        />
      ))}
      {lab ? (
        <group>
          <Box
            at={[1.9, 0.83, 0.8]}
            size={[0.95, 0.43, 0.64]}
            color="#5c7981"
          />
          <Box
            at={[2.2, 1.16, 0.8]}
            size={[0.23, 0.54, 0.25]}
            color="#be883c"
          />
        </group>
      ) : (
        <Box at={[1.8, 0.66, 0.78]} size={[0.83, 0.08, 0.57]} color="#efe2c3" />
      )}
      <Box at={[0.2, 2.99, -2.87]} size={[2.8, 0.93, 0.08]} color={accent} />
      {Array.from({ length: 10 }, (_, i) => {
        const h = 0.19 + (hash(repo.name + i) % 48) / 100;
        return (
          <Box
            key={i}
            at={[-0.97 + i * 0.25, 2.63 + h / 2, -2.81]}
            size={[0.13, h, 0.04]}
            color={i % 3 ? "#e5d5a5" : "#cda26f"}
          />
        );
      })}
    </group>
  );
}
