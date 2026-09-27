import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MTLLoader } from "three/examples/jsm/loaders/MTLLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";
import { carLoader } from "@/lib/car/gltf";

export type ModelFormat = "glb" | "gltf" | "obj" | "stl";
export type ViewPreset = "iso" | "side" | "front" | "top";
export type SceneMode = "solid" | "changes" | "explode" | "sponsors" | "wireframe";
/** Outside is the car as you would see it on the track; inside turns the bodywork glassy. */
export type Layer = "outside" | "inside" | "all";

export interface LoadedPart {
  node: string;
  triangles: number;
  /** Bounding size in model units, x/y/z. */
  size: [number, number, number];
  /** Centre in model units, used to explode outwards and to aim the camera. */
  centre: [number, number, number];
  /** Share of the whole car's bounding volume, 0 to 1. */
  share: number;
}

export interface LoadResult {
  parts: LoadedPart[];
  triangles: number;
  /** Bounding size in model units. */
  size: [number, number, number];
}

export interface DecalSpec {
  id: string;
  label: string;
  colour: string;
  /** Where it was dropped, in world space. */
  point: [number, number, number];
  normal: [number, number, number];
  /** Width in model units; the height follows the label. */
  width: number;
  rotation: number;
  /** The panel it was put on, when it was placed by name rather than by clicking the bodywork. */
  where?: string;
}

/** Where the camera sits for each preset. The nose points down -x, so the angle view looks at it. */
const VIEW_ANGLES: Record<ViewPreset, [number, number, number]> = {
  iso: [-1, 0.58, 1.25],
  side: [0, 0.05, 1.6],
  front: [-1.7, 0.08, 0],
  top: [0.001, 1.7, 0.001],
};

/**
 * The 3D car, kept out of React. The component hands it a host element and then talks to it in
 * plain method calls, so orbiting never re-renders anything and a big model never blocks a paint.
 */
export class CarScene {
  private readonly host: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly root = new THREE.Group();
  private readonly decalGroup = new THREE.Group();
  private readonly observer: ResizeObserver;

  private meshes: THREE.Mesh[] = [];
  /** Which part each mesh belongs to. One part can be several meshes when it has several materials. */
  private partOf = new Map<THREE.Mesh, string>();
  private meshesFor = new Map<string, THREE.Mesh[]>();
  private original = new Map<THREE.Mesh, { material: THREE.Material | THREE.Material[]; position: THREE.Vector3 }>();
  private radius = 1;
  private selectedDecal: string | null = null;
  private modelBox = new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
  private centre = new THREE.Vector3();
  private frame = 0;
  private spinning = false;
  private mode: SceneMode = "solid";
  private layer: Layer = "outside";
  private internal = new Set<string>();
  private explodeAmount = 0;
  private changed = new Set<string>();
  private selected: string | null = null;
  private hovered: string | null = null;
  private hidden = new Set<string>();
  private disposed = false;
  private lastView: ViewPreset = "iso";
  /** True once somebody has orbited or zoomed, after which we stop reframing for them. */
  private userMoved = false;
  private grid: THREE.GridHelper | null = null;
  private gridVisible = true;

  /** Set by the component: a part was clicked, or the empty space was. */
  onPick: (node: string | null) => void = () => {};
  /** A sponsor already on the car was clicked rather than a bare panel. */
  onPickDecal: (id: string) => void = () => {};
  /** Set by the component: the pointer moved onto a part, or off one. */
  onHover: (node: string | null) => void = () => {};
  /** Set by the component when a click lands on the car in sponsor mode. */
  onPlace: (point: [number, number, number], normal: [number, number, number]) => void = () => {};
  /** Set by the component: a point on the car picked for a comment, in the car's own space. */
  onPin: (point: [number, number, number], normal: [number, number, number]) => void = () => {};
  /** Called after every frame is drawn, for whatever is laid over the car and has to follow it. */
  onFrame: () => void = () => {};
  private pinning = false;

  constructor(host: HTMLElement) {
    this.host = host;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.touchAction = "none";
    host.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.01, 1000);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.85;
    this.controls.minPolarAngle = 0.12;
    this.controls.maxPolarAngle = Math.PI - 0.12;
    this.controls.enablePan = true;

