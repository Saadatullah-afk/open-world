import * as THREE from 'three';

function createCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')];
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a seamless tangent-space normal map from a grayscale height canvas.
 */
function heightToNormalCanvas(heightCanvas, strength = 2.4) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d');
  const src = hCtx.getImageData(0, 0, w, h).data;
  const [nCanvas, nCtx] = createCanvas(w);
  const out = nCtx.createImageData(w, h);
  const dst = out.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  nCtx.putImageData(out, 0, 0);
  return nCanvas;
}

export function createTextureLibrary() {
  const lib = {};

  // 1. High-Res Painterly Zelda Grass (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(101);
    ctx.fillStyle = '#4c8841';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#707070';
    hctx.fillRect(0, 0, S, S);

    const shades = ['#3b7434', '#589747', '#6aae53', '#447f3b', '#7ec15e', '#8bd068'];
    for (let i = 0; i < 3600; i++) {
      const x = r() * S;
      const y = r() * S;
      const w = 3 + r() * 9;
      const h = 10 + r() * 20;
      const ang = (r() - 0.5) * 0.7;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = shades[Math.floor(r() * shades.length)];
      ctx.globalAlpha = 0.35 + r() * 0.45;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();

      hctx.save();
      hctx.translate(x, y);
      hctx.rotate(ang);
      const hv = 115 + Math.floor(r() * 85);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.globalAlpha = 0.5;
      hctx.fillRect(-w / 2, -h / 2, w, h);
      hctx.restore();
    }
    const flowers = ['#f9ea88', '#ffffff', '#f5a9c8', '#9ee6ff'];
    for (let i = 0; i < 95; i++) {
      ctx.fillStyle = flowers[Math.floor(r() * flowers.length)];
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(r() * S, r() * S, 1.8 + r() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    lib.grass = makeTexture(c, 52, 52);
    lib.grassNormal = makeTexture(heightToNormalCanvas(hc, 1.8), 52, 52, false);
  }

  // 2. Dirt Path (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(202);
    ctx.fillStyle = '#8b6d4c';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, S, S);
    const shades = ['#775b3e', '#9c7e5a', '#ab8b65', '#684e35'];
    for (let i = 0; i < 1800; i++) {
      const x = r() * S;
      const y = r() * S;
      const rx = 4 + r() * 14;
      const ry = 3 + r() * 10;
      const rot = r() * Math.PI;
      ctx.fillStyle = shades[Math.floor(r() * shades.length)];
      ctx.globalAlpha = 0.35 + r() * 0.4;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();

      const hv = 95 + Math.floor(r() * 80);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.globalAlpha = 0.45;
      hctx.beginPath();
      hctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      hctx.fill();
    }
    ctx.globalAlpha = 1;
    lib.dirt = makeTexture(c, 22, 22);
    lib.dirtNormal = makeTexture(heightToNormalCanvas(hc, 2.0), 22, 22, false);
  }

  // 3. Cobblestone (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(303);
    ctx.fillStyle = '#474a50';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#252525';
    hctx.fillRect(0, 0, S, S);

    const rows = 10;
    const cols = 10;
    const cw = S / cols;
    const ch = S / rows;
    for (let row = 0; row < rows; row++) {
      const offset = (row % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const v = 122 + Math.floor(r() * 48);
        const warm = Math.floor(r() * 18);
        const x = col * cw + offset + 3;
        const y = row * ch + 3;
        ctx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.65)}, ${v - 6})`;
        ctx.beginPath();
        ctx.roundRect(x, y, cw - 6, ch - 6, 8);
        ctx.fill();

        const hv = 175 + Math.floor(r() * 55);
        hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hctx.beginPath();
        hctx.roundRect(x, y, cw - 6, ch - 6, 8);
        hctx.fill();
      }
    }
    lib.cobble = makeTexture(c, 16, 16);
    lib.cobbleNormal = makeTexture(heightToNormalCanvas(hc, 3.0), 16, 16, false);
  }

  // 4. Tree Bark (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(404);
    ctx.fillStyle = '#533b2a';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#707070';
    hctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) {
      const x = r() * S;
      const w = 2 + r() * 8;
      const dark = r() > 0.5;
      ctx.fillStyle = dark ? '#382518' : '#6f503a';
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x, 0, w, S);
      hctx.fillStyle = dark ? '#353535' : '#c8c8c8';
      hctx.globalAlpha = 0.65;
      hctx.fillRect(x, 0, w, S);
    }
    ctx.globalAlpha = 1;
    lib.bark = makeTexture(c, 1, 2);
    lib.barkNormal = makeTexture(heightToNormalCanvas(hc, 2.8), 1, 2, false);
  }

  // 5. Foliage Canopy (512x512)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const r = seededRand(505);
    ctx.fillStyle = '#2d6833';
    ctx.fillRect(0, 0, S, S);
    const shades = ['#215127', '#3b803f', '#529c4b', '#72b859', '#88cb68'];
    for (let i = 0; i < 1100; i++) {
      ctx.fillStyle = shades[Math.floor(r() * shades.length)];
      ctx.globalAlpha = 0.62;
      ctx.beginPath();
      ctx.arc(r() * S, r() * S, 8 + r() * 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    lib.foliage = makeTexture(c, 2, 2);
  }

  // 6. Medieval Plaster & Half-Timber (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(606);
    ctx.fillStyle = '#f0e4c8';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#909090';
    hctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = r() > 0.5 ? '#e4d4b2' : '#f9f0dc';
      ctx.globalAlpha = 0.4;
      ctx.fillRect(r() * S, r() * S, 10 + r() * 24, 10 + r() * 24);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#4c3424';
    hctx.fillStyle = '#d8d8d8';
    const beams = [
      [0, 0, S, 28],
      [0, S - 28, S, 28],
      [0, 0, 28, S],
      [S - 28, 0, 28, S],
      [S / 2 - 14, 0, 28, S],
    ];
    for (const [bx, by, bw, bh] of beams) {
      ctx.fillRect(bx, by, bw, bh);
      hctx.fillRect(bx, by, bw, bh);
    }
    lib.plaster = makeTexture(c, 1, 1);
    lib.plasterNormal = makeTexture(heightToNormalCanvas(hc, 2.2), 1, 1, false);
  }

  // 7. Wood Planks (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(707);
    ctx.fillStyle = '#7d5636';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#a0a0a0';
    hctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 48) {
      const shade = Math.floor(r() * 26);
      ctx.fillStyle = `rgb(${112 + shade}, ${76 + Math.floor(shade * 0.7)}, ${46 + Math.floor(shade * 0.5)})`;
      ctx.fillRect(0, y + 2, S, 45);
      ctx.fillStyle = '#432b19';
      ctx.fillRect(0, y, S, 3);
      hctx.fillStyle = '#303030';
      hctx.fillRect(0, y, S, 3);
    }
    lib.wood = makeTexture(c, 2, 2);
    lib.woodNormal = makeTexture(heightToNormalCanvas(hc, 2.5), 2, 2, false);
  }

  // 8. Roof Tiles (Terracotta, Slate, Moss) + normal
  const makeRoof = (base, dark, light, seed) => {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#606060';
    hctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 36) {
      const off = ((y / 36) % 2) * 24;
      for (let x = -24; x < S; x += 48) {
        ctx.fillStyle = r() > 0.4 ? base : r() > 0.5 ? light : dark;
        ctx.fillRect(x + off + 2, y + 2, 44, 32);
        ctx.fillStyle = dark;
        ctx.fillRect(x + off, y + 33, 48, 3);

        const hv = 155 + Math.floor(r() * 55);
        hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hctx.fillRect(x + off + 2, y + 2, 44, 31);
        hctx.fillStyle = '#303030';
        hctx.fillRect(x + off, y + 33, 48, 3);
      }
    }
    return {
      map: makeTexture(c, 3, 3),
      normalMap: makeTexture(heightToNormalCanvas(hc, 2.8), 3, 3, false),
    };
  };
  const terra = makeRoof('#a84d38', '#7d3424', '#c26048', 801);
  const slate = makeRoof('#4a5464', '#333b47', '#5f6c80', 802);
  const moss = makeRoof('#3d6e4c', '#294d34', '#508a60', 803);
  lib.roofTerracotta = terra.map;
  lib.roofTerracottaNormal = terra.normalMap;
  lib.roofSlate = slate.map;
  lib.roofSlateNormal = slate.normalMap;
  lib.roofMoss = moss.map;
  lib.roofMossNormal = moss.normalMap;

  // 9. Castle Limestone (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(909);
    ctx.fillStyle = '#999488';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#404040';
    hctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 48) {
      const off = ((y / 48) % 2) * 48;
      for (let x = -48; x < S; x += 96) {
        const v = 178 + Math.floor(r() * 32);
        ctx.fillStyle = `rgb(${v}, ${v - 3}, ${v - 10})`;
        ctx.fillRect(x + off + 3, y + 3, 90, 42);
        const hv = 175 + Math.floor(r() * 50);
        hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
        hctx.fillRect(x + off + 3, y + 3, 90, 42);
      }
    }
    lib.castleStone = makeTexture(c, 4, 4);
    lib.castleStoneNormal = makeTexture(heightToNormalCanvas(hc, 3.0), 4, 4, false);
  }

  // 10. Marble Floor (512x512)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const r = seededRand(1010);
    ctx.fillStyle = '#ece7db';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(175, 160, 134, 0.45)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      ctx.moveTo(r() * S, r() * S);
      ctx.bezierCurveTo(r() * S, r() * S, r() * S, r() * S, r() * S, r() * S);
      ctx.stroke();
    }
    lib.marble = makeTexture(c, 6, 6);
  }

  // 11. Royal Carpet (512x512)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    ctx.fillStyle = '#7c1e26';
    ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = '#dfb556';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, S - 36, S - 36);
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, S - 84, S - 84);
    lib.carpet = makeTexture(c, 1, 6);
  }

  // 12. Snow & Alpine Rock (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(1111);
    ctx.fillStyle = '#eef5fb';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 900; i++) {
      const x = r() * S;
      const y = r() * S;
      const rad = 8 + r() * 24;
      ctx.fillStyle = r() > 0.5 ? '#dfebf6' : '#ffffff';
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
      const hv = 110 + Math.floor(r() * 90);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.globalAlpha = 0.4;
      hctx.beginPath();
      hctx.arc(x, y, rad, 0, Math.PI * 2);
      hctx.fill();
    }
    ctx.globalAlpha = 1;
    lib.snow = makeTexture(c, 16, 16);
    lib.snowNormal = makeTexture(heightToNormalCanvas(hc, 1.5), 16, 16, false);
  }

  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(1212);
    ctx.fillStyle = '#5f6772';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) {
      const x = r() * S;
      const y = r() * S;
      const w = 14 + r() * 34;
      const h = 10 + r() * 28;
      ctx.fillStyle = r() > 0.5 ? '#4c535d' : '#79828f';
      ctx.globalAlpha = 0.5;
      ctx.fillRect(x, y, w, h);
      const hv = 75 + Math.floor(r() * 120);
      hctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      hctx.globalAlpha = 0.5;
      hctx.fillRect(x, y, w, h);
    }
    ctx.globalAlpha = 1;
    lib.rock = makeTexture(c, 10, 10);
    lib.rockNormal = makeTexture(heightToNormalCanvas(hc, 3.0), 10, 10, false);
  }

  // 13. Dragon Scales (512x512 + normal)
  {
    const S = 512;
    const [c, ctx] = createCanvas(S);
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(1313);
    ctx.fillStyle = '#e5edf4';
    ctx.fillRect(0, 0, S, S);
    hctx.fillStyle = '#505050';
    hctx.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 32) {
      const off = ((y / 32) % 2) * 24;
      for (let x = -24; x < S; x += 48) {
        ctx.fillStyle = r() > 0.5 ? '#f7fbff' : '#d5e3ef';
        ctx.beginPath();
        ctx.arc(x + off + 24, y + 16, 22, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = '#adc3d8';
        ctx.lineWidth = 2;
        ctx.stroke();

        hctx.fillStyle = '#dcdcdc';
        hctx.beginPath();
        hctx.arc(x + off + 24, y + 16, 20, 0, Math.PI);
        hctx.fill();
      }
    }
    lib.dragonScale = makeTexture(c, 4, 4);
    lib.dragonScaleNormal = makeTexture(heightToNormalCanvas(hc, 2.8), 4, 4, false);
  }

  // 14. Water Normal Ripple Map (512x512)
  {
    const S = 512;
    const [hc, hctx] = createCanvas(S);
    const r = seededRand(1414);
    hctx.fillStyle = '#808080';
    hctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 240; i++) {
      const x = r() * S;
      const y = r() * S;
      const rx = 14 + r() * 38;
      const ry = 6 + r() * 16;
      const hv = r() > 0.5 ? 195 : 65;
      hctx.fillStyle = `rgba(${hv},${hv},${hv},0.35)`;
      hctx.beginPath();
      hctx.ellipse(x, y, rx, ry, (r() - 0.5) * 0.4, 0, Math.PI * 2);
      hctx.fill();
    }
    lib.waterNormal = makeTexture(heightToNormalCanvas(hc, 2.2), 10, 28, false);
  }

  return lib;
}
