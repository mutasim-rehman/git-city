import * as T from "three";
import { inked } from "@/ink/language";

type Shader = T.WebGLProgramParametersWithUniforms;

/** Older materials expect this uniform. The drawing itself lives in ink/language.ts. */
export function painterlyCompile(shader: Shader, _rim = 0.2) {
  shader.uniforms.daylight ??= { value: 1 };
}

/** Things that move about are drawn without world-fixed pen strokes. */
export function applyPainterly<M extends T.Material>(material: M, key: string, _rim = 0.2) {
  if (material.userData.inkKey) return material;
  material.userData.inkKey = key;
  inked(material, { moves: true });
  material.customProgramCacheKey = () => key;
  return material;
}
