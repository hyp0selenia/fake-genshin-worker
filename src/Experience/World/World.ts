import * as kokomi from "kokomi.js";
import * as THREE from "three";
import { Howl } from "howler";
import gsap from "gsap";

import type Experience from "../Experience";

import TestObject from "./TestObject";
import AmbientLightComponent from "./AmbientLightComponent";
import DirectionalLightComponent from "./DirectionalLightComponent";
import PolarLight from "./PolarLight";
import StarParticle from "./StarParticle";
import Column from "./Column";
import GradientBackground from "./GradientBackground";
import BigCloud from "./BigCloud";
import Cloud from "./Cloud";
import HashFog from "./HashFog";
import Road from "./Road";
import ForwardCamera from "./ForwardCamera";

export default class World extends kokomi.Component {
  declare base: Experience;
  testObject: TestObject | null;
  alc!: AmbientLightComponent | null;
  dlc!: DirectionalLightComponent | null;
  pl!: PolarLight | null;
  sp!: StarParticle | null;
  co!: Column | null;
  gb!: GradientBackground | null;
  bc!: BigCloud | null;
  cl!: Cloud | null;
  hf!: HashFog | null;
  ro!: Road | null;
  fc!: ForwardCamera | null;
  bgm!: Howl;
  ready: Promise<void>;
  private clickSound!: Howl;
  private doorComeoutSound!: Howl;
  private enterSound!: Howl;
  private progressbar = document.querySelector<HTMLProgressElement>(".loader-progress")!;
  constructor(base: Experience) {
    super(base);

    this.testObject = null;

    this.ready = this.base.am.ready.then(async () => {
      this.base.scene.fog = new THREE.Fog(0x389af2, 5000, 10000);

      this.gb = new GradientBackground(this.base);
      this.gb.addExisting();
      this.alc = new AmbientLightComponent(this.base);
      this.alc.addExisting();
      this.dlc = new DirectionalLightComponent(this.base);
      this.dlc.addExisting();
      this.co = new Column(this.base);
      this.co.addExisting();
      this.bc = new BigCloud(this.base);
      this.bc.addExisting();
      this.cl = new Cloud(this.base);
      this.cl.addExisting();
      this.pl = new PolarLight(this.base);
      this.pl.addExisting();
      this.sp = new StarParticle(this.base);
      this.sp.addExisting();
      this.hf = new HashFog(this.base);
      this.hf.addExisting();
      this.ro = new Road(this.base);
      this.ro.addExisting();
      this.fc = new ForwardCamera(this.base);
      this.fc.addExisting();

      // Let the scene render once behind the loader before exposing it.
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

      document.querySelector(".loader-screen")?.classList.add("hollow");

      this.bgm = new Howl({ src: "Genshin/BGM.mp3", loop: true });
      this.clickSound = new Howl({ src: "Genshin/Genshin Impact [Duang].mp3" });
      this.doorComeoutSound = new Howl({ src: "Genshin/Genshin Impact [DoorComeout].mp3" });
      this.enterSound = new Howl({ src: "Genshin/Genshin Impact [DoorThrough].mp3" });
      this.bgm.play();

      document.querySelector(".menu")?.classList.remove("hidden");

      document.querySelector(".btn-click-me")?.addEventListener("click", () => {
        this.clickSound.play();
        this.createDoor();
      }, { once: true });
    });
  }
  update(): void {
    if (this.progressbar.value === 100) return;
    const progress = this.base.am.loadProgress * 100;
    if (this.progressbar.value !== progress) this.progressbar.value = progress;
  }
  // 创建门
  createDoor() {
    document.querySelector(".menu")?.classList.add("pointer-events-none");
    document.querySelector(".menu-content")?.classList.add("hollow");
    this.ro?.activateCreateDoor();
    this.ro?.on("stop-camera", () => {
      this.fc?.stop();
    });
    this.ro?.on("door-comeout", () => {
      this.doorComeoutSound.play();
    });
    this.ro?.on("door-created", () => {
      const enterEl = document.querySelector(".enter");
      enterEl?.classList.remove("hidden");
      enterEl?.addEventListener("click", () => {
        this.enterSound.play();
        this.enter();
      }, { once: true });
      this.emit("blur-behind");
    });
  }
  // 进入游戏
  async enter() {
    const enterEl = document.querySelector(".enter");
    enterEl?.classList.add("hollow");
    this.ro?.openDoor();
    this.fc?.diveIn();
    this.emit("bloom-in");

    this.bgm.fade(1, 0, 2000);

    await kokomi.sleep(2000);

    this.startGame();
  }
  // 进游戏后随便做做啥
  async startGame() {
    console.log("原神，启动！");

    // 卡半岩，诶嘿
    document.querySelector(".loading-element")?.classList.remove("hollow");
    // The opaque loading overlay now covers the 3D world.
    this.base.renderer.setAnimationLoop(null);
    this.bgm.stop();
    gsap.to(".loading-element .loading-element-wrapper", {
      "--loading-element-progress": "94.4%",
      duration: 5,
    });

    await kokomi.sleep(10000);

    const toast = document.querySelector<HTMLElement>(".loading-toast")!;
    toast.textContent = "欸嘿，卡半岩了";
    await gsap.timeline()
      .fromTo(toast, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.2 })
      .to(toast, { opacity: 0, y: 8, duration: 0.2 }, "+=2");

    window.location.href = "https://ys.mihoyo.com/cloud";
  }
}
