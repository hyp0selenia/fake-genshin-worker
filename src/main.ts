import "./style.css";

const app = document.querySelector<HTMLElement>("#app")!;

function adaptMobileDOM() {
  const { clientWidth: width, clientHeight: height } = document.documentElement;
  const portrait = height >= width;
  app.style.width = `${portrait ? height : width}px`;
  app.style.height = `${portrait ? width : height}px`;
  app.style.transform = portrait ? "rotate(90deg)" : "none";
  app.style.transformOrigin = portrait ? `${width / 2}px center` : "center";
}

adaptMobileDOM();
window.addEventListener("resize", adaptMobileDOM);

// Give the static loading screen a chance to paint before initializing WebGL.
const firstPaint = new Promise<void>((resolve) => {
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
});

firstPaint.then(() => Promise.all([
  import("./Experience/Experience"),
  window.location.hash === "#debug" ? import("lil-gui") : Promise.resolve(null),
]))
  .then(([{ default: Experience }, debug]) => new Experience("#sketch", debug?.GUI).world.ready)
  .catch((error: unknown) => {
    console.error(error);
    document.querySelector(".loader-progress")?.setAttribute("aria-label", "加载失败");
    const message = document.createElement("p");
    message.textContent = "加载失败，请刷新页面重试。";
    document.querySelector(".loader-progress")?.after(message);
  });
