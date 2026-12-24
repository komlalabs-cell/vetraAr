"use client";

import * as React from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import {
  buildFurnitureMesh,
  createFloorboardTexture,
  type FloorboardStyle,
  type FurnitureModelKey,
} from "@/modules/ar-studio/three-furniture";

export interface Scene3DObject {
  instanceId: string;
  modelKey: FurnitureModelKey;
  title: string;
  colorHex: string;
  x: number; // meters
  z: number; // meters
  y: number; // elevation meters (0 for floor)
  rotationDeg: number;
  tiltXDeg?: number;
  wallYDeg?: number;
  scale: number;
  flipX: boolean;
  flipY?: boolean;
  opacity?: number;
}

interface WebArRoomCanvasProps {
  items: Scene3DObject[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMoveItem: (id: string, x: number, z: number) => void;
  floorboard: FloorboardStyle;
  wallColorHex: string;
  transparentCameraBg: boolean;
  showGrid: boolean;
  exportSignal: number;
  onExportedGlbUrl: (url: string) => void;
  onExportError?: (msg: string) => void;
}

export function WebArRoomCanvas({
  items,
  selectedId,
  onSelect,
  onMoveItem,
  floorboard,
  wallColorHex,
  transparentCameraBg,
  showGrid,
  exportSignal,
  onExportedGlbUrl,
  onExportError,
}: WebArRoomCanvasProps) {
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const sceneRef = React.useRef<THREE.Scene | null>(null);
  const rendererRef = React.useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = React.useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = React.useRef<OrbitControls | null>(null);
  const floorMatRef = React.useRef<THREE.MeshStandardMaterial | null>(null);
  const wallMatsRef = React.useRef<THREE.MeshStandardMaterial[]>([]);
  const gridRef = React.useRef<THREE.GridHelper | null>(null);
  const furnitureGroupRef = React.useRef<THREE.Group | null>(null);
  const roomShellRef = React.useRef<THREE.Group | null>(null);
  const meshMapRef = React.useRef<Map<string, THREE.Group>>(new Map());
  const selectionRingRef = React.useRef<THREE.Mesh | null>(null);
  const draggingIdRef = React.useRef<string | null>(null);

  const onSelectRef = React.useRef(onSelect);
  const onMoveRef = React.useRef(onMoveItem);
  onSelectRef.current = onSelect;
  onMoveRef.current = onMoveItem;

  // Initialize Three.js WebGL scene once
  React.useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf2efe9);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      48,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 2.25, 5.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.domElement.style.background = "transparent";
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 1.4;
    controls.maxDistance = 11;
    controls.target.set(0, 0.55, 0);
    controlsRef.current = controls;

    // Realistic daylight studio lighting
    const hemi = new THREE.HemisphereLight(0xfffcf5, 0xc8c0b4, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e8, 1.35);
    sun.position.set(-4.5, 6.2, 4.0);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 20;
    sun.shadow.camera.left = -5;
    sun.shadow.camera.right = 5;
    sun.shadow.camera.top = 5;
    sun.shadow.camera.bottom = -5;
    scene.add(sun);

    const fill = new THREE.DirectionalLight(0xeef2f7, 0.45);
    fill.position.set(5, 3, -3);
    scene.add(fill);

    // 3D Room Shell (hidden when Live AR Camera pass-through is active!)
    const roomShell = new THREE.Group();
    roomShellRef.current = roomShell;
    scene.add(roomShell);

