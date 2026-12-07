document.addEventListener("DOMContentLoaded", () => {
  initJeeToast();
  initScentPyramidObserver();
});

// 1. نظام الإشعارات العائمة الفاخر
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

// 2. فتح وقفل القائمة الجانبية (Drawer) وتحويل الـ 3 شرط لـ X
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

// 3. مراقب السكرول للأنيميشن الثلاثي للهرم العطري (الافتتاحية -> القلب -> القاعدة) + بار النسب
window.triggerScentAnimations = () => {
  const stages = document.querySelectorAll(".scent-stage");
  const bars = document.querySelectorAll(".scent-bar-fill");

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
      }
    });
  }, { threshold: 0.15 });

  stages.forEach((el) => {
    el.classList.remove("in-view");
    observer.observe(el);
  });

  const barObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const targetWidth = entry.target.getAttribute("data-width") || "0%";
        entry.target.style.width = targetWidth;
      }
    });
  }, { threshold: 0.2 });

  bars.forEach((bar) => {
    bar.style.width = "0%";
    barObserver.observe(bar);
  });
};

function initScentPyramidObserver() {
  window.triggerScentAnimations();
}
