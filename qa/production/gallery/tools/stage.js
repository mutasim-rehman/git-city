// Places the car and the camera by hand, for covers and portraits of the car on the road.
// await window.__stage("tag", [[name, hour, weather, [carX, carZ, yaw], [x, y, z, lookX, lookY, lookZ]]])
window.__stage = async (tag, shots, wait = 3600) => {
  const sleep = (t) => new Promise((r) => setTimeout(r, t));
  window.__log = [];
  for (const [name, hour, weather, [x, z, yaw], view] of shots) {
    window.northstarSet(x, z, hour, weather, "high", yaw);
    window.__view = view;
    await sleep(weather ? 28000 : wait);
    // Traffic may have bumped the car while we waited.
    window.dispatchEvent(new Event("northstar-service"));
    await sleep(250);
    window.__log.push(name + ":" + (await window.__shot(`${tag}-${name}.jpg`)));
  }
  window.__view = undefined;
  window.__log.push("done");
};
