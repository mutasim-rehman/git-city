import * as T from "three";

type Shader = T.WebGLProgramParametersWithUniforms;

const installed = new WeakSet<T.Material>();

/** Shared brush, rim, and inked-edge treatment for MeshStandard/Physical materials. */
export function painterlyCompile(
  shader: Shader,
  rim = 0.2,
  bands = 0.18,
) {
  if (!shader.uniforms.daylight) shader.uniforms.daylight = { value: 1 };
  shader.uniforms.painterlyRim = { value: rim };
  shader.uniforms.painterlyBands = { value: bands };
  const hasGrain = !!shader.uniforms.grain;

  if (!shader.vertexShader.includes("varying vec3 paintedWorld")) {
    shader.vertexShader =
      "varying vec3 paintedWorld; varying vec3 paintedNormal;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
 paintedWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
 #ifdef USE_INSTANCING
 paintedWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
 #endif
 paintedNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );
  }

  const header: string[] = [];
  if (hasGrain && !shader.fragmentShader.includes("uniform sampler2D grain"))
    header.push("uniform sampler2D grain;");
  if (!shader.fragmentShader.includes("uniform float daylight"))
    header.push("uniform float daylight;");
  header.push(
    "uniform float painterlyRim;",
    "uniform float painterlyBands;",
    "varying vec3 paintedWorld;",
    "varying vec3 paintedNormal;",
  );
  if (!shader.fragmentShader.includes("uniform float painterlyRim")) {
    shader.fragmentShader = header.join("\n") + "\n" + shader.fragmentShader;
  }

  if (hasGrain && !shader.fragmentShader.includes("paintedBrush")) {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 {
   vec2 paintedBrush = paintedWorld.xz * 0.085 + paintedWorld.y * vec2(0.03, -0.04);
   vec4 stroke = texture2D(grain, paintedBrush) - 0.5;
   vec4 wash = texture2D(grain, paintedBrush * 0.27 + 0.18) - 0.5;
   diffuseColor.rgb *= 1.0 + stroke.a * 0.16 + wash.b * 0.11 + stroke.b * 0.07;
   diffuseColor.rgb += vec3(0.035, 0.022, 0.008) * wash.a;
   float lift = smoothstep(0.0, 18.0, paintedWorld.y);
   diffuseColor.rgb *= 0.86 + 0.18 * lift;
 }`,
    );
  }

  if (!shader.fragmentShader.includes("paintedRim")) {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>
 {
   vec3 viewDir = normalize(cameraPosition - paintedWorld);
   float ndv = clamp(dot(normalize(paintedNormal), viewDir), 0.0, 1.0);
   float paintedRim = pow(1.0 - ndv, 2.35);
   vec3 rimCool = mix(vec3(0.20, 0.42, 0.47), vec3(0.45, 0.73, 0.85), daylight);
   vec3 rimWarm = mix(vec3(0.91, 0.68, 0.40), vec3(0.95, 0.81, 0.51), daylight);
   gl_FragColor.rgb += mix(rimCool, rimWarm, paintedRim) * paintedRim * painterlyRim;
   float luma = dot(gl_FragColor.rgb, vec3(0.30, 0.50, 0.20));
   float band = floor(luma * 6.0 + 0.5) / 6.0;
   gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * (band / max(luma, 0.04)), painterlyBands * 0.22);
 }`,
    );
  }
}

export function applyPainterly(
  material: T.MeshStandardMaterial | T.MeshPhysicalMaterial,
  key: string,
  rim = 0.2,
) {
  if (installed.has(material)) return material;
  installed.add(material);
  const previous = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previous?.call(material, shader, renderer);
    painterlyCompile(shader, rim);
  };
  material.customProgramCacheKey = () => key;
  material.needsUpdate = true;
  return material;
}