    // A neutral room gives the paint and the alloy something to reflect without shipping an HDR.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    // The room is bright enough to wash a painted body out, so it lights rather than floods.
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(1, 2.2, 1.4);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0015;
    const rim = new THREE.DirectionalLight(0xdfe6f0, 0.45);
    rim.position.set(-1.4, 0.8, -1.2);
    const fill = new THREE.HemisphereLight(0xffffff, 0xe6e6e2, 0.42);
    this.scene.add(key, rim, fill, this.root, this.decalGroup);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();

    this.renderer.domElement.addEventListener("pointermove", this.handleMove);
    this.renderer.domElement.addEventListener("pointerdown", this.handleDown);
    this.renderer.domElement.addEventListener("pointerup", this.handleUp);
    this.controls.addEventListener("start", () => {
      this.spinning = false;
      this.userMoved = true;
    });

    this.tick();
  }

  // ------------------------------------------------------------ loading

  /** Reads a file into the scene. `onProgress` hears the bytes as they arrive; `total` is 0 when the server did not say. */
  async load(url: string, format: ModelFormat, sidecars?: Sidecars, onProgress?: Progress): Promise<LoadResult> {
    const object = await loadObject(url, format, sidecars, onProgress);
    this.clearModel();

    object.traverse((child) => {
      if (!(child as THREE.Mesh).isMesh) return;
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (!mesh.name) mesh.name = mesh.parent?.name || "part";
      const current = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!current) {
        mesh.material = new THREE.MeshStandardMaterial({ color: 0x9aa7bd, metalness: 0.15, roughness: 0.55 });
      } else if ((current as THREE.MeshStandardMaterial).isMeshStandardMaterial !== true) {
        // A .mtl gives Phong; keep its colour and carry it onto a material the look modes understand.
        const phong = current as THREE.MeshPhongMaterial;
        mesh.material = new THREE.MeshStandardMaterial({
          color: phong.color ?? new THREE.Color(0x9aa7bd),
          map: phong.map ?? null,
          metalness: 0.12,
          roughness: 0.6,
        });
      }
      clearcoat(mesh);
      this.meshes.push(mesh);
      const part = partName(mesh);
      this.partOf.set(mesh, part);
      this.meshesFor.set(part, [...(this.meshesFor.get(part) ?? []), mesh]);
    });

    this.root.add(object);
    this.root.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    // Normalise so a model in millimetres and one in metres both arrive the same size on screen.
    const longest = Math.max(size.x, size.y, size.z) || 1;
    const scale = 1 / longest;
    object.scale.setScalar(scale);
    this.root.updateMatrixWorld(true);

    const scaled = new THREE.Box3().setFromObject(object);
    scaled.getCenter(this.centre);
    object.position.sub(this.centre);
    this.centre.set(0, 0, 0);
    this.root.updateMatrixWorld(true);

    this.modelBox = new THREE.Box3().setFromObject(object);
    this.radius = this.modelBox.getBoundingSphere(new THREE.Sphere()).radius;

    for (const mesh of this.meshes) this.original.set(mesh, { material: mesh.material, position: mesh.position.clone() });
    const { parts, triangles } = measure(this.meshesFor, size, object);

    this.addGround();
    this.setView("iso", false);
    await this.warm();
    return { parts, triangles, size: [size.x, size.y, size.z] };
  }

  /**
   * Compiles every material before the first frame and draws it, so the car can fade in whole
   * instead of stalling on its first frame while the shaders build.
   */
  private async warm() {
    try {
      await this.renderer.compileAsync(this.scene, this.camera);
    } catch {
      // Without it the first frame compiles them instead, which is only slower.
    }
    if (!this.disposed) this.renderer.render(this.scene, this.camera);
  }

  private clearModel() {
    for (const mesh of this.meshes) {
      mesh.geometry.dispose();
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.dispose();
    }
    this.meshes = [];
    this.partOf.clear();
    this.meshesFor.clear();
    this.original.clear();
    this.hidden.clear();
    this.root.clear();
    this.decalGroup.clear();
  }

  private addGround() {
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(this.radius * 2.6, 64),
      new THREE.ShadowMaterial({ opacity: 0.34 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -this.radius * 0.72;
    shadow.receiveShadow = true;

    // The cast shadow alone leaves the car looking like it hovers. A soft dark patch under the
    // footprint is what sells it as sitting on something, and costs one textured plane.
    const footprint = new THREE.Mesh(
      new THREE.PlaneGeometry(this.radius * 2.4, this.radius * 2.4),
      new THREE.MeshBasicMaterial({ map: blobShadow(), transparent: true, opacity: 0.55, depthWrite: false }),
    );
    footprint.rotation.x = -Math.PI / 2;
    footprint.position.y = -this.radius * 0.715;
    footprint.renderOrder = -1;

    const grid = new THREE.GridHelper(this.radius * 5, 20, 0xd6d6d1, 0xe9e9e5);
    grid.position.y = -this.radius * 0.72;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.5;
    grid.visible = this.gridVisible;
    this.grid = grid;

    this.root.add(shadow, footprint, grid);
  }

  // ------------------------------------------------------------ view

  setView(preset: ViewPreset, animate = true) {
    this.lastView = preset;
    this.userMoved = false;
    const [x, y, z] = VIEW_ANGLES[preset];
    const direction = new THREE.Vector3(x, y, z).normalize();
    const target = direction.clone().multiplyScalar(this.distanceFor(direction) * (1 + this.explodeAmount * 0.8));
    if (!animate) {
      this.camera.position.copy(target);
      this.controls.target.set(0, 0, 0);
      this.controls.update();
      return;
    }
    this.animateCamera(target, new THREE.Vector3(0, 0, 0));
  }

  /**
   * How far back the camera has to sit for the whole car to fit this way round. Framing the
   * bounding box rather than its sphere matters for a car: it is long and thin, and a sphere
   * would leave half the panel empty above and below it.
   */
  private distanceFor(direction: THREE.Vector3): number {
    const forward = direction.clone().normalize();
    const worldUp = Math.abs(forward.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(forward, worldUp).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();

    const centre = this.modelBox.getCenter(new THREE.Vector3());
    let across = 0;
    let vertical = 0;
    let depth = 0;
    for (let i = 0; i < 8; i += 1) {
      const corner = new THREE.Vector3(
        i & 1 ? this.modelBox.max.x : this.modelBox.min.x,
        i & 2 ? this.modelBox.max.y : this.modelBox.min.y,
        i & 4 ? this.modelBox.max.z : this.modelBox.min.z,
      ).sub(centre);
      across = Math.max(across, Math.abs(corner.dot(right)));
      vertical = Math.max(vertical, Math.abs(corner.dot(up)));
      depth = Math.max(depth, corner.dot(forward));
    }

    const halfV = THREE.MathUtils.degToRad(this.camera.fov) / 2;
    const halfH = Math.atan(Math.tan(halfV) * Math.max(this.camera.aspect, 0.3));
    return Math.max(vertical / Math.tan(halfV), across / Math.tan(halfH)) * 1.18 + depth;
  }

  /**
   * Looks at the car from any direction, framed the same way as the presets. The site's stills use
   * it for a lower, longer three-quarter view than the working presets.
   */
  /** Puts the camera on a direction at framing distance; `zoom` under 1 comes closer, for a still that fills its frame. */
  setViewDirection(direction: [number, number, number], zoom = 1) {
    this.userMoved = true;
    const vector = new THREE.Vector3(...direction).normalize();
    this.camera.position.copy(vector.multiplyScalar(this.distanceFor(vector) * (1 + this.explodeAmount * 0.8) * zoom));
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  /** The floor grid helps when working and gets in the way of a still. */
  setGrid(visible: boolean) {
    this.gridVisible = visible;
    if (this.grid) this.grid.visible = visible;
  }

  focus(node: string) {
    const group = this.meshesFor.get(node);
    if (!group || group.length === 0) return;
    const box = new THREE.Box3();
    for (const mesh of group) box.union(new THREE.Box3().setFromObject(mesh));
    const centre = box.getCenter(new THREE.Vector3());
    const size = box.getBoundingSphere(new THREE.Sphere()).radius;
    const direction = this.camera.position.clone().sub(this.controls.target).normalize();
    this.animateCamera(centre.clone().add(direction.multiplyScalar(Math.max(size * 4, this.radius * 1.1))), centre);
  }

  private animateCamera(position: THREE.Vector3, target: THREE.Vector3) {
    const fromPosition = this.camera.position.clone();
    const fromTarget = this.controls.target.clone();
    const start = performance.now();
    const duration = 520;
    const step = () => {
      if (this.disposed) return;
      const raw = Math.min(1, (performance.now() - start) / duration);
      const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      this.camera.position.lerpVectors(fromPosition, position, t);
      this.controls.target.lerpVectors(fromTarget, target, t);
      this.controls.update();
      if (raw < 1) requestAnimationFrame(step);
    };
    step();
  }

  setSpin(on: boolean) {
    this.spinning = on;
  }

  // ------------------------------------------------------------ modes

  setMode(mode: SceneMode) {
    this.mode = mode;
    this.applyLook();
  }

  setChanged(nodes: string[]) {
    this.changed = new Set(nodes);
    this.applyLook();
  }

  /** Which parts live inside the bodywork, decided by name up in parts.ts rather than here. */
  setInternal(nodes: string[]) {
    this.internal = new Set(nodes);
    this.applyLook();
  }

  setLayer(layer: Layer) {
    this.layer = layer;
    this.applyLook();
  }

  setExplode(amount: number) {
    const previous = this.explodeAmount;
    this.explodeAmount = amount;
    const toLocal = new THREE.Matrix3();
    for (const group of this.meshesFor.values()) {
      // A part moves as one, even when it is several meshes with different materials. Measure
      // from where the parts sit now back to where they started, so the direction is the same
      // whatever the amount was before.
      const box = new THREE.Box3();
      for (const mesh of group) {
        const base = this.original.get(mesh)?.position;
        if (base) mesh.position.copy(base);
        mesh.updateMatrixWorld(true);
        box.union(new THREE.Box3().setFromObject(mesh));
      }
      const direction = box.getCenter(new THREE.Vector3()).sub(this.centre);
      if (direction.lengthSq() < 1e-8) direction.set(0, 1, 0);
      direction.normalize().multiplyScalar(this.radius * amount);
      for (const mesh of group) {
        const base = this.original.get(mesh)?.position;
        if (!base || !mesh.parent) continue;
        // The offset is in the world; a mesh moves in its parent's space, which may be scaled
        // (the model is shrunk to fit) and nested (a part with several finishes is a group).
        toLocal.setFromMatrix4(mesh.parent.matrixWorld).invert();
        mesh.position.copy(base).add(direction.clone().applyMatrix3(toLocal));
      }
    }
    // Keep the whole car in frame as it comes apart rather than letting parts leave the screen.
    if (Math.abs(amount - previous) > 0.001) {
      const direction = this.camera.position.clone().sub(this.controls.target).normalize();
      const wanted = this.distanceFor(direction) * (1 + amount * 0.8);
      const current = this.camera.position.distanceTo(this.controls.target);
      this.camera.position.sub(this.controls.target).setLength(current + (wanted - current) * 0.35).add(this.controls.target);
    }
  }

  select(node: string | null) {
    this.selected = node;
    this.applyLook();
  }

  setHidden(nodes: string[]) {
    this.hidden = new Set(nodes);
    this.applyLook();
  }

  /** One pass over every mesh, so a mode change never leaves a part in the last mode's look. */
  private applyLook() {
    for (const mesh of this.meshes) {
      const base = this.original.get(mesh);
      if (!base) continue;
      const material = (Array.isArray(base.material) ? base.material[0] : base.material) as THREE.MeshStandardMaterial;
      const working = material.clone();
      const part = this.partOf.get(mesh) ?? mesh.name;
      const isSelected = this.selected === part;
      const isHovered = this.hovered === part;
      const isChanged = this.changed.has(part);
      const isInternal = this.internal.has(part);

      working.wireframe = this.mode === "wireframe";
      working.transparent = false;
      working.opacity = 1;
      working.emissive = new THREE.Color(0x000000);

      // Inside: the bodywork goes glassy and flat so what it hides can be seen and clicked, and
      // the internals get a touch of light so they read as the subject rather than the leftovers.
      if (this.layer === "inside" && this.mode !== "changes") {
        if (isInternal) {
          working.emissive = new THREE.Color(0x1d3a6e);
          working.emissiveIntensity = 0.45;
        } else {
          working.transparent = true;
          working.opacity = 0.16;
          working.color = new THREE.Color(0x8b98ad);
          working.metalness = 0;
          working.roughness = 1;
          working.envMapIntensity = 0.2;
          working.depthWrite = false;
        }
      }

      if (this.mode === "changes") {
        if (isChanged) {
          working.emissive = new THREE.Color(0x2f5bbf);
          working.emissiveIntensity = 0.7;
        } else {
          // Recessive means flat and dim, not merely see-through: a shiny ghost still pulls the eye.
          working.transparent = true;
          working.opacity = 0.12;
          working.color = new THREE.Color(0x6d7a90);
          working.metalness = 0;
          working.roughness = 1;
          working.envMapIntensity = 0.15;
        }
      }

      if (isHovered && !isSelected) {
        working.emissive = new THREE.Color(0x24406f);
        working.emissiveIntensity = 0.5;
      }
      if (isSelected) {
        working.emissive = new THREE.Color(0x3f6fd8);
        working.emissiveIntensity = 0.85;
        working.transparent = false;
        working.opacity = 1;
      }

      // Outside hides what sits under the skin; a part somebody hid by hand stays hidden on every layer.
      mesh.visible = !this.hidden.has(part) && !(this.layer === "outside" && isInternal && this.mode !== "explode");
      const previous = mesh.material;
      mesh.material = working;
      if (previous !== base.material) {
        for (const item of Array.isArray(previous) ? previous : [previous]) item.dispose();
      }
    }
  }

  // ------------------------------------------------------------ decals

  /**
   * Where a named panel actually is on this model, found by firing a ray at it from outside rather
   * than trusting a coordinate: any car, whatever its size or which way it was modelled, gets the
   * decal on its surface instead of floating beside it.
   */
  placeAt(spot: SponsorSpot): { point: [number, number, number]; normal: [number, number, number] } | null {
    const box = this.modelBox.clone();
    const size = box.getSize(new THREE.Vector3());
    const at = (fx: number, fy: number, fz: number) =>
      new THREE.Vector3(box.min.x + size.x * fx, box.min.y + size.y * fy, box.min.z + size.z * fz);

    const [from, towards] = SPONSOR_SPOTS[spot](at);
    const direction = towards.clone().sub(from).normalize();
    const ray = new THREE.Raycaster(from, direction, 0, from.distanceTo(towards) * 2.2);
    const hit = ray.intersectObjects(this.meshes.filter((mesh) => mesh.visible), false)[0];
    if (!hit?.face) return null;
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
    return { point: [hit.point.x, hit.point.y, hit.point.z], normal: [normal.x, normal.y, normal.z] };
  }

  setSelectedDecal(id: string | null) {
    this.selectedDecal = id;
    for (const decal of this.decalGroup.children) {
      const material = (decal as THREE.Mesh).material as THREE.MeshStandardMaterial;
      const on = decal.userData.decalId === id;
      material.emissive.set(on ? 0xffffff : 0x000000);
      material.emissiveIntensity = on ? 0.35 : 0;
    }
  }

  setDecals(specs: DecalSpec[]) {
    this.decalGroup.clear();
    for (const spec of specs) {
      const target = this.meshes.find((mesh) => mesh.visible) ?? this.meshes[0];
      if (!target) continue;
      const point = new THREE.Vector3(...spec.point);
      const normal = new THREE.Vector3(...spec.normal);
      const helper = new THREE.Object3D();
      helper.position.copy(point);
      helper.lookAt(point.clone().add(normal));
      helper.rotateZ((spec.rotation * Math.PI) / 180);

      const nearest = this.meshes.reduce((best, mesh) => {
        const box = new THREE.Box3().setFromObject(mesh);
        return box.distanceToPoint(point) < new THREE.Box3().setFromObject(best).distanceToPoint(point) ? mesh : best;
      }, target);

      const width = this.radius * spec.width;
      const size = new THREE.Vector3(width, width * 0.32, width);
      let geometry: THREE.BufferGeometry;
      try {
        geometry = new DecalGeometry(nearest, point, helper.rotation, size);
      } catch {
        continue;
      }
      const material = new THREE.MeshStandardMaterial({
        map: labelTexture(spec.label, spec.colour),
        transparent: true,
        depthTest: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -6,
        roughness: 0.6,
        metalness: 0,
      });
      const decal = new THREE.Mesh(geometry, material);
      decal.userData.decalId = spec.id;
      this.decalGroup.add(decal);
    }
    this.setSelectedDecal(this.selectedDecal);
  }

  // ------------------------------------------------------------ pointer

  private downAt = { x: 0, y: 0, moved: false };

  private handleDown = (event: PointerEvent) => {
    this.downAt = { x: event.clientX, y: event.clientY, moved: false };
  };

  private handleMove = (event: PointerEvent) => {
    if (Math.hypot(event.clientX - this.downAt.x, event.clientY - this.downAt.y) > 4) this.downAt.moved = true;
    const hit = this.pick(event);
    const node = hit ? (this.partOf.get(hit.object) ?? hit.object.name) : null;
    if (node !== this.hovered) {
      this.hovered = node;
      this.renderer.domElement.style.cursor = this.pinning ? "crosshair" : node ? "pointer" : "grab";
      this.applyLook();
      this.onHover(node);
    }
  };

  private handleUp = (event: PointerEvent) => {
    if (this.downAt.moved) return;
    const hit = this.pick(event);
    if (this.pinning && hit?.face) {
      // In the car's own space, so the pin stays on the car however it turns or the camera moves.
      const point = this.root.worldToLocal(hit.point.clone());
      const toLocal = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
      // A surface's direction turns by the inverse transpose, which a packed file's stretched parts need.
      const normal = hit.face.normal.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld)).transformDirection(toLocal);
      const round = (value: number) => Math.round(value * 10_000) / 10_000;
      this.onPin([round(point.x), round(point.y), round(point.z)], [round(normal.x), round(normal.y), round(normal.z)]);
      return;
    }
    if (this.mode === "sponsors") {
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const onDecal = this.raycaster.intersectObjects(this.decalGroup.children, false)[0];
      // Only when it is in front of the bodywork, or a decal on the far side would steal the click.
      if (onDecal && (!hit || onDecal.distance <= hit.distance + this.radius * 0.02)) {
        this.onPickDecal(String(onDecal.object.userData.decalId));
        return;
      }
    }
    if (this.mode === "sponsors" && hit?.face) {
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
      this.onPlace([hit.point.x, hit.point.y, hit.point.z], [normal.x, normal.y, normal.z]);
      return;
    }
    this.onPick(hit ? (this.partOf.get(hit.object) ?? hit.object.name) : null);
  };

  private pick(event: PointerEvent): THREE.Intersection<THREE.Mesh> | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.meshes.filter((mesh) => mesh.visible), false);
    return (hits[0] as THREE.Intersection<THREE.Mesh>) ?? null;
  }

  // ------------------------------------------------------------ loop

  private resize() {
    const { clientWidth, clientHeight } = this.host;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.updateProjectionMatrix();
    // The panel changes height when the rail beside it does, so reframe unless the view is theirs.
    if (!this.userMoved && this.meshes.length > 0) this.setView(this.lastView, false);
  }

  /** Puts the camera back where a fresh load would have put it. */
  reset() {
    this.setExplode(0);
    this.userMoved = false;
    this.setView("iso");
  }

  private tick = () => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
    if (this.spinning) this.root.rotation.y += 0.004;
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.onFrame();
  };

  /** A click on the car picks a point for a comment rather than a part, until this is turned off. */
  setPinning(on: boolean) {
    this.pinning = on;
    this.renderer.domElement.style.cursor = on ? "crosshair" : "grab";
  }

  /**
   * Where a point on the car, in its own space, is on the screen: pixels from the viewer's top
   * left, whether its face points at the camera, and whether it is in the picture at all.
   */
  project(point: [number, number, number], normal: [number, number, number]): { x: number; y: number; facing: boolean; inside: boolean } {
    const world = this.root.localToWorld(new THREE.Vector3(...point));
    const facing = new THREE.Vector3(...normal).transformDirection(this.root.matrixWorld).dot(this.camera.position.clone().sub(world)) > 0;
    const ndc = world.clone().project(this.camera);
    const { clientWidth: width, clientHeight: height } = this.host;
    return { x: ((ndc.x + 1) / 2) * width, y: ((1 - ndc.y) / 2) * height, facing, inside: ndc.z < 1 && Math.abs(ndc.x) <= 1.02 && Math.abs(ndc.y) <= 1.02 };
  }

  /** A still of whatever is on screen, for the portfolio and the version card, and the one shown while it loads again. */
  snapshot(type = "image/png", quality?: number): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL(type, quality);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.renderer.domElement.removeEventListener("pointermove", this.handleMove);
    this.renderer.domElement.removeEventListener("pointerdown", this.handleDown);
    this.renderer.domElement.removeEventListener("pointerup", this.handleUp);
    this.clearModel();
    this.controls.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

