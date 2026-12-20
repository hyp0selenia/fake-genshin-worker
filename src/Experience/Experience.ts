import * as kokomi from "kokomi.js";
import * as THREE from "three";
import type { GUI } from "lil-gui";

import World from "./World/World";

import Debug from "./Debug";

import Postprocessing from "./Postprocessing";

import AssetManager from "./AssetManager";

export default class Experience extends kokomi.Base {
  world: World;
  debug: Debug;
  post: Postprocessing;
  am: AssetManager;
  constructor(sel = "#sketch", Gui?: typeof GUI) {
    super(sel, {
      gl: { antialias: false },
    });

    (window as any).experience = this;

    this.debug = new Debug(Gui);

    kokomi.enableShadow(this.renderer);

    // 新版three.js的颜色、光照与旧版不兼容，要手动调整
    THREE.ColorManagement.enabled = false;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.useLegacyLights = true;

    this.am = new AssetManager();

    // this.camera.position.set(0, 0, 1);
    this.camera.position.set(0, 0, 0);
    const camera = this.camera as THREE.PerspectiveCamera;
    camera.fov = 45;
    camera.near = 50;
    camera.far = 100000;
    camera.rotation.x = THREE.MathUtils.degToRad(5.5);
    camera.updateProjectionMatrix();

    // Keep canvas and postprocessing targets at the same landscape resolution.
    this.resizer.disable();
    this.resize();
    window.addEventListener("resize", () => this.resize());

    this.world = new World(this);

    this.post = new Postprocessing(this);

    this.world.on("blur-behind", () => {
      this.post.blurBehind();
    });

    this.world.on("bloom-in", () => {
      this.post.bloomTransitionIn();
    });
  }

  private resize() {
    const { clientWidth, clientHeight } = document.documentElement;
    const width = Math.max(clientWidth, clientHeight);
    const height = Math.min(clientWidth, clientHeight);
    const pixelRatio = Math.min(1.5, window.devicePixelRatio);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height);
    (this.camera as THREE.PerspectiveCamera).aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.composer?.setSize(width, height);
    if (this.world?.sp) {
      this.world.sp.material.uniforms.uPixelRatio.value = pixelRatio;
    }
  }

  render() {
    // Avoid rendering an empty scene while the loading screen covers it.
    if (this.world?.fc) super.render();
  }
}
