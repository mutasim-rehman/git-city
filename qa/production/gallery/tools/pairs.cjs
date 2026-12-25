// Before and after on one sheet: node pairs.cjs out.jpg width before.jpg after.jpg [before.jpg after.jpg ...]
// Left is before, right is after. Each picture is cut to 16:9.
const sharp = require("../../../../web/node_modules/sharp");
const [out, width, ...files] = process.argv.slice(2);
(async () => {
  const w = +width, h = Math.round((w * 9) / 16), gap = 8, rows = files.length / 2;
  const word = (t) => ({ input: Buffer.from(`<svg width="${w}" height="${h}"><rect x="16" y="16" width="${t.length * 13 + 40}" height="36" fill="#f5ecd6" stroke="#15161d" stroke-width="3"/><text x="30" y="41" font-family="Georgia, serif" font-weight="700" font-size="21" fill="#15161d">${t}</text></svg>`) });
  const parts = [];
  for (let i = 0; i < files.length; i++) {
    const picture = await sharp(files[i]).resize(w, h, { fit: "cover" }).toBuffer();
    parts.push({ input: await sharp(picture).composite([word(i % 2 ? "Now" : "Before")]).toBuffer(), left: (i % 2) * (w + gap), top: Math.floor(i / 2) * (h + gap) });
  }
  await sharp({ create: { width: w * 2 + gap, height: rows * (h + gap) - gap, channels: 3, background: "#15161d" } }).composite(parts).jpeg({ quality: 86 }).toFile(out);
})();
