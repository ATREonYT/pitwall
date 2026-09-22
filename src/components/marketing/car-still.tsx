"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { CarScene } from "@/components/car/viewer/scene";
import { describePart } from "@/lib/car/parts";

const MODELS: Record<string, string> = { v4: "/demo/car-v4.glb", v3: "/demo/car-v3.glb" };
/** Camera directions for the stills, in the scene's axes: the nose points down negative x. */
const DIRECTIONS: Record<string, [number, number, number]> = {
  hero: [-1.15, 0.34, 1.05],
  card: [-1.0, 0.45, 1.2],
  rear: [1.1, 0.42, 1.0],
  iso: [-1, 0.58, 1.25],
};

/**
 * One still of the sample car. `look` is studio, exploded, inside or drawing; `view` is a camera
 * direction for the first three and side or top for the drawing. It sets data-ready on the body once
 * the frame is final, and data-info with the model's measured box for the drawing's dimensions.
 */
export function CarStill() {
  const params = useSearchParams();
  const stage = useRef<HTMLDivElement>(null);
  const look = params.get("look") ?? "studio";
  const view = params.get("view") ?? (look === "drawing" ? "side" : "hero");
  const model = MODELS[params.get("model") ?? "v4"] ?? MODELS.v4!;
  const zoom = Math.min(2, Math.max(0.3, Number(params.get("zoom") ?? "1") || 1));

  useEffect(() => {
    document.body.style.background = "#ffffff";
    const host = stage.current;
    if (!host) return;
    let cancelled = false;
    let dispose = () => {};
    const done = (info: Record<string, unknown>) => {
      if (cancelled) return;
      document.body.dataset.info = JSON.stringify(info);
      // Two frames after the last change, so the picture is the settled one.
      requestAnimationFrame(() => requestAnimationFrame(() => (document.body.dataset.ready = "1")));
    };
    if (look === "drawing") {
      drawing(host, model, view === "top" ? "top" : "side").then(({ info, dispose: stop }) => {
        dispose = stop;
        done(info);
      });
    } else {
      const scene = new CarScene(host);
      dispose = () => scene.dispose();
      scene.load(model, "glb").then((result) => {
        if (cancelled) return;
        scene.setGrid(false);
        if (look === "inside") {
          scene.setInternal(result.parts.filter((part) => describePart(part.node).internal).map((part) => part.node));
          scene.setLayer("inside");
        }
        if (look === "exploded") scene.setExplode(0.5);
        scene.setViewDirection(DIRECTIONS[view] ?? DIRECTIONS.hero!, zoom);
        window.setTimeout(() => done({ size: result.size }), 400);
      });
    }
    return () => {
      cancelled = true;
      dispose();
    };
  }, [look, view, model, zoom]);

  return <div ref={stage} id="stage" style={{ position: "fixed", inset: 0, background: "#ffffff" }} />;
}

/**
 * The silhouette of a mesh seen from one direction: every edge where the surface turns from facing
 * the viewer to facing away, and every open edge of a thin part. A smooth body has almost no sharp
 * edges, so without these a drawing of it is a few wheels and a wing floating in white. World
 * coordinates, as pairs of points for a line-segments geometry.
 */
function silhouette(mesh: THREE.Mesh, toViewer: THREE.Vector3): number[] {
  const position = mesh.geometry.getAttribute("position");
  const index = mesh.geometry.getIndex();
  const count = index ? index.count : position.count;
  const vertex = (i: number) => new THREE.Vector3().fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
  const key = (point: THREE.Vector3) => `${point.x.toFixed(3)},${point.y.toFixed(3)},${point.z.toFixed(3)}`;
  const edges = new Map<string, { a: THREE.Vector3; b: THREE.Vector3; front: number; back: number }>();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let i = 0; i + 2 < count; i += 3) {
    const corners = [vertex(i), vertex(i + 1), vertex(i + 2)];
    normal.crossVectors(u.subVectors(corners[1]!, corners[0]!), v.subVectors(corners[2]!, corners[0]!));
    if (normal.lengthSq() < 1e-12) continue;
    const facing = normal.dot(toViewer) > 0;
    for (const [from, to] of [[0, 1], [1, 2], [2, 0]] as const) {
      const a = corners[from]!;
      const b = corners[to]!;
      const ka = key(a);
      const kb = key(b);
      if (ka === kb) continue;
      const id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      let edge = edges.get(id);
      if (!edge) {
        edge = { a, b, front: 0, back: 0 };
        edges.set(id, edge);
      }
      if (facing) edge.front += 1;
      else edge.back += 1;
    }
  }
  const out: number[] = [];
  for (const edge of edges.values()) {
    if ((edge.front > 0 && edge.back > 0) || edge.front + edge.back === 1) out.push(edge.a.x, edge.a.y, edge.a.z, edge.b.x, edge.b.y, edge.b.z);
  }
  return out;
}

