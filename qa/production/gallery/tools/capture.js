// Paste into the title screen of a test build. It starts the game and saves the fixed shot list
// through receiver.mjs. Progress is in window.__log. Repeat with window.__run(tag, names, looks).
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const frames = (n) => new Promise((r) => { let i = 0; const t = () => (++i >= n ? r() : requestAnimationFrame(t)); requestAnimationFrame(t); });
  const buttons = () => [...document.querySelectorAll("button")];
  const click = async (label) => {
    for (let i = 0; i < 80; i++) {
      const b = buttons().find((x) => label.test(x.innerText.trim()) && !x.disabled);
      if (b) return b.click();
      await sleep(400);
    }
    throw Error("no button " + label);
  };
  // Copies the picture the moment the last pass has drawn it. A later copy can be blank when frames are slow.
  window.__shot = async (name) => {
    const r = window.__scene && (await window.__renderer());
    const blob = await new Promise((resolve) => {
      if (!r) return requestAnimationFrame(() => [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0].toBlob(resolve, "image/jpeg", 0.92));
      const own = r.render;
      r.render = function (scene, camera) {
        const v = own.call(this, scene, camera);
        if (!scene.isScene && !r.getRenderTarget()) { r.render = own; r.domElement.toBlob(resolve, "image/jpeg", 0.92); }
        return v;
      };
    });
    for (let i = 0; i < 3; i++) {
      try { await fetch("http://localhost:3999/save?name=" + name, { method: "POST", body: blob }); break; } catch { await sleep(600); }
    }
    return blob.size;
  };
  // x, z, hour, weather (0 clear, 3 rain), car heading
  window.__S = {
    avenue: [0, -200, 16.75, 0, 0], golden: [0, -200, 17.6, 0, 0], night: [0, -200, 21, 0, 0], rain: [0, -200, 21, 3, 0],
    noon: [0, -200, 12, 0, 0], bazaar: [55, -1155, 16.75, 0, -1.5708], cafe: [315, -1155, 10, 0, -1.5708],
    mountain: [0, -1580, 16, 0, 0], pass: [-535, -2210, 16.75, 0, 0], marina: [1548, -840, 9, 0, 0],
    quay: [432, -1110, 17.6, 0, 0], west: [-700, -200, 16, 0, 0],
    food: [374, 1264, 20.4, 0, 0.3], station: [694, -1626, 16.4, 0, 0.4], markaz: [-1432, 40, 16.4, 0, 1.6], civic: [-352, 1276, 16.4, 0, 0.1],
    lodge: [-1528, -1826, 16.4, 0, 2.5], forest: [-1500, -1700, 16.4, 0, 1.2], quarter: [950, -207, 16.4, 0, -1.6], village: [1825, 557, 16.4, 0, -0.97],
    hill: [1300, 0, 16.4, 0, -1.6], fields: [860, 868, 16.4, 0, 1.6], harbour: [1820, -790, 10, 0, 0], square: [-60, -880, 16.4, 0, 1.4],
  };
  window.__run = async (tag, names, looks = [1]) => {
    window.__log = [];
    for (const n of names) {
      const [x, z, h, w, y] = window.__S[n];
      window.northstarSet(x, z, h, w, "high", y);
      await sleep(w ? 28000 : 4000);
      for (const l of looks) {
        window.__look = l;
        await frames(4);
        window.__log.push(n + ":" + (await window.__shot(`${tag}-${n}${l ? "" : "-plain"}.jpg`)));
      }
      window.__look = undefined;
    }
    window.__log.push("done");
  };
  // Free camera: hour, weather, then [x, y, z, look x, look y, look z]. The car waits near the camera.
  window.__V = {};
  window.__free = async (tag, shots) => {
    window.__log = [];
    window.__sharp = true;
    for (const [asked, hour, weather, view] of shots) {
      // The warm-up picture is called "avenue", so a view with that name gets another one.
      const name = /^avenue/.test(asked) ? "the-" + asked : asked;
      // The car waits 34 units behind the camera, out of the picture.
      const dx = view[3] - view[0], dz = view[5] - view[2], l = Math.hypot(dx, dz) || 1;
      window.northstarSet(view[0] - (dx / l) * 34, view[2] - (dz / l) * 34, hour, weather, "high", Math.atan2(-dx, -dz));
      window.__view = view;
      await sleep(weather ? 28000 : 3200);
      await frames(3);
      window.__log.push(name + ":" + (await window.__shot(`${tag}-${name}.jpg`)));
    }
    window.__view = undefined;
    window.__log.push("done");
  };
  window.__enter = async () => {
    window.__log = ["entering"];
    await click(/^Start driving|^Continue/);
    // A saved game goes straight in.
    for (let i = 0; i < 6 && !document.querySelector("form"); i++) await sleep(300);
    const i = document.querySelector("form input");
    if (i) {
      if (!i.value) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, "Tester");
        i.dispatchEvent(new Event("input", { bubbles: true }));
      }
      // ?city=lahore in the address picks another city.
      const town = new URLSearchParams(location.search).get("city");
      if (town) await click(new RegExp("^" + town + "$", "i"));
      await click(/^Free roam/i);
      await sleep(300);
      document.querySelector("form").requestSubmit();
      await click(/^Open the doors/);
      await sleep(1500);
      await click(/^Drive$/);
    }
    while (!window.northstarSet) await sleep(300);
    await sleep(5000);
    window.__log = ["ready"];
  };
})();
// One step from the title screen to a set of pictures: __go("tag", ["avenue"], [["name", hour, weather, view]]).
Object.assign(window.__S, {
  bazaarnight: [55, -1155, 21, 0, -1.5708], marinanight: [1548, -840, 21, 0, 0], passnight: [-535, -2210, 21, 0, 0], theatre: [0, -760, 21, 0, 0],
  bazaarrain: [55, -1155, 17, 3, -1.5708], bazaardawn: [55, -1155, 6.4, 0, -1.5708], south: [0, -900, 16.4, 0, 3.1416],
});
window.__go = async (tag, names = [], shots = []) => {
  if (!window.northstarSet) await window.__enter();
  window.northstarSet(0, -200, 16.75, 0, "high", 0);
  await new Promise((r) => setTimeout(r, 4000));
  if (names.length) await window.__run(tag, names);
  if (shots.length) await window.__free(tag, shots);
};
// The preview browser rests and hands out one to ten frames a second when nobody looks at it. __steady() hands out 60 instead,
// so a drive is fair and a street has its people in time. It lasts until the page is loaded again.
window.__steady = () => {
  if (window.__steadyOn) return;
  window.__steadyOn = true;
  let waiting = [], id = 0;
  window.requestAnimationFrame = (f) => { waiting.push([++id, f]); return id; };
  window.cancelAnimationFrame = (i) => { waiting = waiting.filter(([n]) => n !== i); };
  const turn = () => {
    const t = performance.now(), now = waiting;
    waiting = [];
    for (const [, f] of now) try { f(t); } catch (e) { console.error(e); }
    setTimeout(turn, Math.max(0, 16 - (performance.now() - t)));
  };
  turn();
};
