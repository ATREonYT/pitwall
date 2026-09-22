import { paintRaceCar } from "@/lib/car/livery";
import { buildRaceCar } from "@/lib/car/race-car";
import { CarStudio, type StudioPose } from "@/lib/car/studio";

export interface HeroCar {
  /** Frames the car and draws one picture; nothing renders between calls. */
  pose: (pose: StudioPose) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * The front page's car: the sample team's v4, built and painted in the browser from the same
 * source as its files, lit on the dark stage. Loaded on its own after the page is up, so three and
 * the car never hold up the headline. It draws only when asked, so a still page costs nothing.
 */
export async function createHeroCar(canvas: HTMLCanvasElement, pixelRatio: number): Promise<HeroCar> {
  // The stage's own background carries the pool of light, so the canvas stays clear to its edges.
  const studio = new CarStudio(canvas, "dark", { floorGlow: false });
  const paint = await paintRaceCar();
  studio.setCar(buildRaceCar("v4", paint.materials, paint.regions));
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
      paint.dispose();
      studio.dispose();
    },
  };
}
