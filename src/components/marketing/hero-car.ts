import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import examples from "@/lib/car/examples.json";
import { CarStudio, type StudioPose } from "@/lib/car/studio";

export interface HeroCar {
  /** Frames the car and draws one picture; nothing renders between calls. */
  pose: (pose: StudioPose) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * The front page's car: the sample team's v4, the model Claude Design made of the Falcon 07, loaded
 * from the same file the viewer opens and lit on the dark stage. Loaded on its own after the page
 * is up, so three and the car never hold up the headline. It draws only when asked, so a still
 * page costs nothing.
 */
export async function createHeroCar(canvas: HTMLCanvasElement, pixelRatio: number): Promise<HeroCar> {
  // The stage's own background carries the pool of light, so the canvas stays clear to its edges.
  const studio = new CarStudio(canvas, "dark", { floorGlow: false });
  const car = (await new GLTFLoader().loadAsync(examples.v4.file)).scene;
  car.traverse((child) => {
    child.castShadow = true;
    child.receiveShadow = true;
  });
  studio.setCar(car);
  let last: StudioPose | null = null;
  return {
    pose(next) {
      last = next;
      studio.pose(next);
      studio.render();
    },
    resize(width, height) {
      studio.resize(width, height, pixelRatio);
      if (last) {
        studio.pose(last);
        studio.render();
      }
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
      studio.dispose();
    },
  };
}
