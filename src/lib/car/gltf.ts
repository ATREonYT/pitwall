import { Texture, type Loader, type LoadingManager } from "three";
import { GLTFLoader, type GLTFParser } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

interface EmbeddedImage {
  bufferView?: number;
  mimeType?: string;
  extras?: unknown;
}

/**
 * Pictures carried inside the file, the livery among them, are decoded straight from the file's
 * bytes. Left to itself the loader gives each one a blob: address and fetches it, and a page whose
 * security policy does not allow fetching blob: addresses gets no pictures at all: the car arrives
 * in the white paint under its livery. The shared preview is served under such a policy, and a
 * school's network can add one. Decoding the bytes needs no address, so no policy can refuse it.
 *
 * Only where the loader would have made a bitmap anyway: browsers it keeps off bitmaps (Safari
 * before 17, Firefox before 98) keep its own path, which loads through an <img>.
 */
function decodeEmbeddedImages(parser: GLTFParser) {
  const original = parser.loadImageSource.bind(parser);
  const decoded = new Map<number, Promise<Texture>>();
  parser.loadImageSource = (sourceIndex: number, loader: Loader) => {
    const image = (parser.json.images as EmbeddedImage[] | undefined)?.[sourceIndex];
    const bitmaps = loader as Loader & { isImageBitmapLoader?: boolean; options?: ImageBitmapOptions };
    if (image?.bufferView === undefined || bitmaps.isImageBitmapLoader !== true) return original(sourceIndex, loader);
    const known = decoded.get(sourceIndex);
    // One decode per picture; each texture that uses it gets its own copy, as the loader's cache does.
    if (known) return known.then((texture) => texture.clone());
    const promise = (parser.getDependency("bufferView", image.bufferView) as Promise<ArrayBuffer>)
      .then((bytes) => createImageBitmap(new Blob([bytes], { type: image.mimeType }), { ...bitmaps.options, colorSpaceConversion: "none" }))
      .then((bitmap) => {
        const texture = new Texture(bitmap);
        texture.needsUpdate = true;
        if (image.extras && typeof image.extras === "object") Object.assign(texture.userData, image.extras);
        texture.userData.mimeType = image.mimeType;
        return texture;
      });
    decoded.set(sourceIndex, promise);
    return promise;
  };
}

/**
 * The loader every car in the app is opened with. It opens geometry packed with meshopt, which is
 * how the sample cars ship (scripts/compress-cars.mjs): a third of the download, decoded by three's
 * own decoder. A browser that cannot run it keeps the car's still.
 */
export function carLoader(manager?: LoadingManager): GLTFLoader {
  const loader = new GLTFLoader(manager);
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.register((parser) => {
    decodeEmbeddedImages(parser);
    return { name: "subone_embedded_images" };
  });
  return loader;
}
