import { momentum } from "@/lib/build/model";
import { exampleSeason } from "@/lib/season/example";

/**
 * Minutes of work the sample team logged on the car each day for the last fortnight, oldest
 * first: what the site draws, worked out on the server from the same log the Build view reads.
 */
export function workSample(): number[] {
  return momentum(exampleSeason().buildLog, 14).map((day) => day.minutes);
}
