import { fill, messages } from "@/lib/messages";

/** A car in words: "Car A" for one the team lettered, and its own name for any other, like "Display". */
export function carName(label: string): string {
  return label.trim().length <= 2 ? fill(messages.car.cars.label, { label: label.trim() }) : label.trim();
}
