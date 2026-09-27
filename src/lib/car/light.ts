interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}

/** Once someone asks for a live car on a light connection, the rest of the visit follows suit. */
let asked = false;

/**
 * Whether this device or its connection is better off with a car's still than its live 3D: the
 * browser's data saver is on, the connection is slow (2G or 3G by the browser's own measure), or
 * the device has little memory (2 GB or less). Browsers that do not say (Safari, Firefox) are taken
 * as able, and so is anyone who has asked for the live car once this visit.
 */
export function keepStill(): boolean {
  if (asked || typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { connection?: Connection; deviceMemory?: number };
  if (nav.connection?.saveData) return true;
  if (nav.connection?.effectiveType && /^(slow-2g|2g|3g)$/.test(nav.connection.effectiveType)) return true;
  return typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2;
}

/** The live car was asked for: stop holding cars back for the rest of the visit. */
export function askForLive() {
  asked = true;
}
