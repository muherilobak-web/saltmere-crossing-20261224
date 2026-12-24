// Keyboard and mouse: movement keys, zoom wheel and click-to-mark waypoint.
export const keys = new Set();
export const mouse = { x: 640, y: 400, down: false };

export function attachInput(canvas, handlers) {
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(k)) e.preventDefault();
    if (!e.repeat) handlers.onKey(k, e);
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener("mousedown", (e) => {
    mouse.down = true;
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    handlers.onClick(x, y);
  });
  window.addEventListener("mouseup", () => (mouse.down = false));
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      handlers.onZoom(e.deltaY < 0 ? 1 : -1);
    },
    { passive: false }
  );
}

export function moveVector() {
  let x = 0, y = 0;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) y -= 1;
  if (keys.has("s") || keys.has("arrowdown")) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
export function sprintHeld() {
  return keys.has("shift");
}