    const floorMat = new THREE.MeshStandardMaterial({
      map: createFloorboardTexture("light_oak"),
      roughness: 0.72,
      metalness: 0.04,
    });
    floorMatRef.current = floorMat;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 7), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    roomShell.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xf0ece4),
      roughness: 0.92,
      metalness: 0.0,
    });
    wallMatsRef.current = [wallMat];

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), wallMat);
    backWall.position.set(0, 1.6, -2.6);
    backWall.receiveShadow = true;
    roomShell.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.2), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-4, 1.6, 0.5);
    leftWall.receiveShadow = true;
    roomShell.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.2), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(4, 1.6, 0.5);
    rightWall.receiveShadow = true;
    roomShell.add(rightWall);

    // Subtle skirting baseboard
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0xe6e1d7, roughness: 0.7 });
    const backSkirt = new THREE.Mesh(new THREE.BoxGeometry(8, 0.11, 0.03), skirtMat);
    backSkirt.position.set(0, 0.055, -2.585);
    roomShell.add(backSkirt);

    // Transparent floor shadow receiver for Live Camera AR mode
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 12),
      new THREE.ShadowMaterial({ opacity: 0.28 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.002;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // Grid overlay
    const grid = new THREE.GridHelper(8, 16, 0x9a5b32, 0xc9c2b5);
    grid.position.y = 0.004;
    grid.visible = false;
    gridRef.current = grid;
    scene.add(grid);

    // Furniture root group (exported to .glb for real phone WebXR / Scene Viewer / Quick Look!)
    const furnitureGroup = new THREE.Group();
    furnitureGroup.name = "SpatiaRoom";
    furnitureGroupRef.current = furnitureGroup;
    scene.add(furnitureGroup);

    // Crisp selection ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.54, 48),
      new THREE.MeshBasicMaterial({ color: 0xd89b6e, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    ring.visible = false;
    selectionRingRef.current = ring;
    scene.add(ring);

    // Raycaster for tap-to-select & drag furniture across the 3D floor plane
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    const setPointer = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };

    const onDown = (e: PointerEvent) => {
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      const targets = Array.from(meshMapRef.current.values());
      const hits = raycaster.intersectObjects(targets, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.instanceId) {
          obj = obj.parent;
        }
        if (obj?.userData.instanceId) {
          const id = obj.userData.instanceId as string;
          draggingIdRef.current = id;
          onSelectRef.current(id);
          controls.enabled = false;
          return;
        }
      }
      onSelectRef.current(null);
    };

    const onMove = (e: PointerEvent) => {
      if (!draggingIdRef.current) return;
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
        const x = Math.max(-3.3, Math.min(3.3, Number(hitPoint.x.toFixed(2))));
        const z = Math.max(-2.3, Math.min(2.6, Number(hitPoint.z.toFixed(2))));
        onMoveRef.current(draggingIdRef.current, x, z);
      }
    };

    const onUp = () => {
      draggingIdRef.current = null;
      controls.enabled = true;
    };

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let raf = 0;
    const animate = () => {
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update floorboard material live
  React.useEffect(() => {
    if (!floorMatRef.current) return;
    floorMatRef.current.map = createFloorboardTexture(floorboard);
    floorMatRef.current.needsUpdate = true;
  }, [floorboard]);

  // Update wall color live
  React.useEffect(() => {
    for (const m of wallMatsRef.current) {
      m.color.set(wallColorHex);
      m.needsUpdate = true;
    }
  }, [wallColorHex]);

  // Toggle transparent background when Live AR Camera is on
  React.useEffect(() => {
    if (!sceneRef.current || !roomShellRef.current || !rendererRef.current) return;
    sceneRef.current.background = transparentCameraBg ? null : new THREE.Color(0xf2efe9);
    rendererRef.current.setClearColor(0x000000, transparentCameraBg ? 0 : 1);
    rendererRef.current.clear();
    roomShellRef.current.visible = !transparentCameraBg;
  }, [transparentCameraBg]);

  React.useEffect(() => {
    if (gridRef.current) gridRef.current.visible = showGrid;
  }, [showGrid]);

  // Sync 3D furniture meshes & colors cleanly
  React.useEffect(() => {
    const group = furnitureGroupRef.current;
    if (!group) return;
    const map = meshMapRef.current;
    const alive = new Set(items.map((i) => i.instanceId));

    // Remove deleted items
    for (const [id, mesh] of map.entries()) {
      if (!alive.has(id)) {
        group.remove(mesh);
        map.delete(id);
      }
    }

    // Add or update active items
    for (const item of items) {
      let mesh = map.get(item.instanceId);
      if (!mesh || mesh.userData.modelKey !== item.modelKey) {
        if (mesh) group.remove(mesh);
        mesh = buildFurnitureMesh(item.modelKey, item.colorHex);
        mesh.userData.instanceId = item.instanceId;
        mesh.userData.modelKey = item.modelKey;
        group.add(mesh);
        map.set(item.instanceId, mesh);
      }

      mesh.position.set(item.x, item.y, item.z);
      mesh.rotation.set(
        ((item.tiltXDeg ?? 0) * Math.PI) / 180,
        (item.rotationDeg * Math.PI) / 180,
        ((item.wallYDeg ?? 0) * Math.PI) / 180
      );
      mesh.scale.set(
        item.flipX ? -item.scale : item.scale,
        item.flipY ? -item.scale : item.scale,
        item.scale
      );

      // Real-time 3D PBR color/material swap & opacity!
      const mat = mesh.userData.primaryMaterial as THREE.MeshStandardMaterial | undefined;
      if (mat) {
        if (!mesh.userData.isRug) {
          mat.color.set(item.colorHex);
        }
        const op = (item.opacity ?? 100) / 100;
        mat.transparent = op < 0.99;
        mat.opacity = op;
        mat.needsUpdate = true;
      }
    }

    // Update selection ring
    const ring = selectionRingRef.current;
    if (ring) {
      const sel = selectedId ? map.get(selectedId) : undefined;
      const selData = selectedId ? items.find((i) => i.instanceId === selectedId) : undefined;
      if (sel && selData) {
        ring.visible = true;
        ring.position.set(selData.x, 0.018, selData.z);
        const s = selData.modelKey === "flooring_rugs" ? selData.scale * 2.2 : selData.scale * 1.15;
        ring.scale.set(s, s, 1);
      } else {
        ring.visible = false;
      }
    }
  }, [items, selectedId]);

  // Export live staged 3D room to a REAL binary .glb file safely with error handling
  React.useEffect(() => {
    if (exportSignal === 0 || !furnitureGroupRef.current) return;
    try {
      const exporter = new GLTFExporter();
      exporter.parse(
        furnitureGroupRef.current,
        (result) => {
          if (result instanceof ArrayBuffer) {
            const blob = new Blob([result], { type: "model/gltf-binary" });
            onExportedGlbUrl(URL.createObjectURL(blob));
          } else {
            onExportError?.("Could not generate binary .GLB preview.");
          }
        },
        () => {
          onExportError?.("3D export failed — try with fewer items.");
        },
        { binary: true }
      );
    } catch {
      onExportError?.("3D exporter unavailable in this browser.");
    }
  }, [exportSignal, onExportedGlbUrl, onExportError]);

  return <div ref={mountRef} className="h-full w-full touch-none" />;
}
