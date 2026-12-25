import * as T from "three";

/**
 * Where a photo is printed. The photo page writes its wishes here, and the inking
 * pass (Finish.tsx) reads them once a frame, so that a saved picture goes through
 * the very same steps as the picture on the screen.
 */
export type Print = { width: number; height: number; pixels: Uint8ClampedArray<ArrayBuffer> };
export type Job = {
  /** Shape of the picture, width over height. */
  aspect: number;
  /** Sizes to try, widest first. The graphics card may refuse the large ones. */
  widths: number[];
  done: (print: Print | null) => void;
};
export const MOODS = ["Full colour", "Ink on paper", "Two inks"] as const;
export const darkroom = {
  /** Which of the moods above. */
  mood: 0,
  /** Height of the framed picture as a part of the screen, so that the printed dots keep their size in the file. */
  share: 1,
  job: null as Job | null,
};

/** The last step of the finish: colour as it is, or printed with one or two inks on cream paper. */
export const MOOD_GLSL = /* glsl */ `
uniform float mood,cell;
// A dot screen at an angle. The value is the share of ink at which this spot is covered.
float dots(vec2 at,float turn){
  float c=cos(turn),s=sin(turn);vec2 q=mat2(c,s,-s,c)*at*6.2831853/cell;
  return .5+.25*(cos(q.x)+cos(q.y));
}
// The pen: whatever is darker than the paper on both sides of it stays a solid line, so the dots never eat the drawing.
float pen(sampler2D picture,vec2 v,vec2 pixel,float light){
  vec2 r=pixel*cell*.55;const vec3 l=vec3(.299,.587,.114);float valley=0.;
  for(int i=0;i<4;i++){
    float a=float(i)*.7853982;vec2 o=vec2(cos(a),sin(a))*r;
    valley=max(valley,min(dot(texture2D(picture,v+o).rgb,l),dot(texture2D(picture,v-o).rgb,l))-light);
  }
  return smoothstep(.05,.13,valley);
}
vec3 printed(vec3 c,sampler2D picture,vec2 v,vec2 pixel){
  if(mood<.5)return c;
  vec2 at=v/pixel;
  float light=dot(c,vec3(.299,.587,.114)),soft=max(.06,1.1/cell),line=pen(picture,v,pixel,light);
  vec3 paper=vec3(.955,.902,.790);
  if(mood<1.5){
    float k=(1.-smoothstep(.15,.56,light))*.92;
    float cover=max(line,max(smoothstep(-soft,soft,k-dots(at,.785))*step(.02,k),1.-smoothstep(.15,.23,light)));
    return mix(paper,vec3(.085,.090,.115),cover);
  }
  float warm=smoothstep(.04,.42,c.r-c.b)*.95,k=(1.-smoothstep(.12,.58,light))*.92;
  vec3 col=paper*mix(vec3(1.),vec3(.93,.40,.25),smoothstep(-soft,soft,warm-dots(at,.262))*step(.02,warm));
  float cover=max(line,max(smoothstep(-soft,soft,k-dots(at,1.309))*step(.02,k),1.-smoothstep(.13,.22,light)));
  return mix(col,vec3(.075,.165,.285),cover);
}
`;

/** Draw one picture off the screen at a high resolution and hand over its pixels. */
export function develop(gl: T.WebGLRenderer, job: Job, camera: T.PerspectiveCamera, draw: (w: number, h: number, out: T.WebGLRenderTarget) => void) {
  const c = gl.getContext(), { aspect } = camera, view = camera.view?.enabled ?? false;
  const most = gl.capabilities.maxTextureSize;
  // The photo fills its own picture: no shift, and the shape of the frame.
  if (camera.view) camera.view.enabled = false;
  camera.aspect = job.aspect;
  camera.updateProjectionMatrix();
  let sheet: T.WebGLRenderTarget | null = null;
  for (const wide of job.widths) {
    const w = Math.round(wide), h = Math.round(wide / job.aspect);
    if (Math.max(w, h) > most) continue;
    for (let i = 0; i < 8 && c.getError(); i++);
    sheet = new T.WebGLRenderTarget(w, h, { depthBuffer: false });
    draw(w, h, sheet);
    if (!c.getError() && !c.isContextLost()) break;
    sheet.dispose();
    sheet = null;
  }
  gl.setRenderTarget(null);
  if (camera.view) camera.view.enabled = view;
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  if (!sheet) return job.done(null);
  const { width, height } = sheet, raw = new Uint8Array(width * height * 4), paper = sheet;
  gl.readRenderTargetPixelsAsync(paper, 0, 0, width, height, raw).then(() => {
    // The graphics card counts rows from the bottom.
    const pixels = new Uint8ClampedArray(raw.length), row = width * 4;
    for (let y = 0; y < height; y++) pixels.set(raw.subarray((height - 1 - y) * row, (height - y) * row), y * row);
    job.done({ width, height, pixels });
  }, () => job.done(null)).finally(() => paper.dispose());
}
