/**
 * ModelLoader.ts
 * Loads all GLB models from /public/models/ using string URLs.
 * No webpack imports needed — just match exact filenames in your public/models/ folder.
 */
import { GLTFLoader }  from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import type { ModelCache } from "./types";

// ── Match EXACTLY the filenames in your public/models/ folder ──
const URLS = {
  breadboard: "/models/Breadboard.glb",
  battery:    "/models/Battery.glb",
  led:        "/models/LED.glb",
  resistor:   "/models/Resistor.glb",
  switch:     "/models/Push_Button_Switch.glb",
};

function createLoader(): GLTFLoader {
  const draco = new DRACOLoader();
  // breadboard.glb uses DRACO compression
  draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");
  draco.setDecoderConfig({ type: "wasm" });
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  return loader;
}

export async function loadAllModels(
  onProgress?: (loaded: number, total: number) => void,
): Promise<ModelCache> {
  const loader = createLoader();
  const total  = 5;
  let loaded   = 0;

  const load = (url: string): Promise<any> =>
    new Promise((resolve, reject) =>
      loader.load(
        url,
        (gltf) => { loaded++; onProgress?.(loaded, total); resolve(gltf); },
        undefined,
        () => reject(new Error(`404: ${url} — check file exists in public/models/ with exact same filename and casing`)),
      )
    );

  const [breadboard, battery, led, resistor, sw] = await Promise.all([
    load(URLS.breadboard),
    load(URLS.battery),
    load(URLS.led),
    load(URLS.resistor),
    load(URLS.switch),
  ]);

  return { breadboard, battery, led, resistor, switch: sw } as ModelCache;
}