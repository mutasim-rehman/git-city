// Opens a developer's house from the title screen and saves pictures of it.
// await __house()                         opens the screen and waits until it is drawn
// __rooms("tag", [null, 0, 3], [name])    whole house, then rooms by number, for one person
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const find = (re, sel = "button") => [...document.querySelectorAll(sel)].find((b) => re.test(b.textContent));
  window.__house = async () => {
    for (let i = 0; i < 60 && !document.querySelector(".fl"); i++) { find(/Visit a (flat|house)/)?.click(); await sleep(200); }
    for (let i = 0; i < 120 && !(window.__scene && document.querySelector(".fl-name")); i++) await sleep(250);
    return document.querySelector(".fl-name")?.textContent;
  };
  window.__visit = async (name) => {
    const box = document.querySelector(".fl-find input");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(box, name);
    box.dispatchEvent(new Event("input", { bubbles: true }));
    await sleep(300);
    const hit = [...document.querySelectorAll(".fl-hits button")].find((b) => b.textContent.toLowerCase().startsWith("@" + name.toLowerCase())) ?? document.querySelector(".fl-hits button");
    hit?.click();
    await sleep(1500);
    return document.querySelector(".fl-name")?.textContent;
  };
  window.__rooms = async (tag, rooms, name) => {
    window.__log = [];
    if (name) window.__log.push(await window.__visit(name));
    for (const r of rooms) {
      if (r === null) { if (find(/Whole (flat|house)/)) find(/Whole (flat|house)/).click(); }
      else { const b = document.querySelectorAll(".fl-rooms button")[r]; if (!b) { window.__log.push("no room " + r); continue; } if (b.getAttribute("aria-pressed") !== "true") b.click(); }
      await sleep(2600);
      window.__log.push((r ?? "all") + ":" + (await window.__shot(`${tag}-${r ?? "all"}.jpg`)));
    }
    window.__log.push("done");
  };
})();
