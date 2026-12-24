// Tries a new cloud shader on the running game. window.__heaps(glsl) swaps the whole heaps() function.
(() => {
  const dome = () => { let m; window.__scene.traverse((o) => { if (o.material?.uniforms?.zenith && o.material.uniforms.far) m = o; }); return m; };
  window.__heaps = (code) => {
    const m = dome().material;
    window.__skyWas ??= m.fragmentShader;
    const s = window.__skyWas, a = s.indexOf("vec4 heaps("), b = s.indexOf("void main(){");
    m.fragmentShader = s.slice(0, a) + code + "\n" + s.slice(b);
    m.needsUpdate = true;
  };
})();
