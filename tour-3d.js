// Each room is a 25 x 31 relief mesh in photo coordinates, not a measured floor plan.
window.createCabinetView = (canvas) => {
  const grids = [
  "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"
];
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
  if (!gl) throw new Error("WebGL indisponible");

  const program = gl.createProgram();
  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
    gl.deleteShader(part);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec3 point;
    uniform vec2 camera;
    uniform float advance;
    uniform vec2 framing;
    varying vec2 uv;
    void main() {
      uv = point.xy;
      vec2 xy = (uv - 0.5) * vec2(2., -2.);
      // Back-project the original photo before translating the camera.
      float z = 1. / (1. + point.z * 0.45);
      gl_Position = vec4((xy * z + camera) * framing, 0., z - advance);
    }
  `);
  shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform sampler2D photo;
    uniform float opacity;
    varying vec2 uv;
    void main() { gl_FragColor = vec4(texture2D(photo, uv).rgb, opacity); }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const camera = gl.getUniformLocation(program, "camera");
  const framing = gl.getUniformLocation(program, "framing");
  const point = gl.getAttribLocation(program, "point");
  const advance = gl.getUniformLocation(program, "advance");
  const opacity = gl.getUniformLocation(program, "opacity");
  gl.enableVertexAttribArray(point);

  const indices = [];
  for (let y = 0; y < 30; y++) {
    for (let x = 0; x < 24; x++) {
      const i = y * 25 + x;
      indices.push(i, i + 1, i + 25, i + 25, i + 1, i + 26);
    }
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  // Higgsfield depth-grid analysis: forward distance, lateral shift and lift.
  const paths = [
    [0.136, -0.079, 0.020],
    [0.142, 0, -0.001],
    [0.144, -0.084, 0.012],
    [0.151, -0.013, 0.017],
    [0.150, -0.013, 0.009],
  ];
  // Reuse two GPU slots so a change of room never needs a full-screen snapshot.
  const slots = [0, 1].map(() => ({
    buffer: gl.createBuffer(), texture: gl.createTexture(),
  }));
  function upload(slot, room, photo) {
    if (slot.room === room) return;
    const depths = atob(grids[room]);
    const vertices = new Float32Array(depths.length * 3);
    for (let i = 0; i < depths.length; i++) {
      vertices.set([(i % 25) / 24, Math.floor(i / 25) / 30, depths.charCodeAt(i) / 255], i * 3);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, slot.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, slot.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
    slot.room = room;
  }

  let x = 0, y = 0, zoom = 1.1, drag, frame, current, previous;
  let motion, distance = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = t => t * t * (3 - 2 * t);
  const panel = canvas.parentElement;
  const buttons = panel.querySelectorAll("[data-zoom]");
  const clamp = (v, max) => Math.min(max, Math.max(-max, v));
  function draw(now) {
    frame = null;
    if (!current || !canvas.clientWidth) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(canvas.clientWidth * density);
    const h = Math.round(canvas.clientHeight * density);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ratio = w / h / 0.8;
    x = clamp(x, (1 - 1 / (zoom * Math.max(1, 1 / ratio))) / 1.45);
    y = clamp(y, (1 - 1 / (zoom * Math.max(1, ratio))) / 1.45);
    gl.viewport(0, 0, w, h);
    function paint(slot, travel, panX, panY, scale, alpha) {
      const [stride, shift, rise] = paths[slot.room];
      const sx = scale * Math.max(1, 1 / ratio);
      const sy = scale * Math.max(1, ratio);
      const z = stride * travel;
      // Keep the entire viewport inside the photo, even at the widest zoom.
      const limit = size => (1 - 1 / size) / 1.45 + z / size;
      gl.bindTexture(gl.TEXTURE_2D, slot.texture);
      gl.bindBuffer(gl.ARRAY_BUFFER, slot.buffer);
      gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 0, 0);
      gl.uniform2f(camera, clamp(panX + shift * travel, limit(sx)),
        clamp(panY + rise * travel, limit(sy)));
      gl.uniform1f(advance, z);
      gl.uniform1f(opacity, alpha);
      gl.uniform2f(framing, sx, sy);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    }
    let alpha = 1;
    if (motion) {
      const t = Math.min(1, Math.max(0, (now - motion.start) / motion.duration));
      if (previous) {
        const progress = ease(t);
        alpha = ease(Math.min(1, Math.max(0, (t - 0.32) / 0.36)));
        if (alpha < 1) {
          const step = previous.distance + (1 - previous.distance) * progress;
          paint(previous.slot, step, previous.x, previous.y, previous.zoom, 1);
        }
        // Enter the next room wide, continuing the same forward movement.
        zoom = 1 + 0.1 * progress;
        distance = 0.22 * progress;
      } else {
        distance = motion.from + (0.62 - motion.from) * ease(t);
      }
      if (t < 1) queue();
      else {
        const done = motion.done;
        previous = motion = null;
        done?.();
      }
    }
    if (alpha > 0) {
      if (alpha < 1) gl.enable(gl.BLEND);
      paint(current, distance, x, y, zoom, alpha);
      gl.disable(gl.BLEND);
    }
    buttons[0].disabled = zoom <= 1;
    buttons[1].disabled = zoom >= 1.8;
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function stop() {
    previous = motion = null;
    queue();
  }
  function reset() {
    stop();
    distance = 0;
    x = y = 0;
    zoom = 1.1;
    queue();
  }
  const resize = new ResizeObserver(queue);
  resize.observe(canvas);
  panel.querySelector("#depth-reset").onclick = reset;
  buttons.forEach(button => button.onclick = () => {
    stop();
    zoom = Math.min(1.8, Math.max(1, zoom + Number(button.dataset.zoom) * 0.2));
    queue();
  });
  canvas.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    stop();
    canvas.setPointerCapture(event.pointerId);
    drag = { startX: event.clientX, startY: event.clientY, x, y };
  };
  canvas.onlostpointercapture = () => { drag = null; };
  canvas.onpointermove = event => {
    if (!drag || !event.isPrimary) return;
    x = drag.x + (event.clientX - drag.startX) / canvas.clientWidth / zoom;
    y = drag.y - (event.clientY - drag.startY) / canvas.clientHeight / zoom;
    queue();
  };
  canvas.onkeydown = event => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
    event.preventDefault();
    stop();
    if (event.key === "Home") return reset();
    if (event.key === "ArrowLeft") x += 0.04;
    if (event.key === "ArrowRight") x -= 0.04;
    if (event.key === "ArrowUp") y -= 0.04;
    if (event.key === "ArrowDown") y += 0.04;
    queue();
  };
  return {
    stop,
    show(room, photo, animate, done) {
      const next = slots.find(slot => slot !== current);
      upload(next, room, photo);
      const transition = animate && current && current.room !== room && !reduce.matches;
      const origin = { slot: current, distance, x, y, zoom };
      reset();
      current = next;
      if (transition) {
        previous = origin;
        motion = { start: performance.now(), duration: 1550, done };
      } else done?.();
    },
    walk(done) {
      if (reduce.matches) return;
      previous = null;
      motion = { start: performance.now(), duration: 3600, from: distance, done };
      queue();
    },
  };
};
