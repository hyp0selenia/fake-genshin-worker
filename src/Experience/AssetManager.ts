import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import dracoDecoder from "three/examples/jsm/libs/draco/gltf/draco_decoder.js?url";
import dracoWrapper from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import { resources } from "./resources";

export default class AssetManager {
  items: Record<string, GLTF | THREE.Texture> = {};
  ready: Promise<void>;
  private loaded = 0;

  constructor() {
    const manager = new THREE.LoadingManager();
    const decoders: Record<string, string> = {
      "draco_decoder.js": dracoDecoder,
      "draco_wasm_wrapper.js": dracoWrapper,
      "draco_decoder.wasm": dracoWasm,
    };
    manager.setURLModifier((url) => decoders[url] ?? url);
    const draco = new DRACOLoader(manager);
    const gltf = new GLTFLoader(manager).setDRACOLoader(draco);
    const textures = new THREE.TextureLoader(manager);

    this.ready = Promise.allSettled(resources.map(async (resource) => {
      const asset = resource.type === "gltfModel"
        ? await gltf.loadAsync(resource.path)
        : await textures.loadAsync(resource.path);
      this.items[resource.name] = asset;
      this.loaded++;
    })).then((results) => {
      draco.dispose();
      const failure = results.find((result) => result.status === "rejected");
      if (failure?.status === "rejected") throw failure.reason;
    });
  }

  get loadProgress() {
    return this.loaded / resources.length;
  }
}
