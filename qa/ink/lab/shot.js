// Loaded by the page: saves the canvas, and moves the camera or the weather first if asked.
window.__grab = async (name, view, air) => {
  if (air) window.__air(air);
  if (view) window.__view = view;
  // Wait for whole frames, however slow they are.
  for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => setTimeout(r, air ? 600 : 150));
  const c = document.querySelector("canvas");
  const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
  await fetch("/save?name=" + name + ".jpg", { method: "POST", body: b });
  return [name, b.size, c.width, c.height, window.__count];
};