/**
 * Reads a model's parts without drawing anything, so the viewer can measure the version before
 * this one in the background and have a real answer ready for "what changed".
 */
export async function inspectModel(url: string, format: ModelFormat, sidecars?: Sidecars): Promise<LoadResult> {
  const object = await loadObject(url, format, sidecars);
  const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
  const groups = new Map<string, THREE.Mesh[]>();
  object.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    const part = partName(mesh);
    groups.set(part, [...(groups.get(part) ?? []), mesh]);
  });
  const { parts, triangles } = measure(groups, size, object);
  for (const group of groups.values()) for (const mesh of group) mesh.geometry.dispose();
  return { parts, triangles, size: [size.x, size.y, size.z] };
}

/**
 * The part a mesh belongs to. A glTF node with more than one material arrives as a Group holding
 * `wing` and `wing_1`, and a team thinks of that as one wing, so the group's name wins.
 */
function partName(mesh: THREE.Mesh): string {
  const parent = mesh.parent;
  if (parent && parent.type === "Group" && parent.name && mesh.name.startsWith(parent.name)) return parent.name;
  return mesh.name || parent?.name || "part";
}

/**
 * Rolls a part's meshes into one row: triangles summed, bounding box unioned. Each box is taken in
 * the model's own frame, through every node's move, turn and scale between the mesh and the file's
 * root, so a part's size is in the same units as the whole car's, whatever the exporter nested.
 */
