import * as THREE from "three";

export type FloorboardStyle =
  | "light_oak"
  | "herringbone_walnut"
  | "travertine"
  | "concrete"
  | "charcoal_slate";

export const FLOORBOARD_OPTIONS: {
  id: FloorboardStyle;
  label: string;
  swatch: string;
}[] = [
  { id: "light_oak", label: "Scandi Oak", swatch: "#D6C2A3" },
  { id: "herringbone_walnut", label: "Walnut", swatch: "#7D5A3F" },
  { id: "travertine", label: "Travertine", swatch: "#D9D1C3" },
  { id: "concrete", label: "Concrete", swatch: "#A9ABA8" },
  { id: "charcoal_slate", label: "Slate Tile", swatch: "#454749" },
];

export type FurnitureModelKey =
  | "furniture"
  | "sofa"
  | "sanitary"
  | "flooring_rugs"
  | "art_crafts"
  | "nursery"
  | "lighting_decor";

export function createFloorboardTexture(style: FloorboardStyle): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  if (style === "light_oak" || style === "herringbone_walnut") {
    const base = style === "light_oak" ? [210, 190, 160] : [116, 82, 56];
    ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    ctx.fillRect(0, 0, size, size);

    const rows = style === "light_oak" ? 6 : 8;
    const rowH = size / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (size * 0.45);
      for (let c = -1; c < 3; c++) {
        const x = c * (size * 0.5) + offset;
        const delta = ((r * 13 + c * 7) % 15) - 7;
        ctx.fillStyle = `rgb(${base[0] + delta},${base[1] + delta},${base[2] + delta})`;
        ctx.fillRect(x, r * rowH, size * 0.5, rowH);

        // Subtle wood grain lines
        ctx.strokeStyle = `rgba(0,0,0,0.06)`;
        ctx.lineWidth = 1;
        for (let g = 0; g < 10; g++) {
          const gy = r * rowH + ((g + 1) * rowH) / 11;
          ctx.beginPath();
          ctx.moveTo(x, gy);
          ctx.lineTo(x + size * 0.5, gy + Math.sin(r + g) * 1.5);
          ctx.stroke();
        }
        // Plank seam
        ctx.strokeStyle = style === "light_oak" ? "rgba(110,88,62,0.28)" : "rgba(35,22,12,0.4)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, r * rowH, size * 0.5, rowH);
      }
    }
  } else {
    const baseMap = {
      travertine: [215, 206, 190],
      concrete: [164, 166, 162],
      charcoal_slate: [68, 70, 72],
    };
    const base = baseMap[style];
    ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    ctx.fillRect(0, 0, size, size);

    const grid = style === "charcoal_slate" ? 4 : 2;
    const cell = size / grid;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const d = ((r * 11 + c * 17) % 14) - 7;
        ctx.fillStyle = `rgb(${base[0] + d},${base[1] + d},${base[2] + d})`;
        ctx.fillRect(c * cell, r * cell, cell, cell);
        // Mineral grain speckle
        for (let s = 0; s < 140; s++) {
          const sx = c * cell + ((s * 73 + r * 31) % cell);
          const sy = r * cell + ((s * 41 + c * 19) % cell);
          ctx.fillStyle = s % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
          ctx.fillRect(sx, sy, 3, 2);
        }
        ctx.strokeStyle =
          style === "charcoal_slate" ? "rgba(20,20,22,0.55)" : "rgba(95,90,82,0.28)";
        ctx.lineWidth = 3;
        ctx.strokeRect(c * cell, r * cell, cell, cell);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRugTexture(hexColor: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = hexColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven lines
  ctx.strokeStyle = "rgba(0,0,0,0.06)";
  for (let i = 0; i < size; i += 4) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Minimalist geometric relief lines
  ctx.strokeStyle = "rgba(255,255,255,0.36)";
  ctx.lineWidth = 10;
  ctx.strokeRect(48, 48, size - 96, size - 96);
  ctx.strokeStyle = "rgba(60,50,38,0.18)";
  ctx.lineWidth = 6;
  ctx.strokeRect(108, 108, size - 216, size - 216);
  ctx.beginPath();
  ctx.moveTo(108, size / 2);
  ctx.lineTo(size - 108, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArtTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#EAE3D6";
  ctx.fillRect(0, 0, 512, 384);

  // Japandi abstract shapes
  ctx.fillStyle = "#A45B3E";
  ctx.beginPath();
  ctx.arc(320, 145, 92, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#B98A4E";
  ctx.fillRect(72, 110, 175, 200);

  ctx.fillStyle = "#262522";
  ctx.beginPath();
  ctx.arc(215, 255, 76, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#F5F1E9";
  ctx.beginPath();
  ctx.arc(215, 255, 34, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds genuine 3D PBR furniture/sanitary/rug/plant/art/lamp groups grounded at y=0.
 * Zero flat image rectangles — every mesh casts & receives shadows and supports live color swapping.
 */
export function buildFurnitureMesh(
  key: FurnitureModelKey,
  colorHex = "#EAE4D8"
): THREE.Group {
  const group = new THREE.Group();
  group.name = `spatia_${key}`;

  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: key === "sanitary" ? 0.25 : 0.85,
    metalness: key === "lighting_decor" ? 0.2 : 0.04,
  });
  group.userData.primaryMaterial = primaryMat;

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0xc29e74,
    roughness: 0.68,
    metalness: 0.02,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x5c3f2b,
    roughness: 0.62,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc4a15d,
    roughness: 0.28,
    metalness: 0.85,
  });

  if (key === "furniture") {
    // Sculptural Japandi Boucle Lounge Armchair
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.72), primaryMat);
    seat.position.set(0, 0.36, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    group.add(seat);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.74), primaryMat);
    base.position.set(0, 0.25, 0);
    base.castShadow = true;
    group.add(base);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.44, 0.16), primaryMat);
    back.position.set(0, 0.62, -0.28);
    back.rotation.x = -0.14;
    back.castShadow = true;
    back.receiveShadow = true;
    group.add(back);

    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 0.66), primaryMat);
      arm.position.set(side * 0.36, 0.48, -0.02);
      arm.castShadow = true;
      group.add(arm);
    }

    const legPos = [
      [-0.29, -0.27],
      [0.29, -0.27],
      [-0.29, 0.26],
      [0.29, 0.26],
    ];
    for (const [lx, lz] of legPos) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.018, 0.26, 12), oakMat);
      leg.position.set(lx, 0.13, lz);
      leg.rotation.z = lx > 0 ? -0.09 : 0.09;
      leg.rotation.x = lz > 0 ? 0.09 : -0.09;
      leg.castShadow = true;
      group.add(leg);
    }
  } else if (key === "sofa") {
    // 3-Seater Modern Modular Sofa
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.92), primaryMat);
    plinth.position.set(0, 0.18, 0);
    plinth.castShadow = true;
    group.add(plinth);

    for (let i = -1; i <= 1; i++) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.78), primaryMat);
      cushion.position.set(i * 0.64, 0.35, 0.05);
      cushion.castShadow = true;
      cushion.receiveShadow = true;
      group.add(cushion);

      const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.42, 0.16), primaryMat);
      pillow.position.set(i * 0.64, 0.62, -0.28);
      pillow.rotation.x = -0.15;
      pillow.castShadow = true;
      group.add(pillow);
    }

    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 0.14), primaryMat);
    backFrame.position.set(0, 0.5, -0.39);
    backFrame.castShadow = true;
    group.add(backFrame);

    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.92), primaryMat);
      arm.position.set(s * 1.0, 0.44, 0);
      arm.castShadow = true;
      group.add(arm);
    }

    for (const [lx, lz] of [
      [-0.95, -0.36],
      [0.95, -0.36],
      [-0.95, 0.36],
      [0.95, 0.36],
    ]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.11, 10), walnutMat);
      foot.position.set(lx, 0.055, lz);
      foot.castShadow = true;
      group.add(foot);
    }
  } else if (key === "sanitary") {
    // Floating Fluted Oak Bathroom Vanity + Stone Basin + Brass Wall Faucet
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.48, 0.52), oakMat);
    cabinet.position.set(0, 0.58, 0);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    group.add(cabinet);

    // Fluted wood slats across front
    for (let i = 0; i < 18; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.46, 0.02), oakMat);
      slat.position.set(-0.54 + i * 0.063, 0.58, 0.27);
      group.add(slat);
    }

    // Matte stone countertop
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.1, 0.55), primaryMat);
    top.position.set(0, 0.87, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    group.add(top);

    // Recessed dark inner basin silhouette
    const basin = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.02, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x8e877c, roughness: 0.4 })
    );
    basin.position.set(0, 0.916, 0.02);
    group.add(basin);

    // Brass wall faucet spout + mixer
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16), brassMat);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(0, 1.12, -0.25);
    group.add(plate);

    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 12), brassMat);
    spout.rotation.x = Math.PI / 2;
    spout.position.set(0, 1.12, -0.14);
    spout.castShadow = true;
    group.add(spout);

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.045, 10), brassMat);
    tip.position.set(0, 1.095, -0.04);
    group.add(tip);

    const mixer = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 14), brassMat);
    mixer.rotation.x = Math.PI / 2;
    mixer.position.set(0.16, 1.12, -0.23);
    group.add(mixer);
  } else if (key === "flooring_rugs") {
    const rugMat = new THREE.MeshStandardMaterial({
      map: createRugTexture(colorHex),
      roughness: 0.95,
      metalness: 0.0,
    });
    group.userData.primaryMaterial = rugMat;
    group.userData.isRug = true;
    const rug = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.02, 1.7), rugMat);
    rug.position.set(0, 0.01, 0);
    rug.receiveShadow = true;
    group.add(rug);
  } else if (key === "art_crafts") {
    // Oak-framed Japandi abstract canvas
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.86, 0.055), primaryMat);
    frame.material = oakMat;
    frame.position.set(0, 1.45, 0);
    frame.castShadow = true;
    group.add(frame);

    const canvasMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.06, 0.76),
      new THREE.MeshStandardMaterial({ map: createArtTexture(), roughness: 0.85 })
    );
    canvasMesh.position.set(0, 1.45, 0.03);
    group.add(canvasMesh);
    group.userData.primaryMaterial = oakMat;
  } else if (key === "nursery") {
    // Sculptural Potted Olive Tree
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 20), primaryMat);
    pot.position.set(0, 0.21, 0);
    pot.castShadow = true;
    pot.receiveShadow = true;
    group.add(pot);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.03, 18),
      new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 1 })
    );
    soil.position.set(0, 0.41, 0);
    group.add(soil);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.92, 10), walnutMat);
    trunk.position.set(0, 0.84, 0);
    trunk.castShadow = true;
    group.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x67755d, roughness: 0.82 });
    const clusters = [
      [0, 1.38, 0, 0.26],
      [-0.2, 1.24, 0.1, 0.19],
      [0.22, 1.28, -0.06, 0.2],
      [0.06, 1.56, 0.06, 0.18],
      [-0.14, 1.44, -0.14, 0.17],
      [0.16, 1.16, 0.16, 0.15],
    ];
    for (const [cx, cy, cz, r] of clusters) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
      leaf.position.set(cx, cy, cz);
      leaf.scale.set(1.15, 0.85, 1.0);
      leaf.castShadow = true;
      group.add(leaf);
    }
  } else if (key === "lighting_decor") {
    // Tripod Japandi Paper Lantern Floor Lamp
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.012, 0.95, 10), walnutMat);
      leg.position.set(Math.cos(ang) * 0.16, 0.46, Math.sin(ang) * 0.16);
      leg.rotation.z = Math.cos(ang) * 0.22;
      leg.rotation.x = -Math.sin(ang) * 0.22;
      leg.castShadow = true;
      group.add(leg);
    }

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 16), brassMat);
    collar.position.set(0, 0.9, 0);
    group.add(collar);

    const shadeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(0xffe0b2),
      emissiveIntensity: 0.42,
      roughness: 0.9,
    });
    group.userData.primaryMaterial = shadeMat;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.68, 22), shadeMat);
    shade.position.set(0, 1.28, 0);
    shade.castShadow = true;
    group.add(shade);

    const warmLight = new THREE.PointLight(0xffdca8, 0.9, 4.5);
    warmLight.position.set(0, 1.28, 0);
    group.add(warmLight);
  }

  return group;
}