/**
 * A line drawing: white faces that hide what is behind them, a heavier outline for the silhouette
 * and a lighter line for the sharp edges, an orthographic camera square to the car. The car fills the frame between fixed margins, so the page can lay
 * its dimension lines over the picture from the box this returns.
 */
async function drawing(host: HTMLElement, url: string, view: "side" | "top") {
  const width = host.clientWidth;
  const height = host.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(width, height);
  renderer.setClearColor(0xffffff, 1);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const gltf = await new GLTFLoader().loadAsync(url);
  const object = gltf.scene;
  const raw = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());

  const face = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const ink = new LineMaterial({ color: 0x1b1b1b, linewidth: 1.1, worldUnits: false });
  const outline = new LineMaterial({ color: 0x141414, linewidth: 1.8, worldUnits: false });
  for (const material of [ink, outline]) material.resolution.set(width * window.devicePixelRatio, height * window.devicePixelRatio);
  const meshes: THREE.Mesh[] = [];
  object.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) meshes.push(child as THREE.Mesh);
  });
  scene.add(object);
  object.updateMatrixWorld(true);
  const toViewer = view === "side" ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
  for (const mesh of meshes) {
    mesh.material = face;
    const edges = new THREE.EdgesGeometry(mesh.geometry, 28);
    mesh.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), ink));
    const outer = silhouette(mesh, toViewer);
    if (outer.length > 0) scene.add(new LineSegments2(new LineSegmentsGeometry().setPositions(outer), outline));
  }

  const box = new THREE.Box3().setFromObject(object);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  // Side: length across, height up. Top: length across, width up. Nose on the left either way.
  const across = size.x;
  const up = view === "side" ? size.y : size.z;
  const margin = { x: 0.1, y: 0.16 };
  const scale = Math.max(across / (width * (1 - 2 * margin.x)), up / (height * (1 - 2 * margin.y)));
  const halfW = (width * scale) / 2;
  const halfH = (height * scale) / 2;
  const camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.01, 100000);
  const reach = Math.max(size.x, size.y, size.z) * 4;
  if (view === "side") {
    camera.position.set(centre.x, centre.y, centre.z + reach);
    camera.up.set(0, 1, 0);
  } else {
    camera.position.set(centre.x, centre.y + reach, centre.z);
    camera.up.set(0, 0, -1);
  }
  camera.lookAt(centre);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);

  // Where the car's extremes land on the picture, as fractions of its width and height.
  const toScreen = (point: THREE.Vector3) => {
    const projected = point.clone().project(camera);
    return { x: (projected.x + 1) / 2, y: (1 - projected.y) / 2 };
  };
  const a = toScreen(new THREE.Vector3(box.min.x, view === "side" ? box.min.y : centre.y, view === "side" ? centre.z : box.max.z));
  const b = toScreen(new THREE.Vector3(box.max.x, view === "side" ? box.max.y : centre.y, view === "side" ? centre.z : box.min.z));
  const info = {
    view,
    raw: { x: raw.x, y: raw.y, z: raw.z },
    box: { left: Math.min(a.x, b.x), right: Math.max(a.x, b.x), top: Math.min(a.y, b.y), bottom: Math.max(a.y, b.y) },
  };
  return {
    info,
    dispose: () => {
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