function measure(groups: Map<string, THREE.Mesh[]>, whole: THREE.Vector3, root: THREE.Object3D): { parts: LoadedPart[]; triangles: number } {
  const wholeVolume = Math.max(whole.x * whole.y * whole.z, 1e-9);
  const parts: LoadedPart[] = [];
  root.updateMatrixWorld(true);
  const toRoot = root.matrixWorld.clone().invert();
  const local = new THREE.Matrix4();
  let triangles = 0;
  for (const [node, meshes] of groups) {
    let count = 0;
    const bounds = new THREE.Box3();
    for (const mesh of meshes) {
      const geometry = mesh.geometry;
      count += geometry.index ? geometry.index.count / 3 : (geometry.attributes.position?.count ?? 0) / 3;
      geometry.computeBoundingBox();
      if (geometry.boundingBox) bounds.union(geometry.boundingBox.clone().applyMatrix4(local.multiplyMatrices(toRoot, mesh.matrixWorld)));
    }
    triangles += count;
    const size = bounds.getSize(new THREE.Vector3());
    const centre = bounds.getCenter(new THREE.Vector3());
    parts.push({
      node,
      triangles: Math.round(count),
      size: [size.x, size.y, size.z],
      centre: [centre.x, centre.y, centre.z],
      share: Math.min(1, (size.x * size.y * size.z) / wholeVolume),
    });
  }
  return { parts, triangles: Math.round(triangles) };
}

