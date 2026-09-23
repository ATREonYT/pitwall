// @vitest-environment node
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { buildRaceCar, plainRaceCarMaterials, RACE_CAR } from "@/lib/car/race-car";
import { exampleSeason } from "@/lib/season/example";

const box = (object: THREE.Object3D) => new THREE.Box3().setFromObject(object);
const part = (car: THREE.Object3D, name: string) => car.getObjectByName(name)!;

/**
 * The sample car is quoted all over the product: its versions' records give its size and part
 * count, and the rules check starts from its wheelbase, wheels and wing. These hold the model to
 * the same figures, so a change to the shape cannot quietly contradict the page that describes it.
 */
describe("the sample race car", () => {
  const v4 = buildRaceCar("v4", plainRaceCarMaterials());
  const v3 = buildRaceCar("v3", plainRaceCarMaterials());
  const versions = exampleSeason().versions;
  const record = (id: string) => versions.find((version) => version.id === id)!;

  it("measures what its version records say", () => {
    for (const [car, id] of [
      [v4, "v4"],
      [v3, "v3"],
    ] as const) {
      const size = box(car).getSize(new THREE.Vector3());
      const { length, width, height } = record(id).bboxMm;
      expect(size.x).toBeCloseTo(length, 0);
      expect(size.z).toBeCloseTo(width, 0);
      expect(size.y).toBeCloseTo(height, 0);
      expect(car.children).toHaveLength(record(id).parts);
    }
  });

  it("sits on its wheels with the wheelbase, wheel size and wing span the rules check starts from", () => {
    const front = box(part(v4, "Wheel_Front_Left"));
    const rear = box(part(v4, "Wheel_Rear_Left"));
    expect(box(v4).min.y).toBeCloseTo(0, 1);
    expect(front.min.y).toBeCloseTo(0, 1);
    expect(front.max.y - front.min.y).toBeCloseTo(RACE_CAR.wheelRadius * 2, 1);
    expect(rear.getCenter(new THREE.Vector3()).x - front.getCenter(new THREE.Vector3()).x).toBeCloseTo(128, 1);
    // The drawings put the front axle 38 back from the front of the car.
    expect(front.getCenter(new THREE.Vector3()).x - box(v4).min.x).toBeCloseTo(38, 0);
    const wing = box(part(v4, "RearWing"));
    expect(wing.max.z - wing.min.z).toBeCloseTo(RACE_CAR.rearWingSpan, 0);
    const frontWing = box(part(v4, "FrontWing"));
    expect(frontWing.max.z - frontWing.min.z).toBeCloseTo(RACE_CAR.frontWingSpan, 0);
  });

  it("keeps every part inside the car's own outline and the tallest point on the rear wing", () => {
    const whole = box(v4);
    expect(box(part(v4, "RearWing")).max.y).toBeCloseTo(whole.max.y, 3);
    for (const child of v4.children) expect(whole.containsBox(box(child))).toBe(true);
  });

  it("names its parts so the viewer can sort them", () => {
    expect(v4.children.map((child) => child.name)).toEqual([
      "Body",
      "FrontWing",
      "RearWing",
      "Wheel_Front_Left",
      "Wheel_Front_Right",
      "Wheel_Rear_Left",
      "Wheel_Rear_Right",
      "Axle_Front",
      "Axle_Rear",
      "Halo",
      "Helmet",
      "Canister",
      "TetherGuide_Front",
      "TetherGuide_Rear",
    ]);
  });

  it("stays light enough to open on a phone", () => {
    let vertices = 0;
    v4.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) vertices += (child as THREE.Mesh).geometry.getAttribute("position").count;
    });
    expect(vertices).toBeLessThan(90000);
  });
});
