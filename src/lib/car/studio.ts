import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";

/**
 * A photo studio for the car: reflections from a soft room, one long softbox overhead so the paint
 * carries a highlight down its length, rim lights behind it, and a pool of light on the floor so
 * it stands on something. `dark` is the front page's stage; `light` is for stills on white.
 */
export type StudioMood = "dark" | "light";

export interface StudioPose {
  /** Degrees round the car: 0 looks at its right side, positive swings towards the nose. */
  yaw: number;
  /** Degrees above the floor. */
  pitch: number;
  /** Under 1 comes closer. */
  zoom?: number;
  /** Moves the car in the frame, as fractions of the frame: +x right, +y up. */
  shift?: [number, number];
}

/**
 * Where the car's picture sits on the canvas, in CSS pixels from its top left. The car is framed
 * exactly as it would be on a canvas of this size, and whatever lies outside the box (the floor,
 * the light) carries on to the canvas's edges instead of stopping at the box's.
 */
export interface StudioFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

function radial(inner: string, outer: string, size = 256): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export class CarStudio {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(22, 1, 1, 6000);
  private readonly stage = new THREE.Group();
  private car: THREE.Object3D | null = null;
  private radius = 120;
  private centreY = 25;
  private width = 1;
  private height = 1;
  private readonly disposables: { dispose: () => void }[] = [];

  /**
   * `floorGlow` lays a pool of cobalt light on the floor under the car on the dark stage; leave it
   * off when the page behind the canvas already carries that light, or its edge shows.
   */
  constructor(canvas: HTMLCanvasElement, private readonly mood: StudioMood = "dark", options: { preserveDrawingBuffer?: boolean; floorGlow?: boolean; antialias?: boolean; powerPreference?: WebGLPowerPreference } = {}) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: options.antialias ?? true, alpha: true, preserveDrawingBuffer: options.preserveDrawingBuffer ?? false, powerPreference: options.powerPreference ?? "high-performance" });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Filmic contrast on the dark stage; on white, a neutral curve that keeps the cobalt cobalt.
    this.renderer.toneMapping = mood === "dark" ? THREE.ACESFilmicToneMapping : THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = mood === "dark" ? 1.12 : 0.92;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Only the camera ever moves, so the shadow is drawn once per car rather than every frame.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.setClearColor(0x000000, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = environment;
    this.scene.environmentIntensity = mood === "dark" ? 0.36 : 0.55;
    this.disposables.push(environment);

    RectAreaLightUniformsLib.init();
    const softbox = new THREE.RectAreaLight(0xffffff, mood === "dark" ? 7.5 : 3.2, 320, 46);
    softbox.position.set(0, 230, 30);
    softbox.lookAt(0, 0, 0);
    // A long strip low on one side: the line of light car photographers run down a flank.
    const strip = new THREE.RectAreaLight(0xffffff, mood === "dark" ? 4 : 1.6, 420, 18);
    strip.position.set(-40, 80, 260);
    strip.lookAt(0, 22, 0);
    const key = new THREE.DirectionalLight(0xffffff, mood === "dark" ? 1.7 : 1.9);
    key.position.set(-110, 320, 150);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.6;
    key.shadow.radius = 6;
    const box = key.shadow.camera;
    box.left = -170;
    box.right = 170;
    box.top = 170;
    box.bottom = -170;
    box.near = 10;
    box.far = 900;
    // Rims: cobalt from behind on one side, a warm edge on the other, which is where the colour comes from.
    const cool = new THREE.DirectionalLight(mood === "dark" ? 0x5d7bff : 0xffffff, mood === "dark" ? 3.4 : 0.7);
    cool.position.set(240, 130, -220);
    const warm = new THREE.DirectionalLight(mood === "dark" ? 0xff8a4c : 0xffffff, mood === "dark" ? 2.0 : 0.45);
    warm.position.set(-260, 90, -170);
    const fill = new THREE.HemisphereLight(mood === "dark" ? 0xcfd8ff : 0xffffff, mood === "dark" ? 0x08090c : 0xdcdcd6, mood === "dark" ? 0.22 : 0.45);
    this.scene.add(softbox, strip, key, cool, warm, fill);

    // The floor: a soft shadow from the key, a darker patch right under the car, and on the dark
    // stage a pool of cool light for it to stand in.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.ShadowMaterial({ opacity: mood === "dark" ? 0.55 : 0.14 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const contactMap = radial(mood === "dark" ? "rgba(0,0,0,0.75)" : "rgba(15,17,21,0.38)", "rgba(0,0,0,0)");
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(250, 84), new THREE.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false }));
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.2;
    this.stage.add(floor, contact);
    this.disposables.push(contactMap, floor.geometry, contact.geometry);
    if (mood === "dark" && options.floorGlow !== false) {
      const poolMap = radial("rgba(70,100,255,0.34)", "rgba(70,100,255,0)");
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(620, 360), new THREE.MeshBasicMaterial({ map: poolMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      pool.name = "pool";
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.1;
      this.stage.add(pool);
      this.disposables.push(poolMap, pool.geometry);
    }
    this.scene.add(this.stage);
  }

  /** Puts the car on the floor, centred along its length and across it. */
  setCar(car: THREE.Object3D) {
    if (this.car) this.stage.remove(this.car);
    this.car = car;
    const box = new THREE.Box3().setFromObject(car);
    const centre = box.getCenter(new THREE.Vector3());
    car.position.x -= centre.x;
    car.position.z -= centre.z;
    car.position.y -= box.min.y;
    const size = box.getSize(new THREE.Vector3());
    this.radius = Math.hypot(size.x, size.y, size.z) / 2;
    this.centreY = size.y / 2;
    this.stage.add(car);
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** Points the camera; `frame` is the box on the canvas the car is framed in, the whole canvas if left out. */
  pose({ yaw, pitch, zoom = 1, shift = [0, 0] }: StudioPose, frame: StudioFrame = { x: 0, y: 0, width: this.width, height: this.height }) {
    const width = Math.max(1, frame.width);
    const height = Math.max(1, frame.height);
    const vertical = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = width / height;
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * aspect);
    // Far enough that the car's length fits across whichever way the frame is narrower.
    const distance = (this.radius / Math.sin(Math.min(vertical, horizontal) / 2)) * 0.82 * zoom;
    const y = THREE.MathUtils.degToRad(yaw);
    const p = THREE.MathUtils.degToRad(pitch);
    this.camera.position.set(-Math.sin(y) * Math.cos(p) * distance, this.centreY + Math.sin(p) * distance, Math.cos(y) * Math.cos(p) * distance);
    this.camera.lookAt(0, this.centreY, 0);
    // The frame's box is the picture the camera takes; the canvas is a window onto it that may be
    // larger and start elsewhere. Moving the window rather than the camera keeps the perspective
    // true, and the shift is the same trick inside the box.
    const [sx, sy] = shift;
    this.camera.aspect = aspect;
    this.camera.setViewOffset(width, height, -frame.x - sx * width, -frame.y + sy * height, this.width, this.height);
    this.camera.updateProjectionMatrix();
  }

  resize(width: number, height: number, pixelRatio: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    for (const item of this.disposables) item.dispose();
    this.renderer.dispose();
  }
}
