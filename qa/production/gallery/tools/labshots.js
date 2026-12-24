// In the lab: takes a list of pictures one after another. window.__done fills up as they are saved.
// Between two lists the page rests, one frame every second and a half, so several test pages can share the graphics chip.
if (!window.__naps) { window.__naps = true; const frame = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__rest ? setTimeout(() => frame(f), 1500) : frame(f)); }
window.__shots = (tag, views, wait = 0) => {
  window.__done = [];
  window.__rest = false;
  (async () => {
    await new Promise((r) => setTimeout(r, wait));
    for (const [name, view, air] of views) { if (air) { window.__air(air); await new Promise((r) => setTimeout(r, 900)); } window.__done.push((await window.__grab(tag + "-" + name, view)).slice(0, 2)); }
    window.__done.push("end");
    window.__rest = true;
  })();
  return views.length;
};
