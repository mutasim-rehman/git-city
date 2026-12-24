// Builds a labelled contact sheet: node sheet.cjs out.jpg cols tileWidth file1 [file2 ...]
const path = require("node:path");
const sharp = require(path.resolve(__dirname, "../../../../web/node_modules/sharp"));

(async () => {
  const [out, colsArg, widthArg, ...files] = process.argv.slice(2);
  const cols = Number(colsArg),
    w = Number(widthArg),
    h = Math.round((w * 9) / 16),
    label = 26,
    gap = 6;
  const rows = Math.ceil(files.length / cols);
  const layers = [];
  for (let i = 0; i < files.length; i++) {
    const left = gap + (i % cols) * (w + gap);
    const top = gap + Math.floor(i / cols) * (h + label + gap);
    const name = path.basename(files[i]).replace(/\.(png|jpg)$/i, "");
    const svg = `<svg width="${w}" height="${label}"><rect width="100%" height="100%" fill="#141414"/><text x="8" y="18" font-family="Arial" font-size="15" fill="#fff">${name}</text></svg>`;
    layers.push({ input: Buffer.from(svg), left, top });
    layers.push({ input: await sharp(files[i]).resize(w, h, { fit: "cover" }).toBuffer(), left, top: top + label });
  }
  await sharp({
    create: { width: gap + cols * (w + gap), height: gap + rows * (h + label + gap), channels: 3, background: "#2a2a2a" },
  })
    .composite(layers)
    .jpeg({ quality: 82 })
    .toFile(out);
  console.log(out);
})();
