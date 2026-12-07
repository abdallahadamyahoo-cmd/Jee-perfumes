document.addEventListener("DOMContentLoaded", () => {
  initJeeToast();
  initScentPyramidObserver();
});

function initJeeToast() {
  const toast = document.createElement("div");
  toast.className = "jee-toast";
  document.body.appendChild(toast);

  let timer;
  window.showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove("show"), 3000);
  };
  window.alert = (msg) => window.showToast(msg);
}

window.toggleDrawer = () => {
  const btn = document.getElementById("hamburgerBtn");
  const drawer = document.getElementById("sideDrawer");
  const backdrop = document.getElementById("sideDrawerBackdrop");
  if (!btn || !drawer || !backdrop) return;

  const isRTL = document.documentElement.dir === "rtl";
  drawer.classList.toggle("right-0", isRTL);
  drawer.classList.toggle("left-0", !isRTL);

  const willOpen = drawer.classList.contains("is-closed");
  btn.classList.toggle("is-open", willOpen);
  drawer.classList.toggle("is-closed", !willOpen);
  drawer.classList.toggle("is-open", willOpen);
  backdrop.classList.toggle("hidden", !willOpen);
};

window.triggerScentAnimations = () => {
  const track = document.getElementById("pyramidScrollTrack");
  const cardTop = document.getElementById("stageCardTop");
  const cardHeart = document.getElementById("stageCardHeart");
  const cardBase = document.getElementById("stageCardBase");
  const progressBar = document.getElementById("pyramidScrollProgress");
  const stepLabel = document.getElementById("pyramidStepLabel");
  const dots = [
    document.getElementById("dotStage1"),
    document.getElementById("dotStage2"),
    document.getElementById("dotStage3")
  ];

  if (!track || !cardTop || !cardHeart || !cardBase) return;

  function updatePyramidOnScroll() {
    if (document.getElementById("perfumeDetailView")?.classList.contains("hidden")) return;

    const rect = track.getBoundingClientRect();
    const scrollableDistance = track.offsetHeight - window.innerHeight;
    if (scrollableDistance <= 0) return;

    const rawProgress = -rect.top / scrollableDistance;
    const p = Math.max(0, Math.min(1, rawProgress));

    if (progressBar) progressBar.style.width = `${p * 100}%`;

    if (p < 0.36) {
      const local = p / 0.36;
      setStageState(cardTop, 1, 0, 1);
      setStageState(cardHeart, 0, 60 * (1 - local), 0.92);
      setStageState(cardBase, 0, 90, 0.88);
      updateDots(0, "01 / 03 • الافتتاحية (Top Notes)");
    } else if (p < 0.72) {
      const local = (p - 0.36) / 0.36;
      setStageState(cardTop, Math.max(0, 1 - local * 2.5), -45 * local, 0.92);
      setStageState(cardHeart, 1, 0, 1);
      setStageState(cardBase, 0, 60 * (1 - local), 0.92);
      updateDots(1, "02 / 03 • قلب العطر (Heart Notes)");
    } else {
      const local = (p - 0.72) / 0.28;
      setStageState(cardTop, 0, -60, 0.88);
      setStageState(cardHeart, Math.max(0, 1 - local * 2.5), -45 * local, 0.92);
      setStageState(cardBase, 1, 0, 1);
      updateDots(2, "03 / 03 • القاعدة والثبات (Base Notes)");

      document.querySelectorAll(".scent-bar-fill").forEach((bar) => {
        const target = parseFloat(bar.getAttribute("data-width")) || 0;
        const current = Math.min(target, Math.round(target * Math.min(1, local * 1.4)));
        bar.style.width = `${current}%`;
      });
    }
  }

  function setStageState(el, opacity, translateY, scale) {
    el.style.opacity = opacity;
    el.style.transform = `translateY(${translateY}px) scale(${scale})`;
    el.classList.toggle("is-active", opacity > 0.6);
  }

  function updateDots(activeIdx, labelText) {
    if (stepLabel) stepLabel.textContent = labelText;
    dots.forEach((d, idx) => d && d.classList.toggle("active", idx === activeIdx));
  }

  window.removeEventListener("scroll", window._jeePyramidScrollHandler);
  window._jeePyramidScrollHandler = updatePyramidOnScroll;
  window.addEventListener("scroll", updatePyramidOnScroll, { passive: true });
  updatePyramidOnScroll();
};

function initScentPyramidObserver() {
  window.triggerScentAnimations();
}