// ---------------------------------------------------------------- helpers

/**
 * The other files that came with the model, by their plain file name. A `.gltf` keeps its buffer
 * and its textures beside it, and an `.obj` keeps its `.mtl` beside it, so the team drops the whole
 * set and the loader is pointed back at what it already has rather than going to the network.
 */
export type Sidecars = Map<string, string>;

function managerFor(sidecars?: Sidecars): THREE.LoadingManager {
  const manager = new THREE.LoadingManager();
  if (!sidecars || sidecars.size === 0) return manager;
  manager.setURLModifier((requested) => {
    // A blob URL has no folder, so whatever the loader resolved, match on the file name alone.
    const name = decodeURIComponent(requested.split("?")[0]!.split("/").pop() ?? "");
    return sidecars.get(name) ?? sidecars.get(name.toLowerCase()) ?? requested;
  });
  return manager;
}

type Progress = (loaded: number, total: number) => void;

async function loadObject(url: string, format: ModelFormat, sidecars?: Sidecars, onProgress?: Progress): Promise<THREE.Object3D> {
  const manager = managerFor(sidecars);
  const heard = onProgress ? (event: ProgressEvent) => onProgress(event.loaded, event.lengthComputable ? event.total : 0) : undefined;
  if (format === "glb" || format === "gltf") {
    const gltf = await carLoader(manager).loadAsync(url, heard);
    return gltf.scene;
  }
  if (format === "obj") {
    const loader = new OBJLoader(manager);
    const mtl = [...(sidecars?.keys() ?? [])].find((name) => name.toLowerCase().endsWith(".mtl"));
    if (mtl) {
      try {
        const materials = await new MTLLoader(manager).loadAsync(sidecars!.get(mtl)!);
        materials.preload();
        loader.setMaterials(materials);
      } catch {
        // A missing or broken .mtl is not a reason to refuse the geometry.
      }
    }
    return loader.loadAsync(url, heard);
  }
  const geometry = await new STLLoader(manager).loadAsync(url, heard);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x9aa7bd, metalness: 0.15, roughness: 0.55 }));
  mesh.name = "model";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

