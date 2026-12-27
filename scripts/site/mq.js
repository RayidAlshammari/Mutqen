/* Glue between the designer's scripts (engine.js, home.js) and the Next.js app.
   The designer's app.js (hash routes, sample data) is not used: Next.js renders the pages. */
gsap.registerPlugin(ScrollTrigger);
/* home.js calls go() for the request box; the app navigates. */
const go = (h) => window.dispatchEvent(new CustomEvent("mq:go", { detail: h }));
window.MQ = {
  /* moving backgrounds on every canvas[data-gl] in the page (footer included) */
  lights() {
    setLights();
  },
  repaint() {
    lights.forEach((l) => paint(l, 3));
  },
  home() {
    setLights();
    const leave = initHome();
    ScrollTrigger.refresh();
    return leave;
  },
  tick() {
    if (!calm)
      gsap.fromTo(
        ".logo .tick",
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 0.7, delay: 0.3, ease: "power2.inOut" },
      );
  },
};
window.dispatchEvent(new Event("mq:ready"));
