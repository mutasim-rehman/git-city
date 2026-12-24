// Opens the garage page from the title screen and saves pictures of it.
// await __garage()                               opens the page and waits until it is drawn
// __garages("tag", [["northstar", "page"], ["northstar", 0], ["prism", 3]])   a garage by id, then the whole page or a view of the car
(() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const find = (re, sel = "button") => [...document.querySelectorAll(sel)].find((b) => re.test(b.textContent) && b.getClientRects().length);
  const IDS = ["northstar", "midtown", "lantern", "fountain", "prism", "docknine", "azure", "corniche"];
  window.__garage = async () => {
    for (let i = 0; i < 60 && !document.querySelector(".gr-list"); i++) { (find(/Garages|Change car/) ?? find(/Pick a garage/) ?? find(/Start driving/))?.click(); await sleep(250); }
    for (let i = 0; i < 120 && !(window.__scene && document.querySelector(".gr-list")); i++) await sleep(250);
    return document.querySelector(".gr-panel h2")?.textContent;
  };
  window.__garages = async (tag, shots) => {
    window.__log = [];
    for (const [id, view] of shots) {
      const want = view === "page";
      if (want || !document.querySelector(".gr-views") || window.__at !== id) {
        if (!document.querySelector(".gr-list")) { find(/All garages/)?.click(); await sleep(500); }
        const b = document.querySelectorAll(".gr-list button")[IDS.indexOf(id)];
        if (b && b.getAttribute("aria-pressed") !== "true") { b.click(); await sleep(1500); }
        window.__at = id;
        if (!want) { find(/Open the doors/)?.click(); await sleep(700); }
      }
      if (!want) document.querySelectorAll(".gr-views button")[view]?.click();
      await sleep(2300);
      window.__log.push(id + "-" + view + ":" + (await window.__shot(`${tag}-${id}-${view}.jpg`)));
    }
    window.__log.push("done");
  };
})();