/**
 * The panels a team actually puts a sponsor on. Each one says where to stand and what to aim at,
 * as fractions of whatever model is loaded, so the same names work on any car.
 */
export type SponsorSpot = "nose" | "sidepodLeft" | "sidepodRight" | "engineCover" | "rearWing" | "frontWing";

type Aim = (fx: number, fy: number, fz: number) => THREE.Vector3;

const SPONSOR_SPOTS: Record<SponsorSpot, (at: Aim) => [THREE.Vector3, THREE.Vector3]> = {
  // The nose points down -x, so the front of the car is the low end of the box and each spot fires
  // inward from outside it: stand off the panel, aim through the car, take the first surface hit.
  // The nose and the front wing are shot from above, the wing off to one side of the nose; the
  // sidepods low on the flank, where they are; the rear wing on the outside of an endplate.
  nose: (at) => [at(0.26, 1.4, 0.5), at(0.26, 0.1, 0.5)],
  frontWing: (at) => [at(0.04, 1.4, 0.2), at(0.04, 0.02, 0.2)],
  sidepodLeft: (at) => [at(0.52, 0.28, 1.55), at(0.52, 0.28, 0.5)],
  sidepodRight: (at) => [at(0.52, 0.28, -0.55), at(0.52, 0.28, 0.5)],
  engineCover: (at) => [at(0.68, 1.6, 0.5), at(0.68, 0.3, 0.5)],
  rearWing: (at) => [at(0.95, 0.62, 1.55), at(0.95, 0.62, 0.5)],
};

