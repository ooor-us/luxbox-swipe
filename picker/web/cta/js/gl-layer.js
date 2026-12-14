/* Shared WebGL runner for the tier CTAs whose material is a shader (Sapphire, Emerald).
   CTA.gl.run(cta, canvas, ctx, { frag, texture, start }) draws `frag` over the whole canvas every
   frame until the CTA remounts. The fragment shader gets:
     varying vec2 vUv       0..1 across the pill, y up
     uniform float uTime    seconds, following the lab's slow-mo
     uniform float uP       swipe progress, 0 -> 1
     uniform sampler2D uTex the optional texture (uploaded flipped, so uv (0,0) is bottom left)
   Returns false when it can't run (no WebGL, a shader error, or a page opened from disk that can't
   hand the texture to WebGL); the canvas is then removed and the still layers under it show.
   The canvas fades in (class is-live) once the first frame is drawn. canvas.drawAt(t) renders a
   given moment, handy for reviewing frames. */
(function () {
  'use strict';

  const VERT = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('CTA shader:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  function run(cta, canvas, ctx, { frag, texture = null, start = 7 } = {}) {
    if (!canvas) return false;
    const gl = canvas.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
    });
    const vs = gl && compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = gl && compile(gl, gl.FRAGMENT_SHADER, frag);
    if (!gl || !vs || !fs) { canvas.remove(); return false; }
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return false; }
    gl.useProgram(prog);

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);   // web-home perf: 1.5 (was 2)
    canvas.width = Math.round(canvas.offsetWidth * dpr) || Math.round(351 * dpr);
    canvas.height = Math.round(canvas.offsetHeight * dpr) || Math.round(60 * dpr);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uP = gl.getUniformLocation(prog, 'uP');

    let alive = true;
    let raf = 0;
    let last = 0;
    let time = start;                   // start mid-motion rather than at a symmetric moment

    const draw = (t) => {
      const p = parseFloat(cta.style.getPropertyValue('--p')) || 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uP, Math.min(Math.max(p, 0), 1));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const frame = (now) => {
      if (!alive) return;
      // web-home perf: 30 fps, and nothing while the page is scrolled away (window.CTA_PAUSED)
      if (window.CTA_PAUSED || cta.dataset.on === '0' || (last && now - last < 30)) { raf = requestAnimationFrame(frame); return; }
      const dt = last ? Math.min(now - last, 100) : 16;
      last = now;
      time += (dt / 1000) * ctx.speed;  // follows the lab's slow-mo
      draw(time);
      raf = requestAnimationFrame(frame);
    };
    const begin = () => {
      if (!alive) return;
      draw(time);
      canvas.classList.add('is-live');
      canvas.drawAt = draw;
      raf = requestAnimationFrame(frame);
    };

    if (texture) {
      const img = new Image();
      img.onload = () => {
        if (!alive) return;
        try {
          gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        } catch (e) {                   // a page opened from disk can't hand the image to WebGL
          canvas.remove();
          return;
        }
        begin();
      };
      img.src = texture;
    } else {
      begin();
    }

    ctx.onCleanup(() => {
      alive = false;
      cancelAnimationFrame(raf);
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    });
    return true;
  }

  window.CTA.gl = { run };
})();
