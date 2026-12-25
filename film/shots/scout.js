// Location scouting. Fixed cameras, quick to draw. Not part of the film.
export default (k) => {
  const S = (id, eye, at, mm, hour, more = {}) => ({ id: "s-" + id, length: 4, hour, camera: () => ({ eye, at, mm, iris: more.iris ?? 0, focus: more.focus }), ...more });
  const room = (id, slot = 0) => ({ id: "g-" + id, length: 3, set: "garage", hour: 21, garage: { id, slot, turn: () => 2.32 }, camera: () => ({ eye: [-4, 3.2, 24], at: [1, 3.4, 4], mm: 24 }) });
  const street = (id, across, out, high = 2) => { const g = k.garages.find((q) => q.id === id), e = k.garagePoint(g, across, out), a = k.garagePoint(g, 0.2, 0), y = g.y ?? 0; return S("out-" + id, [e.x, y + high, e.z], [a.x, y + 2.6, a.z], 28, 21, { weather: { rain: 1, cloud: 1 }, wet: 1 }); };
  return [
    ...["northstar", "midtown", "lantern", "fountain", "prism", "docknine", "azure", "corniche"].map((id) => room(id, Math.max(0, k.garages.find((g) => g.id === id).cars.indexOf("cm1")))),
    street("northstar", 5, 17), street("prism", 5, 17), street("lantern", 5, 17), street("midtown", 5, 17),
  ];
};
