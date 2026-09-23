/**
 * Less than one: the product mark, a chevron and a numeral on a 32-unit grid. It is the name as a
 * sign, a car under one second over the track, and it is two solid shapes so it holds at 16 px.
 * The components draw it in currentColor; the car's livery paints it on the chamber. Source files
 * live in `public/brand`.
 */
export const MARK = "M12.5 6L16.5 10L10.5 16L16.5 22L12.5 26L2.5 16Z M20 4H29V28H23V10H20Z";

/** "SubOne" as its two halves, split before the second capital; a name without one stays whole. */
export function splitName(name: string): [string, string] {
  const at = name.slice(1).search(/[A-Z]/);
  return at < 0 ? [name, ""] : [name.slice(0, at + 1), name.slice(at + 1)];
}
