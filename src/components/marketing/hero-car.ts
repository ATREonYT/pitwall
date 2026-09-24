import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import examples from "@/lib/car/examples.json";
import { CarStudio, type StudioFrame, type StudioPose } from "@/lib/car/studio";

/** One picture of the front page's car. */
export interface HeroView {
  pose: StudioPose;
  /** The box on the canvas the car is framed in, in CSS pixels. */
  frame: StudioFrame;
  /** How far the car has driven, in millimetres; the track under it rolls back by as much. */
  travel: number;
  /** How far the track's light has come up, from 0 to 1. */
  lit: number;
}

export interface HeroCar {
  /** Draws one picture; nothing renders between calls. */
  draw: (view: HeroView) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/** The floor's lines, this many millimetres apart both ways. */
const GRID = 40;
/**
 * The most pixels the canvas draws. It covers the whole stage, so on a large screen the pixel
 * ratio comes down until a frame costs what it does on a laptop.
 */
const PIXEL_BUDGET = 4_200_000;

/** The end of a fragment shader for a flat colour: no tone curve, written out in the page's colours. */
const OUTPUT = /* glsl */ `
  #include <colorspace_fragment>
`;

/**
 * The track the car stands on: faint lines both ways, lit only in an oval round the car and gone
 * long before the edge of the stage. The lines across the car's path roll back as it drives, so a
 * scroll reads as the car moving; the lines along it stay put.
 */
function trackFloor(colour: THREE.Color) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { travel: { value: 0 }, lit: { value: 0 }, colour: { value: colour } },
    vertexShader: /* glsl */ `
      varying vec2 vFloor;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vFloor = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float travel;
      uniform float lit;
      uniform vec3 colour;
      varying vec2 vFloor;
      // A line every spacing along one axis, a fixed width on the floor, smoothed over one pixel.
      float line(float along, float spacing, float width) {
        float d = abs(fract(along / spacing + 0.5) - 0.5) * spacing;
        float pixel = fwidth(along);
        return 1.0 - smoothstep(width * 0.5, width * 0.5 + pixel, d);
      }
      void main() {
        float grid = max(line(vFloor.x - travel, ${GRID.toFixed(1)}, 0.45), line(vFloor.y, ${GRID.toFixed(1)}, 0.45));
        float pool = 1.0 - smoothstep(0.2, 1.0, length(vFloor / vec2(430.0, 230.0)));
        gl_FragColor = vec4(colour, grid * pool * pool * 0.15 * lit);
        ${OUTPUT}
      }`,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1100, 620), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.05;
  floor.renderOrder = 1;
  return floor;
}

/**
 * The line a car of this class runs along, threaded through its two guides at the height of their
 * eyes and fading out ahead and behind. Beyond the car, seen from the camera, it fades much sooner,
 * so seen head on or from behind its far end never stands up over the car like an aerial. It does
 * not move: a car on a line goes where the line goes.
 */
function tetherLine(height: number, colour: THREE.Color) {
  const geometry = new THREE.CylinderGeometry(0.28, 0.28, 1400, 8, 1, true);
  geometry.rotateZ(Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { lit: { value: 0 }, colour: { value: colour } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying float vBeyond;
      void main() {
        vAlong = position.x;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        // How much further from the camera than the middle of the car this point is.
        vBeyond = -view.z + (viewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      uniform float lit;
      uniform vec3 colour;
      varying float vAlong;
      varying float vBeyond;
      void main() {
        float fade = (1.0 - smoothstep(110.0, 400.0, abs(vAlong))) * (1.0 - smoothstep(40.0, 160.0, vBeyond));
        gl_FragColor = vec4(colour, fade * 0.62 * lit);
        ${OUTPUT}
      }`,
  });
  const line = new THREE.Mesh(geometry, material);
  line.position.y = height;
  line.renderOrder = 2;
  return line;
}

/** The middle of the front guide's eye, where the line passes; a car without one gets a line at 3.4 mm. */
function eyeHeight(car: THREE.Object3D): number {
  // Where the studio has just put the car, not where it was loaded.
  car.updateMatrixWorld(true);
  let eye: THREE.Box3 | null = null;
  car.getObjectByName("TetherGuide_Front")?.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh && /steel/i.test((mesh.material as THREE.Material).name)) eye = new THREE.Box3().setFromObject(mesh);
  });
  return eye ? (eye as THREE.Box3).getCenter(new THREE.Vector3()).y : 3.4;
}

/**
 * The front page's car: the sample team's v4, the model Claude Design made of the Falcon 07, loaded
 * from the same file the viewer opens, on the dark stage with its pool of light, the track and
 * the line it runs on. The canvas covers the whole stage, so the light and the track fade out on
 * their own rather than at the edge of a box; the car is framed in `frame`, where the poster was.
 * Loaded on its own after the page is up, so three and the car never hold up the headline, and it
 * draws only when asked, so a still page costs nothing.
 */
export async function createHeroCar(canvas: HTMLCanvasElement): Promise<HeroCar> {
  const studio = new CarStudio(canvas, "dark");
  const car = (await new GLTFLoader().loadAsync(examples.v4.file)).scene;
  car.traverse((child) => {
    child.castShadow = true;
    child.receiveShadow = true;
  });
  studio.setCar(car);

  const pale = new THREE.Color("#c7d1ff");
  const floor = trackFloor(pale);
  const line = tetherLine(eyeHeight(car), new THREE.Color("#e4e9ff"));
  studio.scene.add(floor, line);
  // The studio's pool of light comes up with the track; until then the page's own light stands in.
  const pool = studio.scene.getObjectByName("pool") as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> | undefined;
  const poolOpacity = pool?.material.opacity ?? 1;

  let last: HeroView | null = null;
  const draw = (view: HeroView) => {
    last = view;
    floor.material.uniforms.travel!.value = view.travel;
    floor.material.uniforms.lit!.value = view.lit;
    line.material.uniforms.lit!.value = view.lit;
    if (pool) pool.material.opacity = poolOpacity * view.lit;
    studio.pose(view.pose, view.frame);
    studio.render();
  };
  return {
    draw,
    resize(width, height) {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(PIXEL_BUDGET / Math.max(1, width * height)));
      studio.resize(width, height, ratio);
      if (last) draw(last);
    },
    dispose() {
      car.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        for (const material of ([] as THREE.Material[]).concat(mesh.material)) {
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
          material.dispose();
        }
      });
      for (const mesh of [floor, line]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      studio.dispose();
    },
  };
}
