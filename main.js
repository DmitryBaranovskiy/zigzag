import tools from "./util.js";

const φ = 10;
const s = Snap();

function processImage(img) {
  const iw = img.width;
  const ih = img.height;
  const w = Math.min(800, iw);
  const h = Math.round((ih * w) / iw);
  const cnv = document.createElement("canvas");
  cnv.setAttribute("width", w);
  cnv.setAttribute("height", h);
  const δ = Math.E / 2;
  s.attr({ width: w, height: h + 3 * φ * δ });
  s.clear();
  const ctx = cnv.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);
  const idata = ctx.getImageData(0, 0, w, h);
  const data = idata.data;
  const e = Math.E;
  const ε = 1.03;
  const b = 12;
  const info = {};
  const lines = [];

  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      const i = (y * w + x) * 4;
      const [R, G, B, O] = data.slice(i, i + 4);
      const v = ((R * 0.2126 + G * 0.7152 + B * 0.0722) * O) / 65025;
      const α = Math.ceil((x + y) / (2 * φ * δ) - 0.5);
      const β = Math.ceil((x - y) / (2 * φ * δ) - 0.5);
      info[α] = info[α] || {};
      info[α][β] = info[α][β] || [];
      info[α][β].push(1 - v);
    }
  }
  let x = 0;
  let y = 0;
  let j = 0;
  while (info[x][y]) {
    let x1 = x;
    let y1 = y;
    const d = [];
    while (info[x1]?.[y1]) {
      d.push(tools.mean(info[x1][y1]));
      x1++;
      y1++;
    }
    const f = (x) =>
      ε *
      Math.sin(b * x) *
      d.reduce((p, c, i) => p + c * Math.exp(-(x - i * e) * (x - i * e)), 0);
    const line = [];
    // console.log(d.map((a) => Math.round(a * 100) / 100));
    let command = "M";
    for (let i = j % 2 ? 0 : φ * δ; i < w; i += 0.25) {
      line.push([command, i, φ * f(i / φ)]);
      command = "L";
    }
    lines.push(line);
    if (j % 2) {
      y--;
    } else {
      x++;
    }
    j++;
  }
  const g = s.g().attr({
    fill: "none",
    stroke: "#000",
    strokeWidth: 1,
    strokeLinejoin: "round",
    transform: "translate(0, 20)",
  });

  lines.forEach((line, j) => {
    g.path(line).attr({
      transform: `translate(${j % 2 ? φ * δ : 0},${j * φ * δ})`,
    });
  });
}
tools.setupFileDrop({ image: processImage });

processImage(document.getElementById("img"));
