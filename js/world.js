/* Arjun's Digital Universe — optional 3D world (Three.js r128 via CDN, loaded only on entry). */
(function () {
  'use strict';

  var THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  var AUDIO_URL = 'assets/audio/ambient.mp3'; // optional: only used if the file exists
  var coarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 760;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var instance = null, threePromise = null;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function loadThree() {
    if (window.THREE) return Promise.resolve();
    if (threePromise) return threePromise;
    threePromise = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = THREE_URL; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = function () { window.THREE ? res() : rej(new Error('Three.js missing')); };
      s.onerror = function () { threePromise = null; rej(new Error('Three.js failed to load')); };
      document.head.appendChild(s);
    });
    return threePromise;
  }

  function getData() {
    var D = window.PORTFOLIO_DATA || { socials: [], projects: [], skills: [] };
    return {
      socials: D.socials,
      projects: D.projects.filter(function (p) { return p.live && p.repo; }),
      skills: D.skills,
      email: 'sharmaarjun4955@gmail.com'
    };
  }

  /* ---------- Launch buttons ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-world-open]'), function (b) {
    b.addEventListener('click', function () { if (!instance) instance = createWorld(b); });
  });

  /* ======================================================
     World instance
     ====================================================== */
  function createWorld(opener) {
    var data = getData();
    var listeners = [];
    function on(t, ev, fn, opt) { t.addEventListener(ev, fn, opt); listeners.push([t, ev, fn, opt]); }

    /* ----- DOM ----- */
    var root = document.createElement('div');
    root.className = 'w3d' + (coarse ? ' w3d--touch' : '');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'w3d-title');
    root.innerHTML =
      '<canvas class="w3d__canvas" id="w3d-canvas" tabindex="-1" aria-label="Interactive 3D world. Use the Islands menu for keyboard navigation."></canvas>' +
      '<div class="w3d__welcome" id="w3d-welcome"><div class="w3d__card">' +
      '<p class="w3d__eyebrow">Interactive 3D experience</p>' +
      '<h2 id="w3d-title">Arjun’s Digital Universe</h2>' +
      '<p class="w3d__lead">Explore five floating islands: profile, projects, skills, achievements and contact. Everything shown comes from my resume and project list.</p>' +
      '<ul class="w3d__keys">' +
      (coarse
        ? '<li><b>Move</b> — left joystick</li><li><b>Look</b> — drag the screen</li><li><b>Jump</b> — Jump button</li><li><b>Interact</b> — tap an object or the prompt</li><li><b>Fly</b> — Fly button</li><li><b>Travel</b> — Islands menu</li>'
        : '<li><b>Move</b> — <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows</li><li><b>Look</b> — drag mouse, wheel zooms</li><li><b>Jump</b> — <kbd>Space</kbd></li><li><b>Interact</b> — <kbd>E</kbd> or click</li><li><b>Fly mode</b> — <kbd>F</kbd> (Space up, Shift down)</li><li><b>Teleport</b> — <kbd>1</kbd>–<kbd>5</kbd> · reset view <kbd>R</kbd></li>') +
      '</ul>' +
      '<div class="w3d__row"><label for="w3d-q0">Graphics quality</label><select id="w3d-q0" data-quality><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>' +
      '<div class="w3d__actions"><button class="w3d__btn w3d__btn--primary" id="w3d-start" disabled>Loading 3D engine…</button><button class="w3d__btn" id="w3d-leave">Back to portfolio</button></div>' +
      '<p class="w3d__status" id="w3d-status" role="status"></p><div id="w3d-plain" class="w3d__plain" hidden></div>' +
      '</div></div>' +
      '<div class="w3d__hud" id="w3d-hud" hidden>' +
      '<div class="w3d__loc"><small>Current location</small><strong id="w3d-loc">Profile Island</strong><span id="w3d-disc"></span></div>' +
      '<div class="w3d__top"><button class="w3d__btn" id="w3d-menu-btn" aria-expanded="false" aria-controls="w3d-menu">Islands</button><button class="w3d__btn" id="w3d-set-btn" aria-expanded="false" aria-controls="w3d-settings">Settings</button><button class="w3d__btn" id="w3d-exit">Exit World</button></div>' +
      '<canvas class="w3d__map" id="w3d-map" width="160" height="160" role="img" aria-label="Mini-map of the five islands and your position"></canvas>' +
      '<button class="w3d__prompt" id="w3d-prompt" hidden></button>' +
      '<div class="w3d__toast" id="w3d-toast" role="status" aria-live="polite"></div>' +
      '<nav class="w3d__menu" id="w3d-menu" aria-label="Island navigation" hidden><h3>Teleport to</h3><ul id="w3d-menu-list"></ul><button class="w3d__btn" id="w3d-cam-reset" style="width:100%">Reset camera</button></nav>' +
      '<div class="w3d__settings" id="w3d-settings" role="group" aria-label="Settings" hidden><h3>Settings</h3>' +
      '<label for="w3d-q1">Graphics quality<select id="w3d-q1" data-quality><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>' +
      '<label for="w3d-time">Time of day<select id="w3d-time"><option value="auto">Auto cycle</option><option value="day">Day</option><option value="night">Night</option></select></label>' +
      '<label for="w3d-fly">Fly mode<input type="checkbox" id="w3d-fly"></label>' +
      '<label for="w3d-snd">Ambient sound<input type="checkbox" id="w3d-snd" disabled></label><p class="w3d__note" id="w3d-snd-note">Checking for an optional audio file…</p>' +
      '<div class="w3d__stack"><button class="w3d__btn" id="w3d-reset-explore">Reset exploration</button></div></div>' +
      '<aside class="w3d__panel" id="w3d-panel" hidden role="region" aria-label="Details"><button class="w3d__close" id="w3d-panel-x" aria-label="Close panel">×</button><div id="w3d-panel-body"></div></aside>' +
      (coarse ? '<div class="w3d__touch"><div class="w3d__joy" id="w3d-joy" aria-hidden="true"><i id="w3d-knob"></i></div><div class="w3d__tbtns"><button class="w3d__btn" id="w3d-t-fly" aria-pressed="false">Fly</button><button class="w3d__btn" id="w3d-t-down" hidden>Down</button><button class="w3d__btn w3d__btn--primary" id="w3d-t-jump">Jump</button></div></div>' : '') +
      '</div>';

    var prevOverflow = document.body.style.overflow;
    var inertEls = Array.prototype.slice.call(document.querySelectorAll('body > header, body > main, body > footer, body > .skip'));
    inertEls.forEach(function (el) { el.setAttribute('inert', ''); });
    document.body.appendChild(root);
    document.body.style.overflow = 'hidden';

    function $(id) { return root.querySelector('#' + id); }
    var canvas = $('w3d-canvas'), welcome = $('w3d-welcome'), hud = $('w3d-hud'), startBtn = $('w3d-start'), statusEl = $('w3d-status');
    var panel = $('w3d-panel'), panelBody = $('w3d-panel-body'), menu = $('w3d-menu'), settings = $('w3d-settings');
    var promptBtn = $('w3d-prompt'), toastEl = $('w3d-toast'), mapCv = $('w3d-map');
    var qualitySelects = Array.prototype.slice.call(root.querySelectorAll('[data-quality]'));
    var quality = (coarse || reduce) ? 'low' : 'medium';
    qualitySelects.forEach(function (s) { s.value = quality; });
    startBtn.focus();

    var started = false, destroyed = false, ready = false, panelOpen = false;
    var raf = 0, THREE = null, three = null;

    /* ----- shared UI helpers ----- */
    var toastTimer = 0;
    function toast(msg) {
      toastEl.textContent = msg; toastEl.classList.add('on');
      clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
    }
    function showFallback(msg) {
      statusEl.textContent = msg;
      startBtn.textContent = '3D unavailable'; startBtn.disabled = true;
      var plain = $('w3d-plain'); plain.hidden = false;
      plain.innerHTML = 'You can still explore everything in the normal portfolio: <a href="#about">About</a>, <a href="#projects">Projects</a>, <a href="#skills">Skills</a>, <a href="#education">Education &amp; achievements</a> and <a href="#contact">Contact</a>.';
      Array.prototype.forEach.call(plain.querySelectorAll('a'), function (a) { a.addEventListener('click', destroy); });
    }

    /* ----- leave ----- */
    function destroy() {
      if (destroyed) return; destroyed = true;
      cancelAnimationFrame(raf);
      if (three) three.dispose();
      listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
      listeners.length = 0;
      clearTimeout(toastTimer);
      if (root.parentNode) root.parentNode.removeChild(root);
      inertEls.forEach(function (el) { el.removeAttribute('inert'); });
      document.body.style.overflow = prevOverflow;
      instance = null;
      if (opener && opener.focus) opener.focus();
    }
    $('w3d-leave').addEventListener('click', destroy);
    $('w3d-exit').addEventListener('click', destroy);

    /* ----- load engine ----- */
    loadThree().then(function () {
      if (destroyed) return;
      THREE = window.THREE;
      try { three = initWorld(); } catch (e) { three = null; showFallback('Your browser could not start WebGL, so the 3D world is unavailable.'); return; }
      if (!three) return;
      ready = true;
      startBtn.disabled = false; startBtn.textContent = 'Start Exploring';
    }).catch(function () {
      if (!destroyed) showFallback('The 3D engine could not be loaded (check your internet connection).');
    });

    /* ======================================================
       3D scene
       ====================================================== */
    function initWorld() {
      var probe = document.createElement('canvas');
      if (!(probe.getContext('webgl') || probe.getContext('experimental-webgl'))) { showFallback('WebGL is not available in this browser, so the 3D world is unavailable.'); return null; }

      var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !coarse, powerPreference: 'high-performance' });
      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(60, 1, 0.5, 900);
      var V3 = THREE.Vector3;
      var Q = {
        low: { pr: 1, shadow: 0, stars: 300, clouds: 10, wind: 60, water: false },
        medium: { pr: Math.min(window.devicePixelRatio || 1, 1.5), shadow: 1024, stars: 900, clouds: 24, wind: 150, water: true },
        high: { pr: Math.min(window.devicePixelRatio || 1, 2), shadow: 2048, stars: 1800, clouds: 40, wind: 300, water: true }
      };
      var CO = { o: 0xFF6B00, o2: 0xFF9E44, bg: 0x111318 };
      var glow = [];       // {m, base}
      var hotMats = [];    // materials of hovered interactable
      var colliders = [];  // {x,z,r,top}
      var inters = [], pick = [];
      var bobbers = [], spinners = [], pulsers = [];
      var d = 1; // daylight 0..1

      /* ---- sky ---- */
      var NIGHT_TOP = new THREE.Color(0x07080c), NIGHT_BOT = new THREE.Color(0x1d140e), DAY_TOP = new THREE.Color(0x4d5f8a), DAY_BOT = new THREE.Color(0xffb06b), DUSK = new THREE.Color(0xff6b00);
      var CLOUD_NIGHT = new THREE.Color(0x2a2e3a), CLOUD_DAY = new THREE.Color(0xffe0c4);
      var skyMat = new THREE.ShaderMaterial({
        uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'uniform vec3 top;uniform vec3 bot;varying vec3 vP;void main(){float h=clamp(vP.y*1.4+0.1,0.0,1.0);gl_FragColor=vec4(mix(bot,top,pow(h,0.7)),1.0);}',
        side: THREE.BackSide, depthWrite: false, fog: false
      });
      var sky = new THREE.Mesh(new THREE.SphereGeometry(450, 16, 10), skyMat);
      sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
      scene.fog = new THREE.Fog(0x888888, 70, 360);

      /* ---- lights ---- */
      var hemi = new THREE.HemisphereLight(0xffd9b0, 0x1a1d26, 0.6); scene.add(hemi);
      var sun = new THREE.DirectionalLight(0xffffff, 1);
      sun.shadow.camera.left = -45; sun.shadow.camera.right = 45; sun.shadow.camera.top = 45; sun.shadow.camera.bottom = -45; sun.shadow.camera.near = 1; sun.shadow.camera.far = 220;
      sun.shadow.bias = -0.0008;
      scene.add(sun); scene.add(sun.target);

      /* ---- materials & helpers ---- */
      var matTop = new THREE.MeshStandardMaterial({ color: 0x232938, roughness: 0.9, metalness: 0.05, flatShading: true });
      var matRock = new THREE.MeshStandardMaterial({ color: 0x2c303d, roughness: 1, flatShading: true });
      var matDark = new THREE.MeshStandardMaterial({ color: 0x1b1e28, roughness: 0.7, metalness: 0.3, flatShading: true });
      function glowMat(color, ei) {
        var m = new THREE.MeshStandardMaterial({ color: 0x1a1208, emissive: color, emissiveIntensity: ei, roughness: 0.5, metalness: 0.2, flatShading: true });
        glow.push({ m: m, base: ei }); return m;
      }
      var matGlow = glowMat(CO.o, 1.1), matGlow2 = glowMat(CO.o2, 1.0);

      function mesh(geo, mat, x, y, z, shadow) {
        var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
        if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
        scene.add(m); return m;
      }
      function label(text, sub, scale, y) {
        var c = document.createElement('canvas'); c.width = 512; c.height = sub ? 160 : 112;
        var x = c.getContext('2d'), fs = 54;
        x.fillStyle = 'rgba(17,19,24,0.82)'; x.strokeStyle = '#FF6B00'; x.lineWidth = 4;
        x.beginPath(); if (x.roundRect) x.roundRect(4, 4, 504, c.height - 8, 28); else x.rect(4, 4, 504, c.height - 8); x.fill(); x.stroke();
        x.textAlign = 'center'; x.fillStyle = '#fff';
        do { x.font = '700 ' + fs + 'px "Segoe UI",Arial,sans-serif'; fs -= 2; } while (x.measureText(text).width > 460 && fs > 20);
        x.fillText(text, 256, sub ? 70 : 74);
        if (sub) { x.font = '500 30px "Segoe UI",Arial,sans-serif'; x.fillStyle = '#FF9E44'; x.fillText(sub, 256, 124); }
        var tex = new THREE.CanvasTexture(c);
        var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
        s.scale.set(scale, scale * c.height / c.width, 1); s.position.y = y; return s;
      }
      function addLabel(text, sub, scale, x, y, z) { var s = label(text, sub, scale, 0); s.position.set(x, y, z); scene.add(s); return s; }

      /* ---- islands ---- */
      var ISL = [
        { id: 'profile', name: 'Profile Island', x: 0, y: 0, z: 0, r: 15 },
        { id: 'projects', name: 'Project Island', x: 46, y: 3, z: -14, r: 19 },
        { id: 'skills', name: 'Skills Island', x: -44, y: 5, z: -20, r: 17 },
        { id: 'achievements', name: 'Achievement Island', x: 26, y: 2, z: -62, r: 14 },
        { id: 'contact', name: 'Contact Island', x: -28, y: 4, z: -66, r: 14 }
      ];
      var discovered = {}; var beams = {};
      function spawnOf(i) { return new V3(i.x, i.y, i.z + i.r * 0.6); }
      ISL.forEach(function (i) {
        mesh(new THREE.CylinderGeometry(i.r, i.r * 0.96, 0.9, 28), matTop, i.x, i.y - 0.45, i.z);
        var rock = mesh(new THREE.ConeGeometry(i.r * 0.96, i.r * 1.5, 7, 1), matRock, i.x, i.y - 0.9 - i.r * 0.75, i.z); rock.rotation.x = Math.PI; rock.castShadow = false;
        var ring = mesh(new THREE.TorusGeometry(i.r - 0.2, 0.1, 6, 56), matGlow, i.x, i.y + 0.03, i.z, false); ring.rotation.x = Math.PI / 2; pulsers.push(ring);
        var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 46, 8, 1, true), new THREE.MeshBasicMaterial({ color: CO.o, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        beam.position.set(i.x, i.y + 24, i.z); scene.add(beam); beams[i.id] = beam;
        addLabel(i.name, null, 11, i.x, i.y + 13, i.z);
        for (var k = 0; k < 4; k++) { // floating debris
          var a = k * 1.7 + i.x, deb = mesh(new THREE.OctahedronGeometry(0.5 + (k % 2) * 0.4, 0), matRock, i.x + Math.cos(a) * (i.r + 3), i.y - 3 - k, i.z + Math.sin(a) * (i.r + 3), false);
          bobbers.push({ m: deb, y: deb.position.y, p: k * 1.3, a: 0.5 });
        }
      });
      function isl(id) { return ISL.filter(function (i) { return i.id === id; })[0]; }
      function tower(i, lx, lz, w, h) {
        var x = i.x + lx, z = i.z + lz;
        mesh(new THREE.BoxGeometry(w, h, w), matDark, x, i.y + h / 2, z);
        mesh(new THREE.BoxGeometry(w + 0.1, 0.22, w + 0.1), matGlow2, x, i.y + h * 0.6, z, false);
        mesh(new THREE.BoxGeometry(w + 0.1, 0.22, w + 0.1), matGlow, x, i.y + h - 0.2, z, false);
        colliders.push({ x: x, z: z, r: w * 0.75, top: i.y + h });
      }

      /* ---- bridges ---- */
      var bridges = [];
      function addBridge(aId, bId) {
        var a = isl(aId), b = isl(bId), dx = b.x - a.x, dz = b.z - a.z, L = Math.sqrt(dx * dx + dz * dz), nx = dx / L, nz = dz / L;
        var sx = a.x + nx * (a.r - 1), sz = a.z + nz * (a.r - 1), ex = b.x - nx * (b.r - 1), ez = b.z - nz * (b.r - 1);
        var len = Math.sqrt((ex - sx) * (ex - sx) + (ez - sz) * (ez - sz)), dy = b.y - a.y;
        bridges.push({ sx: sx, sz: sz, ex: ex, ez: ez, sy: a.y, ey: b.y, len: len });
        var cx = (sx + ex) / 2, cz = (sz + ez) / 2, cy = (a.y + b.y) / 2 - 0.15;
        var yaw = Math.atan2(ex - sx, ez - sz), pitch = -Math.atan2(dy, len);
        var deck = mesh(new THREE.BoxGeometry(3.4, 0.3, len), matDark, cx, cy, cz); deck.rotation.order = 'YXZ'; deck.rotation.y = yaw; deck.rotation.x = pitch;
        [-1.6, 1.6].forEach(function (off) {
          var rail = mesh(new THREE.BoxGeometry(0.14, 0.14, len), matGlow, 0, 0, 0, false);
          rail.rotation.order = 'YXZ'; rail.rotation.y = yaw; rail.rotation.x = pitch;
          rail.position.set(cx + Math.cos(yaw) * off, cy + 0.3, cz - Math.sin(yaw) * off);
        });
      }
      addBridge('profile', 'projects'); addBridge('profile', 'skills'); addBridge('projects', 'achievements'); addBridge('skills', 'contact'); addBridge('achievements', 'contact');

      function groundAt(x, z) {
        var best = null, i, b, y;
        for (i = 0; i < ISL.length; i++) { var s = ISL[i], dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz <= s.r * s.r) best = best === null ? s.y : Math.max(best, s.y); }
        for (i = 0; i < bridges.length; i++) {
          b = bridges[i]; var vx = x - b.sx, vz = z - b.sz, ux = b.ex - b.sx, uz = b.ez - b.sz, t = (vx * ux + vz * uz) / (b.len * b.len);
          if (t < 0 || t > 1) continue;
          if (Math.abs(vx * uz - vz * ux) / b.len < 1.7) { y = b.sy + (b.ey - b.sy) * t; best = best === null ? y : Math.max(best, y); }
        }
        return best;
      }

      /* ---- interactables ---- */
      function iMat(color, ei) { var m = new THREE.MeshStandardMaterial({ color: 0x1a1208, emissive: color, emissiveIntensity: ei, roughness: 0.45, metalness: 0.3, flatShading: true }); glow.push({ m: m, base: ei }); return m; }
      function addInter(o) { inters.push(o); o.meshes.forEach(function (m) { m.userData.inter = o; pick.push(m); }); o.mats = o.meshes.map(function (m) { return m.material; }); return o; }
      function pedestal(x, y, z, r, h) { mesh(new THREE.CylinderGeometry(r, r * 1.15, h, 12), matDark, x, y + h / 2, z); mesh(new THREE.TorusGeometry(r * 1.05, 0.06, 6, 24), matGlow, x, y + h, z, false).rotation.x = Math.PI / 2; colliders.push({ x: x, z: z, r: r * 1.15, top: y + h }); }
      function link(href, text, primary) { return '<a class="w3d__link' + (primary ? ' w3d__link--p' : '') + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + ' ↗</a>'; }
      function tags(arr) { return '<div class="w3d__tags">' + arr.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>'; }

      /* Profile island */
      var P = isl('profile');
      tower(P, -9, -6, 2.4, 6); tower(P, -3.5, -10, 2.2, 8.5); tower(P, 4, -11, 2.6, 7); tower(P, 10, -3, 2.2, 5); tower(P, -11, 2, 2, 4);
      (function () {
        pedestal(P.x - 5, P.y, P.z - 2, 0.9, 0.5);
        var term = mesh(new THREE.BoxGeometry(0.9, 3, 0.9), iMat(CO.o, 1.2), P.x - 5, P.y + 2, P.z - 2);
        var cap = mesh(new THREE.OctahedronGeometry(0.7, 0), iMat(CO.o2, 1.2), P.x - 5, P.y + 4, P.z - 2, false); spinners.push(cap);
        addLabel('About Me', 'Press E', 5, P.x - 5, P.y + 5.6, P.z - 2);
        addInter({ id: 'about', name: 'About Me', meshes: [term, cap], range: 6, pos: new V3(P.x - 5, P.y + 2, P.z - 2), html: function () {
          return '<h3>About Arjun</h3><p>Motivated B.Tech CSE/IT student passionate about software development, problem-solving and modern web technologies. Proficient in C/C++, HTML, CSS and JavaScript, and actively building practical projects while strengthening core computer-science fundamentals and DSA skills.</p>' +
            '<h4>Education</h4><ul><li>B.Tech (CSE / IT) — M.L.V. Textile &amp; Engineering College, Bhilwara, 2025–2029 (Expected)</li><li>Class XII — CBSE, Swami Vivekanand Govt. Model School, Bap Phalodi, 2025</li><li>Class X — CBSE, 2023</li></ul>' +
            '<h4>Developer journey</h4><ul><li>Foundations: DSA, OOP, Software Engineering, Digital Logic, Linear Programming, Technical Communication</li><li>Web projects with HTML, CSS and JavaScript</li><li>Modern stack: React, TypeScript, Vite and Tailwind CSS</li><li>Next: deeper DSA, full-stack development and open-source contributions</li></ul>';
        } });
        var beacon = mesh(new THREE.IcosahedronGeometry(0.9, 0), iMat(CO.o2, 1.3), P.x + 5, P.y + 3.6, P.z - 2, false); spinners.push(beacon);
        var pole = mesh(new THREE.CylinderGeometry(0.2, 0.3, 3, 8), iMat(CO.o, 1), P.x + 5, P.y + 1.5, P.z - 2);
        colliders.push({ x: P.x + 5, z: P.z - 2, r: 0.5, top: P.y + 3 });
        addLabel('Social Links', 'Press E', 5, P.x + 5, P.y + 5.6, P.z - 2);
        addInter({ id: 'social', name: 'Social Links', meshes: [beacon, pole], range: 6, pos: new V3(P.x + 5, P.y + 2.5, P.z - 2), html: function () {
          return '<h3>Find me online</h3><p>Instagram, LinkedIn, X, LeetCode and GitHub.</p><div class="w3d__links">' + data.socials.map(function (s) { return link(s.url, s.name); }).join('') + '</div>';
        } });
      })();

      /* Project island */
      var PJ = isl('projects');
      tower(PJ, -6, -12, 2.2, 5);
      data.projects.forEach(function (p, idx) {
        var n = data.projects.length, ang = (-60 + idx * (120 / (n - 1))) * Math.PI / 180, px = PJ.x + Math.cos(ang) * 9.5, pz = PJ.z + Math.sin(ang) * 9.5, py = PJ.y;
        pedestal(px, py, pz, 1.2, 1.1);
        var mat = iMat(idx % 2 ? CO.o2 : CO.o, 1.15), g = new THREE.Group(), ms = [], geo, mm;
        if (p.motif === 'wave') { mm = new THREE.Mesh(new THREE.TorusKnotGeometry(0.7, 0.22, 64, 8), mat); g.add(mm); ms.push(mm); }
        else if (p.motif === 'doc') { for (var k = 0; k < 3; k++) { mm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.9), mat); mm.position.set(k * 0.15, k * 0.45 - 0.45, -k * 0.1); g.add(mm); ms.push(mm); } g.rotation.x = 0.5; }
        else if (p.motif === 'qr') { geo = new THREE.BoxGeometry(0.3, 0.3, 0.3); for (var a = 0; a < 5; a++) for (var b = 0; b < 5; b++) { if ((a * 3 + b * 5 + a * b) % 3 === 0 || (a % 4 === 0 && b % 4 === 0)) { mm = new THREE.Mesh(geo, mat); mm.position.set((a - 2) * 0.38, (b - 2) * 0.38, 0); g.add(mm); ms.push(mm); } } }
        else if (p.motif === 'hand') { var curve = new THREE.CatmullRomCurve3([new V3(-1, -0.6, 0), new V3(-0.4, 0.7, 0), new V3(0.2, -0.5, 0), new V3(0.8, 0.4, 0), new V3(1.1, -0.2, 0)]); mm = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.1, 6, false), mat); g.add(mm); ms.push(mm); var tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat); tip.position.set(1.1, -0.2, 0); g.add(tip); ms.push(tip); }
        else { var sh = new THREE.Shape(); sh.moveTo(0, 1); sh.lineTo(0.9, 0.65); sh.lineTo(0.9, -0.1); sh.quadraticCurveTo(0.8, -0.8, 0, -1.1); sh.quadraticCurveTo(-0.8, -0.8, -0.9, -0.1); sh.lineTo(-0.9, 0.65); sh.lineTo(0, 1); mm = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false }), mat); mm.position.z = -0.17; g.add(mm); ms.push(mm); }
        g.position.set(px, py + 2.9, pz); g.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); scene.add(g); spinners.push(g);
        addLabel(p.title, p.tech.join(' · '), 6.5, px, py + 5.4, pz);
        addInter({ id: 'project-' + idx, name: p.title, meshes: ms, group: g, range: 7, pos: new V3(px, py + 2.5, pz), html: function () {
          return '<h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p><h4>Highlights</h4><ul>' + p.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><h4>Tech stack</h4>' + tags(p.tech) +
            '<div class="w3d__links">' + link(p.live, 'Live Demo', true) + link(p.repo, 'GitHub Repository') + '</div>';
        } });
      });

      /* Skills island */
      var SK = isl('skills'), skillLines = [], skillMat = new THREE.LineBasicMaterial({ color: CO.o2, transparent: true, opacity: 0.6, fog: false });
      (function () {
        var cy = SK.y + 7.5, center = new V3(SK.x, cy, SK.z), nodeGeo = new THREE.SphereGeometry(0.42, 12, 10), hubGeo = new THREE.SphereGeometry(0.8, 14, 10);
        mesh(new THREE.CylinderGeometry(1.4, 1.8, 0.6, 10), matDark, SK.x, SK.y + 0.3, SK.z);
        var core = mesh(new THREE.IcosahedronGeometry(1.2, 0), iMat(CO.o, 1.3), SK.x, cy, SK.z, false); spinners.push(core);
        addInter({ id: 'skills-core', name: 'Technical Skills', meshes: [core], range: 14, pos: center, html: function () {
          return '<h3>Technical skills</h3><p>Skills listed on my resume, grouped by area. Click any node to inspect it.</p>' + data.skills.map(function (g) { return '<h4>' + esc(g.cat) + '</h4>' + tags(g.items); }).join('');
        } });
        addLabel('Technical Skills', 'Click a node', 6, SK.x, cy + 2.4, SK.z);
        var pts = [];
        data.skills.forEach(function (g, gi) {
          var ha = gi * (Math.PI * 2 / data.skills.length) + 0.4, hub = new V3(SK.x + Math.cos(ha) * 6.5, cy + (gi % 2 ? 1.5 : -1), SK.z + Math.sin(ha) * 6.5);
          var hm = new THREE.Mesh(hubGeo, iMat(CO.o2, 1.2)); hm.position.copy(hub); scene.add(hm); bobbers.push({ m: hm, y: hub.y, p: gi, a: 0.3 });
          pts.push(center.x, center.y, center.z, hub.x, hub.y, hub.z);
          addLabel(g.cat, null, 5, hub.x, hub.y + 1.6, hub.z);
          addInter({ id: 'hub-' + gi, name: g.cat, meshes: [hm], range: 12, pos: hub, html: function () { return '<h3>' + esc(g.cat) + '</h3><p>Listed in the technical skills section of my resume.</p>' + tags(g.items); } });
          g.items.forEach(function (it, ii) {
            var ia = ii * (Math.PI * 2 / g.items.length), np = new V3(hub.x + Math.cos(ia) * 3, hub.y + Math.sin(ia * 1.7) * 1.2, hub.z + Math.sin(ia) * 3);
            var nm = new THREE.Mesh(nodeGeo, iMat(CO.o, 1)); nm.position.copy(np); scene.add(nm); bobbers.push({ m: nm, y: np.y, p: gi + ii, a: 0.25 });
            pts.push(hub.x, hub.y, hub.z, np.x, np.y, np.z);
            addLabel(it, null, 3.2, np.x, np.y + 0.95, np.z);
            addInter({ id: 'skill-' + gi + '-' + ii, name: it, meshes: [nm], range: 12, pos: np, html: function () { return '<h3>' + esc(it) + '</h3><p>Category: ' + esc(g.cat) + '. Listed in the technical skills section of my resume.</p>'; } });
          });
        });
        var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        var ls = new THREE.LineSegments(lg, skillMat); ls.frustumCulled = false; scene.add(ls);
      })();

      /* Achievement island */
      var AC = isl('achievements');
      tower(AC, 8, 2, 2, 4);
      (function () {
        function trophy(lx, lz, geo, id, name, sub, html) {
          pedestal(AC.x + lx, AC.y, AC.z + lz, 1.1, 1);
          var t = mesh(geo, iMat(CO.o2, 1.2), AC.x + lx, AC.y + 2.6, AC.z + lz, false); spinners.push(t);
          addLabel(name, sub, 6, AC.x + lx, AC.y + 4.8, AC.z + lz);
          addInter({ id: id, name: name, meshes: [t], range: 7, pos: new V3(AC.x + lx, AC.y + 2.4, AC.z + lz), html: html });
        }
        trophy(-5, 0, new THREE.IcosahedronGeometry(0.9, 0), 'quiz-national', 'National-level IT Quiz', 'Rank 7', function () { return '<h3>National-level IT Quiz</h3><p>Achieved Rank 7 in a national-level IT quiz.</p>'; });
        trophy(5, 0, new THREE.BoxGeometry(1.5, 1.05, 0.12), 'quiz-rural', 'Rural IT Quiz', 'Participation Certificate · 2023', function () { return '<h3>Rural IT Quiz</h3><p>Participation Certificate, 2023.</p>'; });
        var gm = iMat(CO.o, 1.2), gate = [];
        [-2.4, 2.4].forEach(function (o) { gate.push(mesh(new THREE.BoxGeometry(0.7, 5, 0.7), gm, AC.x + o, AC.y + 2.5, AC.z - 7)); colliders.push({ x: AC.x + o, z: AC.z - 7, r: 0.6, top: AC.y + 5 }); });
        var arch = mesh(new THREE.TorusGeometry(2.4, 0.3, 8, 24, Math.PI), gm, AC.x, AC.y + 5, AC.z - 7, false); gate.push(arch);
        addLabel('Coding Profiles', 'GitHub · LeetCode', 6, AC.x, AC.y + 9.6, AC.z - 7);
        addInter({ id: 'coding', name: 'Coding Profiles', meshes: gate, range: 8, pos: new V3(AC.x, AC.y + 3, AC.z - 7), html: function () {
          return '<h3>Coding profiles</h3><p>My real profiles live on GitHub and LeetCode. Live statistics are not embedded in this world, so open the profiles to see the current activity.</p><div class="w3d__links">' + link('https://github.com/ArjunSharma-55', 'GitHub', true) + link('https://leetcode.com/u/arjunsharma-55/', 'LeetCode') + '</div>';
        } });
      })();

      /* Contact island */
      var CT = isl('contact');
      (function () {
        var items = data.socials.map(function (s) { return { name: s.name, sub: s.handle, url: s.url }; });
        items.push({ name: 'Email', sub: data.email, url: 'mailto:' + data.email });
        items.forEach(function (it, idx) {
          var ang = (195 + idx * 24) * Math.PI / 180, x = CT.x + Math.cos(ang) * 8.5, z = CT.z + Math.sin(ang) * 8.5;
          pedestal(x, CT.y, z, 0.9, 0.4);
          var m = mesh(new THREE.BoxGeometry(1.2, 3.4, 0.5), iMat(idx % 2 ? CO.o2 : CO.o, 1.1), x, CT.y + 2.1, z); m.rotation.y = -ang + Math.PI / 2;
          colliders.push({ x: x, z: z, r: 0.9, top: CT.y + 3.8 });
          addLabel(it.name, it.sub, 5, x, CT.y + 4.9, z);
          addInter({ id: 'contact-' + idx, name: it.name, meshes: [m], range: 7, pos: new V3(x, CT.y + 2, z), html: function () {
            return '<h3>' + esc(it.name) + '</h3><p>' + esc(it.sub) + '</p><div class="w3d__links">' + link(it.url, it.name === 'Email' ? 'Send an email' : 'Open ' + it.name, true) + '</div>';
          } });
        });
      })();

      /* ---- far scenery ---- */
      var mtnMat = new THREE.MeshStandardMaterial({ color: 0x1b1e29, roughness: 1, flatShading: true });
      for (var mi = 0; mi < 18; mi++) { var ma = mi / 18 * Math.PI * 2, mr = 280 + (mi % 3) * 30, mh = 70 + (mi * 37 % 60); var mt = mesh(new THREE.ConeGeometry(40 + (mi * 13 % 30), mh, 5), mtnMat, Math.cos(ma) * mr - 10, -48 + mh / 2, Math.sin(ma) * mr - 30, false); mt.rotation.y = mi; }
      for (var fi = 0; fi < 9; fi++) { var fa = fi * 0.7 + 0.3, fr = 130 + (fi % 3) * 35, fx = Math.cos(fa) * fr - 10, fz = Math.sin(fa) * fr - 30, fy = 10 + fi * 4; var fr0 = mesh(new THREE.ConeGeometry(6 + fi % 3 * 2, 9, 6), matRock, fx, fy - 5, fz, false); fr0.rotation.x = Math.PI; mesh(new THREE.CylinderGeometry(6 + fi % 3 * 2, 6 + fi % 3 * 2, 1, 8), matTop, fx, fy, fz, false); mesh(new THREE.BoxGeometry(1.4, 3 + fi % 3 * 2, 1.4), matGlow2, fx, fy + 2.5, fz, false); bobbers.push({ m: fr0, y: fr0.position.y, p: fi, a: 0.4 }); }
      var oceanGeo = new THREE.PlaneGeometry(900, 900, 22, 22); oceanGeo.rotateX(-Math.PI / 2);
      var ocean = new THREE.Mesh(oceanGeo, new THREE.MeshStandardMaterial({ color: 0x14243a, emissive: 0x2a1000, roughness: 0.35, metalness: 0.4, transparent: true, opacity: 0.88 })); ocean.position.set(0, -48, -30); scene.add(ocean);
      var oceanBase = oceanGeo.attributes.position.array.slice();

      /* ---- clouds, stars, wind ---- */
      var cloudMat = new THREE.MeshBasicMaterial({ color: 0xffe0c4, transparent: true, opacity: 0.5, depthWrite: false });
      var clouds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), cloudMat, 40), cd = [], dummy = new THREE.Object3D();
      for (var ci = 0; ci < 40; ci++) cd.push({ x: (Math.random() - 0.5) * 420, y: 40 + Math.random() * 40, z: -30 + (Math.random() - 0.5) * 420, s: 8 + Math.random() * 12, v: 1 + Math.random() * 2 });
      clouds.frustumCulled = false; scene.add(clouds);
      var starPos = new Float32Array(1800 * 3);
      for (var si = 0; si < 1800; si++) { var u = Math.random() * 2 - 1, th = Math.random() * 6.2832, rr = Math.sqrt(1 - u * u); starPos[si * 3] = rr * Math.cos(th) * 400; starPos[si * 3 + 1] = Math.abs(u) * 400 * 0.9 + 20; starPos[si * 3 + 2] = rr * Math.sin(th) * 400; }
      var starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      var starMat = new THREE.PointsMaterial({ color: 0xffe9d2, size: 1.6, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false });
      var stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; scene.add(stars);
      var windPos = new Float32Array(300 * 3);
      for (var wi = 0; wi < 300; wi++) { windPos[wi * 3] = (Math.random() - 0.5) * 60; windPos[wi * 3 + 1] = (Math.random() - 0.5) * 24; windPos[wi * 3 + 2] = (Math.random() - 0.5) * 60; }
      var windGeo = new THREE.BufferGeometry(); windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
      var wind = new THREE.Points(windGeo, new THREE.PointsMaterial({ color: 0xff9e44, size: 0.18, transparent: true, opacity: 0.6, depthWrite: false })); wind.frustumCulled = false; scene.add(wind);

      /* ---- avatar ---- */
      var av = new THREE.Group(), avMat = new THREE.MeshStandardMaterial({ color: 0x20242f, roughness: 0.6, metalness: 0.3, flatShading: true }), avAcc = glowMat(CO.o, 1.2);
      var body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.9, 10), avMat); body.position.y = 1.15; av.add(body);
      var stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.12, 10), avAcc); stripe.position.y = 1.0; av.add(stripe);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), avMat); head.position.y = 1.95; av.add(head);
      var visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.2), avAcc); visor.position.set(0, 1.97, 0.26); av.add(visor);
      function limb(x, y, w, h) { var g = new THREE.Group(); g.position.set(x, y, 0); var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), avMat); m.position.y = -h / 2; g.add(m); av.add(g); return g; }
      var legL = limb(-0.17, 0.7, 0.2, 0.7), legR = limb(0.17, 0.7, 0.2, 0.7), armL = limb(-0.47, 1.5, 0.16, 0.6), armR = limb(0.47, 1.5, 0.16, 0.6);
      av.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); scene.add(av);

      /* ---- player / camera state ---- */
      var p = spawnOf(P).clone(), vy = 0, pvx = 0, pvz = 0, grounded = true, fly = false, faceYaw = Math.PI, walkPh = 0, speedFrac = 0, lastSafe = p.clone();
      var camYaw = 0, camPitch = 0.38, camDist = 9, camDistT = 9, focus = new V3(), keys = {}, jumpQ = false, joy = { x: 0, y: 0 }, down = false, tele = null;
      var camTmp = new V3(), tod = 0.2, todMode = 'auto', hovered = null, nearest = null, pointer = { x: 0, y: 0, moved: false };
      var raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
      var visitedCount = 0, lastLoc = '';

      /* ---- quality ---- */
      function applyQuality(name) {
        var q = Q[name]; quality = name;
        renderer.setPixelRatio(q.pr);
        resize();
        renderer.shadowMap.enabled = q.shadow > 0; sun.castShadow = q.shadow > 0;
        if (q.shadow) { sun.shadow.mapSize.set(q.shadow, q.shadow); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
        scene.traverse(function (o) { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.needsUpdate = true; }); });
        starGeo.setDrawRange(0, q.stars); clouds.count = q.clouds; windGeo.setDrawRange(0, reduce ? 0 : q.wind); ocean.visible = q.water;
        qualitySelects.forEach(function (s) { s.value = name; });
      }
      function resize() {
        var w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight;
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
      }
      on(window, 'resize', resize);
      qualitySelects.forEach(function (s) { on(s, 'change', function () { applyQuality(s.value); }); });

      /* ---- panel ---- */
      function openPanel(o) {
        panelBody.innerHTML = o.html(); panel.hidden = false; panelOpen = true; menu.hidden = true; settings.hidden = true;
        $('w3d-menu-btn').setAttribute('aria-expanded', 'false'); $('w3d-set-btn').setAttribute('aria-expanded', 'false');
        panel.scrollTop = 0; $('w3d-panel-x').focus();
      }
      function closePanel() { if (!panelOpen) return; panel.hidden = true; panelOpen = false; canvas.focus(); }
      $('w3d-panel-x').addEventListener('click', closePanel);

      /* ---- menu / settings ---- */
      var menuList = $('w3d-menu-list');
      ISL.forEach(function (i, n) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.setAttribute('data-i', i.id); b.innerHTML = '<kbd>' + (n + 1) + '</kbd><span>' + esc(i.name) + '</span><i aria-hidden="true"></i>';
        b.addEventListener('click', function () { teleport(i); menu.hidden = true; $('w3d-menu-btn').setAttribute('aria-expanded', 'false'); canvas.focus(); });
        li.appendChild(b); menuList.appendChild(li);
      });
      function toggle(el, btn, other, otherBtn) {
        var open = el.hidden; el.hidden = !open; btn.setAttribute('aria-expanded', String(open));
        if (open) { other.hidden = true; otherBtn.setAttribute('aria-expanded', 'false'); var f = el.querySelector('button,select,input:not([disabled])'); if (f) f.focus(); } else canvas.focus();
      }
      $('w3d-menu-btn').addEventListener('click', function () { toggle(menu, $('w3d-menu-btn'), settings, $('w3d-set-btn')); });
      $('w3d-set-btn').addEventListener('click', function () { toggle(settings, $('w3d-set-btn'), menu, $('w3d-menu-btn')); });
      $('w3d-time').addEventListener('change', function (e) { todMode = e.target.value; });
      $('w3d-cam-reset').addEventListener('click', resetCamera);
      function setFly(v) { fly = v; vy = 0; $('w3d-fly').checked = v; var tf = root.querySelector('#w3d-t-fly'), td = root.querySelector('#w3d-t-down'); if (tf) { tf.setAttribute('aria-pressed', String(v)); td.hidden = !v; } toast(v ? 'Fly mode on' : 'Fly mode off'); }
      $('w3d-fly').addEventListener('change', function (e) { setFly(e.target.checked); });
      function resetCamera() { camYaw = faceYaw + Math.PI; camPitch = 0.38; camDistT = 9; }
      function resetExplore() {
        discovered = {}; visitedCount = 0; ISL.forEach(function (i) { beams[i.id].visible = true; }); tod = 0.2;
        p.copy(spawnOf(P)); vy = 0; pvx = pvz = 0; lastSafe.copy(p); tele = null; if (fly) setFly(false); resetCamera(); closePanel(); toast('Exploration reset'); refreshMenu();
      }
      $('w3d-reset-explore').addEventListener('click', resetExplore);
      function refreshMenu() { Array.prototype.forEach.call(menuList.querySelectorAll('button'), function (b) { b.lastChild.textContent = discovered[b.getAttribute('data-i')] ? '✓' : ''; b.setAttribute('aria-label', b.children[1].textContent + (discovered[b.getAttribute('data-i')] ? ', discovered' : ', not yet discovered')); }); $('w3d-disc').textContent = 'Discovered ' + visitedCount + ' / ' + ISL.length; }

      /* ---- optional ambient audio (only if the file exists) ---- */
      var audio = null, snd = $('w3d-snd'), sndNote = $('w3d-snd-note');
      try {
        audio = new Audio(); audio.loop = true; audio.preload = 'metadata'; audio.volume = 0.4;
        audio.addEventListener('loadedmetadata', function () { snd.disabled = false; sndNote.textContent = 'Ambient audio file found.'; });
        audio.addEventListener('error', function () { snd.disabled = true; sndNote.textContent = 'No audio file bundled. Add assets/audio/ambient.mp3 to enable ambient sound.'; });
        audio.src = AUDIO_URL;
      } catch (e) { snd.disabled = true; sndNote.textContent = 'Audio is not available.'; }
      snd.addEventListener('change', function () { if (!audio) return; if (snd.checked) audio.play().catch(function () { snd.checked = false; }); else audio.pause(); });

      /* ---- teleport ---- */
      function teleport(i) {
        if (!started) return; closePanel();
        var to = spawnOf(i);
        if (fly) setFly(false);
        if (reduce) { p.copy(to); vy = 0; pvx = pvz = 0; lastSafe.copy(p); return; }
        tele = { t: 0, dur: 1.4, from: p.clone(), to: to };
      }

      /* ---- interaction ---- */
      function interact() { if (nearest && !panelOpen) openPanel(nearest); }
      promptBtn.addEventListener('click', interact);
      function setHover(o) {
        if (hovered === o) return;
        if (hovered && hovered.group) hovered.group.scale.setScalar(1);
        hovered = o; hotMats = o ? o.mats : [];
        if (o && o.group) o.group.scale.setScalar(1.12);
        canvas.setAttribute('data-hover', o ? o.name : '');
      }
      function raycastAt(cx, cy) {
        var r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera); var hit = raycaster.intersectObjects(pick, false);
        return hit.length ? hit[0].object.userData.inter : null;
      }

      /* ---- input ---- */
      var drag = null;
      on(canvas, 'pointerdown', function (e) {
        if (!started || panelOpen) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        menu.hidden = true; settings.hidden = true; canvas.focus();
      });
      on(canvas, 'pointermove', function (e) {
        pointer.x = e.clientX; pointer.y = e.clientY; pointer.moved = true;
        if (drag && drag.id === e.pointerId) { camYaw -= (e.clientX - drag.x) * 0.005; camPitch = clamp(camPitch + (e.clientY - drag.y) * 0.004, 0.05, 1.25); drag.x = e.clientX; drag.y = e.clientY; }
      });
      function endDrag(e) {
        if (!drag || drag.id !== e.pointerId) return;
        var moved = Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy), quick = performance.now() - drag.t < 450; drag = null;
        if (e.type === 'pointerup' && moved < 8 && quick) { var o = raycastAt(e.clientX, e.clientY); if (o) openPanel(o); }
      }
      on(canvas, 'pointerup', endDrag); on(canvas, 'pointercancel', endDrag);
      on(canvas, 'wheel', function (e) { if (!started) return; e.preventDefault(); camDistT = clamp(camDistT + e.deltaY * 0.01, 4, 18); }, { passive: false });
      on(canvas, 'contextmenu', function (e) { e.preventDefault(); });

      on(window, 'keydown', function (e) {
        var tag = e.target && e.target.tagName, k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
        if (k === 'escape') {
          if (panelOpen) { closePanel(); e.preventDefault(); } else if (!menu.hidden || !settings.hidden) { menu.hidden = true; settings.hidden = true; $('w3d-menu-btn').setAttribute('aria-expanded', 'false'); $('w3d-set-btn').setAttribute('aria-expanded', 'false'); canvas.focus(); }
          return;
        }
        if (!started || panelOpen || tag === 'SELECT' || tag === 'INPUT') return;
        if (k === 'tab') return;
        if (k === ' ' || k === 'spacebar') { if (tag === 'BUTTON') return; keys[' '] = true; jumpQ = true; e.preventDefault(); return; }
        if (tag === 'BUTTON' && (k === 'enter')) return;
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'c'].indexOf(k) >= 0) { keys[k] = true; if (k.indexOf('arrow') === 0) e.preventDefault(); return; }
        if (k === 'e') interact();
        else if (k === 'f') setFly(!fly);
        else if (k === 'r') resetCamera();
        else if (k >= '1' && k <= '5') teleport(ISL[+k - 1]);
      });
      on(window, 'keyup', function (e) { var k = e.key.toLowerCase(); keys[k === 'spacebar' ? ' ' : k] = false; });
      on(window, 'blur', function () { keys = {}; joy.x = joy.y = 0; });

      if (coarse) {
        var joyEl = $('w3d-joy'), knob = $('w3d-knob'), jid = null;
        function joyMove(e) {
          var r = joyEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, m = r.width / 2, l = Math.sqrt(dx * dx + dy * dy) || 1, f = Math.min(l, m) / l;
          joy.x = dx * f / m; joy.y = dy * f / m; knob.style.transform = 'translate(' + (joy.x * m * 0.6) + 'px,' + (joy.y * m * 0.6) + 'px)';
        }
        joyEl.addEventListener('pointerdown', function (e) { if (!started) return; jid = e.pointerId; joyEl.setPointerCapture(jid); joyMove(e); });
        joyEl.addEventListener('pointermove', function (e) { if (e.pointerId === jid) joyMove(e); });
        var joyEnd = function (e) { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; knob.style.transform = ''; };
        joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
        $('w3d-t-jump').addEventListener('pointerdown', function () { keys[' '] = true; jumpQ = true; });
        $('w3d-t-jump').addEventListener('pointerup', function () { keys[' '] = false; });
        $('w3d-t-jump').addEventListener('pointercancel', function () { keys[' '] = false; });
        $('w3d-t-down').addEventListener('pointerdown', function () { down = true; });
        $('w3d-t-down').addEventListener('pointerup', function () { down = false; });
        $('w3d-t-down').addEventListener('pointercancel', function () { down = false; });
        $('w3d-t-fly').addEventListener('click', function () { setFly(!fly); });
      }

      /* ---- start ---- */
      function start() {
        if (started || !ready) return; started = true;
        welcome.hidden = true; hud.hidden = false;
        discovered.profile = true; visitedCount = 1; beams.profile.visible = false; refreshMenu(); resetCamera(); canvas.focus();
        toast(coarse ? 'Use the joystick to explore' : 'WASD to move · drag to look · E to interact');
      }
      startBtn.addEventListener('click', start);

      /* ---- frame update ---- */
      function updateTime(dt) {
        if (todMode === 'auto') { if (!reduce) tod = (tod + dt / 160) % 1; }
        else { var target = todMode === 'day' ? 0.25 : 0.75, diff = ((target - tod + 1.5) % 1) - 0.5; tod = (tod + clamp(diff, -dt * 0.08, dt * 0.08) + 1) % 1; }
        var a = tod * Math.PI * 2, elev = Math.sin(a); d = smooth(-0.12, 0.3, elev);
        skyMat.uniforms.top.value.copy(NIGHT_TOP).lerp(DAY_TOP, d);
        var bot = skyMat.uniforms.bot.value.copy(NIGHT_BOT).lerp(DAY_BOT, d); bot.lerp(DUSK, (1 - smooth(0, 0.35, Math.abs(elev))) * 0.55);
        scene.fog.color.copy(bot);
        hemi.intensity = 0.28 + d * 0.5; hemi.color.setHex(d > 0.4 ? 0xffe3c4 : 0x8a96d6);
        sun.intensity = 0.2 + d * 1.0; sun.color.setHex(d > 0.5 ? 0xfff0dc : (d > 0.15 ? 0xff9e44 : 0x9aa8ff));
        sun.position.set(p.x + Math.cos(a) * 70 * 0.8, p.y + 30 + Math.abs(elev) * 50, p.z + 25); sun.target.position.copy(p);
        starMat.opacity = (1 - d) * 0.9; stars.visible = starMat.opacity > 0.02;
        cloudMat.color.copy(CLOUD_NIGHT).lerp(CLOUD_DAY, d);
        for (var g = 0; g < glow.length; g++) { var gl = glow[g]; gl.m.emissiveIntensity = gl.base * (0.75 + (1 - d) * 1.2) * (hotMats.indexOf(gl.m) >= 0 ? 2 : 1); }
      }
      function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
      function moveStep(dt, enabled) {
        var ix = 0, iz = 0, sp = fly ? 16 : 8.5, i, c;
        if (enabled) {
          ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x;
          iz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y;
        }
        var l = Math.sqrt(ix * ix + iz * iz); if (l > 1) { ix /= l; iz /= l; l = 1; }
        var sy = Math.sin(camYaw), cy = Math.cos(camYaw), dx = -sy * iz + cy * ix, dz = -cy * iz - sy * ix, k = 1 - Math.exp(-12 * dt);
        pvx += (dx * sp - pvx) * k; pvz += (dz * sp - pvz) * k;
        p.x += pvx * dt; p.z += pvz * dt; speedFrac = Math.min(1, Math.sqrt(pvx * pvx + pvz * pvz) / 8.5);
        if (l > 0.05) { var ty = Math.atan2(dx, dz), df = ((ty - faceYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; faceYaw += df * (1 - Math.exp(-14 * dt)); }
        for (i = 0; i < colliders.length; i++) { c = colliders[i]; if (p.y < c.top - 0.1) { var ox = p.x - c.x, oz = p.z - c.z, dd = Math.sqrt(ox * ox + oz * oz), mr = c.r + 0.45; if (dd < mr && dd > 0.0001) { p.x = c.x + ox / dd * mr; p.z = c.z + oz / dd * mr; } } }
        if (fly) {
          vy = enabled ? ((keys[' '] ? 1 : 0) - (keys.shift || keys.c || down ? 1 : 0)) * 9 : 0; p.y = clamp(p.y + vy * dt, -8, 70);
          var hr = Math.sqrt(p.x * p.x + (p.z + 30) * (p.z + 30)); if (hr > 150) { p.x *= 150 / hr; p.z = (p.z + 30) * 150 / hr - 30; }
          grounded = false; jumpQ = false; return;
        }
        var g = groundAt(p.x, p.z);
        if (jumpQ && grounded && enabled) { vy = 9.5; grounded = false; }
        jumpQ = false; vy -= 24 * dt; p.y += vy * dt;
        if (g !== null && p.y <= g + 0.02 && vy <= 0) { p.y = g; vy = 0; grounded = true; lastSafe.copy(p); } else grounded = false;
        if (p.y < -38) { p.copy(lastSafe); vy = 0; pvx = pvz = 0; toast('Back on solid ground'); }
      }
      function updateCamera(dt) {
        camDist += (camDistT - camDist) * (reduce ? 1 : 1 - Math.exp(-8 * dt));
        var tx, ty, tz, dist = camDist, yaw = camYaw, pitch = camPitch;
        if (!started) { camYaw += dt * 0.12; yaw = camYaw; pitch = 0.3; dist = 30; tx = P.x; ty = P.y + 4; tz = P.z; }
        else { tx = p.x; ty = p.y + 1.5; tz = p.z; }
        focus.x += (tx - focus.x) * (reduce ? 1 : 1 - Math.exp(-10 * dt)); focus.y += (ty - focus.y) * (reduce ? 1 : 1 - Math.exp(-10 * dt)); focus.z += (tz - focus.z) * (reduce ? 1 : 1 - Math.exp(-10 * dt));
        camTmp.set(focus.x + Math.sin(yaw) * Math.cos(pitch) * dist, focus.y + Math.sin(pitch) * dist, focus.z + Math.cos(yaw) * Math.cos(pitch) * dist);
        camera.position.copy(camTmp); camera.lookAt(focus);
      }
      function updateWorld(dt, t) {
        var i, o;
        if (!reduce) {
          for (i = 0; i < spinners.length; i++) spinners[i].rotation.y += dt * 0.8;
          for (i = 0; i < bobbers.length; i++) { o = bobbers[i]; o.m.position.y = o.y + Math.sin(t * 0.9 + o.p) * o.a; }
        }
        for (i = 0; i < pulsers.length; i++) pulsers[i].scale.setScalar(reduce ? 1 : 1 + Math.sin(t * 1.5 + i) * 0.004);
        skillMat.opacity = reduce ? 0.6 : 0.45 + Math.sin(t * 2) * 0.2;
        var q = Q[quality];
        for (i = 0; i < q.clouds; i++) { o = cd[i]; if (!reduce) { o.x += o.v * dt; if (o.x > 220) o.x = -220; } dummy.position.set(o.x, o.y, o.z); dummy.scale.set(o.s, o.s * 0.22, o.s * 0.6); dummy.updateMatrix(); clouds.setMatrixAt(i, dummy.matrix); }
        clouds.instanceMatrix.needsUpdate = true;
        if (!reduce && q.wind) { wind.position.set(focus.x, focus.y, focus.z); var arr = windGeo.attributes.position.array; for (i = 0; i < q.wind; i++) { arr[i * 3] += dt * 3; arr[i * 3 + 1] += Math.sin(t + i) * dt * 0.4; if (arr[i * 3] > 30) arr[i * 3] -= 60; } windGeo.attributes.position.needsUpdate = true; }
        if (q.water && !reduce && ((t * 20) | 0) % 2 === 0) { var oa = oceanGeo.attributes.position.array; for (i = 0; i < oa.length; i += 3) oa[i + 1] = oceanBase[i + 1] + Math.sin(t * 0.8 + oa[i] * 0.03 + oa[i + 2] * 0.04) * 1.2; oceanGeo.attributes.position.needsUpdate = true; }
        sky.position.copy(camera.position);
        av.position.copy(p); av.rotation.y = faceYaw; av.visible = started;
        walkPh += dt * (6 + speedFrac * 6); var sw = grounded && !reduce ? Math.sin(walkPh) * 0.8 * speedFrac : 0;
        legL.rotation.x = sw; legR.rotation.x = -sw; armL.rotation.x = -sw * 0.8; armR.rotation.x = sw * 0.8;
        if (!grounded) { armL.rotation.x = armR.rotation.x = -0.9; }
        av.children[0].position.y = 1.15 + (grounded && !reduce ? Math.abs(Math.sin(walkPh)) * 0.05 * speedFrac : 0);
      }
      function updateHud() {
        if (!started) return;
        var i, best = null, bd = 1e9, o;
        for (i = 0; i < inters.length; i++) { o = inters[i]; var dd = p.distanceTo(o.pos); if (dd < o.range && dd < bd) { bd = dd; best = o; } }
        if (best !== nearest) { nearest = best; if (best && !panelOpen) { promptBtn.hidden = false; promptBtn.innerHTML = (coarse ? '' : '<kbd>E</kbd>') + esc(best.name); } else promptBtn.hidden = true; }
        else if (panelOpen) promptBtn.hidden = true; else if (nearest) promptBtn.hidden = false;
        var loc = 'Open sky', cur = null;
        for (i = 0; i < ISL.length; i++) { var s = ISL[i], dx = p.x - s.x, dz = p.z - s.z; if (dx * dx + dz * dz <= (s.r + 1) * (s.r + 1) && p.y > s.y - 12 && p.y < s.y + 40) { cur = s; break; } }
        if (cur) { loc = cur.name; if (!discovered[cur.id]) { discovered[cur.id] = true; visitedCount++; beams[cur.id].visible = false; toast('Discovered: ' + cur.name + ' (' + visitedCount + '/' + ISL.length + ')'); refreshMenu(); } }
        else if (!fly && grounded) loc = 'Between islands';
        if (loc !== lastLoc) { lastLoc = loc; $('w3d-loc').textContent = loc; }
      }
      var mapT = 0, mctx = mapCv.getContext('2d');
      function drawMap() {
        var s = 160 / 150, w = 160, X = function (x) { return (x + 75) * s; }, Z = function (z) { return (z + 95) * s + 10; }, i;
        mctx.clearRect(0, 0, w, w); mctx.lineWidth = 3; mctx.strokeStyle = 'rgba(255,158,68,.55)';
        for (i = 0; i < bridges.length; i++) { var b = bridges[i]; mctx.beginPath(); mctx.moveTo(X(b.sx), Z(b.sz)); mctx.lineTo(X(b.ex), Z(b.ez)); mctx.stroke(); }
        for (i = 0; i < ISL.length; i++) { var n = ISL[i]; mctx.beginPath(); mctx.arc(X(n.x), Z(n.z), n.r * s * 0.55, 0, 6.283); if (discovered[n.id]) { mctx.fillStyle = 'rgba(255,107,0,.75)'; mctx.fill(); } else { mctx.strokeStyle = '#FF9E44'; mctx.lineWidth = 2; mctx.stroke(); } }
        mctx.save(); mctx.translate(X(p.x), Z(p.z)); mctx.rotate(-camYaw + Math.PI); mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(0, -6); mctx.lineTo(4.5, 5); mctx.lineTo(-4.5, 5); mctx.closePath(); mctx.fill(); mctx.restore();
      }

      var last = performance.now(), t0 = last;
      function frame(now) {
        raf = requestAnimationFrame(frame);
        var dt = Math.min((now - last) / 1000, 0.05); last = now;
        var t = (now - t0) / 1000;
        updateTime(dt);
        if (!started) { /* preview orbit only */ }
        else if (tele) {
          tele.t += dt / tele.dur; var e = ease(Math.min(tele.t, 1));
          p.x = tele.from.x + (tele.to.x - tele.from.x) * e; p.z = tele.from.z + (tele.to.z - tele.from.z) * e;
          p.y = tele.from.y + (tele.to.y - tele.from.y) * e + Math.sin(Math.PI * e) * 8; pvx = pvz = 0; vy = 0; grounded = false;
          if (tele.t >= 1) { p.copy(tele.to); lastSafe.copy(p); tele = null; }
        } else moveStep(dt, !panelOpen);
        if (started && pointer.moved && !coarse && !drag) { setHover(raycastAt(pointer.x, pointer.y)); pointer.moved = false; }
        updateCamera(dt); updateWorld(dt, t); updateHud();
        if (started && (mapT += dt) > 0.1) { mapT = 0; drawMap(); }
        renderer.render(scene, camera);
      }
      function onVis() { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !destroyed) { last = performance.now(); raf = requestAnimationFrame(frame); } }
      on(document, 'visibilitychange', onVis);
      on(canvas, 'webglcontextlost', function (e) { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; toast('Graphics context lost. Exit and re-enter the world to try again.'); });

      focus.set(P.x, P.y + 4, P.z); applyQuality(quality); refreshMenu();
      raf = requestAnimationFrame(frame);

      /* ---- cleanup ---- */
      return {
        dispose: function () {
          cancelAnimationFrame(raf);
          var seen = [];
          scene.traverse(function (o) {
            if (o.geometry) o.geometry.dispose();
            if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
          });
          if (sun.shadow.map) sun.shadow.map.dispose();
          if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
          scene.clear && scene.clear();
          renderer.dispose();
          if (renderer.forceContextLoss) renderer.forceContextLoss();
          seen.length = 0;
        }
      };
    }

    return { destroy: destroy };
  }
})();