/**
 * Painted bodywork gets a clear coat over it, which is the difference between a flat colour and
 * something that looks sprayed. Only materials the model itself calls paint, so a team's own
 * export is left exactly as they authored it.
 */
function clearcoat(mesh: THREE.Mesh) {
  const current = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const standard = current as THREE.MeshStandardMaterial | undefined;
  if (!standard?.isMeshStandardMaterial || (standard as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) return;
  if (!/paint|body|shell|livery/i.test(standard.name || "")) return;
  const physical = new THREE.MeshPhysicalMaterial({
    color: standard.color,
    map: standard.map,
    metalness: Math.max(standard.metalness, 0.35),
    roughness: Math.min(standard.roughness, 0.36),
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  physical.name = standard.name;
  mesh.material = physical;
}

/** A soft dark patch for the car to sit on, drawn once rather than shipped as an image. */
let blob: THREE.Texture | null = null;
function blobShadow(): THREE.Texture {
  if (blob) return blob;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d")!;
  // Wider than it is tall, because a car is, and a round blob under a long car looks wrong.
  const gradient = context.createRadialGradient(128, 128, 8, 128, 128, 124);
  gradient.addColorStop(0, "rgba(0,0,0,0.42)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.16)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.save();
  context.translate(128, 128);
  context.scale(1, 0.62);
  context.translate(-128, -128);
  context.fillRect(0, 0, 256, 256);
  context.restore();
  blob = new THREE.CanvasTexture(canvas);
  return blob;
}

/** A sponsor name drawn onto a canvas, so a decal can carry real words without an image upload. */
function labelTexture(label: string, colour: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const context = canvas.getContext("2d")!;
  context.fillStyle = colour;
  const radius = 26;
  context.beginPath();
  context.roundRect(6, 6, canvas.width - 12, canvas.height - 12, radius);
  context.fill();
  context.fillStyle = "#ffffff";
  context.font = "700 62px Inter, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label.slice(0, 18), canvas.width / 2, canvas.height / 2 + 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
