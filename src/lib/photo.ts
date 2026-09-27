/**
 * A photo taken during a session, made small enough to travel with the team's workspace: a JPEG
 * data URL, its long side at most 800 pixels, under about 110 kB. Each try is smaller than the
 * last until it fits. Until uploads go to team storage (T15) this is the whole photo, so it is kept
 * readable rather than tiny.
 */
const TRIES: [number, number][] = [
  [800, 0.62],
  [640, 0.55],
  [480, 0.5],
];
export const PHOTO_MAX_CHARS = 110_000;

export async function shrinkPhoto(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    let last = "";
    for (const [side, quality] of TRIES) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const draw = canvas.getContext("2d");
      if (!draw) throw new Error("no 2d context");
      draw.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      last = canvas.toDataURL("image/jpeg", quality);
      if (last.length <= PHOTO_MAX_CHARS) return last;
    }
    return last;
  } finally {
    bitmap.close();
  }
}
