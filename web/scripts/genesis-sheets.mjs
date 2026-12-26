import sharp from "sharp";
import fs from "node:fs";
const root = "../qa/genesis-proofs/";
await import("./map/hook.mjs");
const { INSIDES } = await import("@/lib/city/genesis/inside");
for (const [n, key] of Object.keys(INSIDES).entries()) {
  const names = [...INSIDES[key].rooms.map((r) => r.key), "night"];
  const cells = await Promise.all(
    names.map(async (name, i) => ({
      input: await sharp(root + key + "-" + name + ".jpg")
        .resize(210, 132)
        .png()
        .toBuffer(),
      left: (i % 4) * 212,
      top: Math.floor(i / 4) * 134,
    })),
  );
  await sharp({ create: { width: 848, height: Math.ceil(names.length / 4) * 134, channels: 3, background: "#29242a" } })
    .composite(cells)
    .jpeg({ quality: 89 })
    .toFile(root + key + "-sheet.jpg");
  console.log(key, names.length);
}
