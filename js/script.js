(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Data (resume + supplied links only) ---------- */
  var SOCIALS = [
    { name: 'Instagram', handle: '@arjunxsh', url: 'https://www.instagram.com/arjunxsh',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" style="fill:currentColor;stroke:none"/></svg>' },
    { name: 'LinkedIn', handle: 'arjun-sharma', url: 'https://www.linkedin.com/in/arjun-sharma-4dd4955/',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.05c.55-1 1.9-2 3.9-2 4.1 0 4.75 2.7 4.75 6.2V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/></svg>' },
    { name: 'X', handle: '@ArjunSharma055', url: 'https://www.x.com/ArjunSharma055',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>' },
    { name: 'LeetCode', handle: 'arjunsharma-55', url: 'https://leetcode.com/u/arjunsharma-55/',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M15.5 4 6 13.8a3.2 3.2 0 0 0 0 4.5l1.6 1.6a3.2 3.2 0 0 0 4.5 0l2.4-2.4"/><path d="M10 12.5h10"/></svg>' },
    { name: 'GitHub', handle: 'ArjunSharma-55', url: 'https://github.com/ArjunSharma-55',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>' }
  ];

  var PROJECTS = [
    { title: 'AuraWave', tech: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
      desc: 'Immersive audio experience platform built with React, TypeScript and modern web technologies. Explores sound through an engaging next-generation digital interface.',
      points: ['Built with React, TypeScript, Vite and Tailwind CSS', 'Focused on an immersive, next-generation audio interface'],
      live: 'https://aurawave-gray.vercel.app/', repo: 'https://github.com/ArjunSharma-55/AuraWave', motif: 'wave' },
    { title: 'ProfileForge', tech: ['HTML', 'CSS', 'JavaScript'],
      desc: 'Premium GitHub Profile README Generator with 30 unique templates, live Markdown preview, GitHub profile integration, quality scoring, local drafts and export.',
      points: ['30 unique templates', 'Live Markdown preview', 'GitHub profile integration and quality scoring', 'Local drafts and export'],
      live: 'https://arjunsharma-55.github.io/ProfileForge/', repo: 'https://github.com/ArjunSharma-55/ProfileForge', motif: 'doc' },
    { title: 'QR Studio', tech: ['HTML', 'CSS', 'JavaScript'],
      desc: 'Premium glassmorphism QR code generator with local generation, custom styling, PNG/SVG export and browser-based history management.',
      points: ['Local QR generation', 'Custom styling', 'PNG and SVG export', 'Browser-based history management'],
      live: 'https://arjunsharma-55.github.io/QR-Studio/', repo: 'https://github.com/ArjunSharma-55/QR-Studio', motif: 'qr' },
    { title: 'Air-WhiteBoard', tech: ['HTML', 'CSS', 'JavaScript'],
      desc: 'Gesture-controlled virtual whiteboard that lets users draw digital sketches using hand movements captured via webcam, a touch-free drawing experience.',
      points: ['Draw using hand movements captured via webcam', 'Touch-free drawing experience'],
      live: 'https://air-whiteboard.vercel.app/', repo: 'https://github.com/ArjunSharma-55/Air-WhiteBoard', motif: 'hand' },
    { title: 'CyberShield', tech: ['HTML', 'CSS', 'JavaScript'],
      desc: 'Cybersecurity-themed web project focused on online safety, threat awareness and digital protection, presented through a modern user-friendly interface.',
      points: ['Focused on online safety and threat awareness', 'Modern, user-friendly interface'],
      live: 'https://arjunsharma-55.github.io/CyberShield/', repo: 'https://github.com/ArjunSharma-55/CyberShield', motif: 'shield' },
    { title: 'UI/UX Vault Pro', tech: ['HTML', 'CSS', 'JavaScript'],
      desc: 'Comprehensive UI/UX design vault featuring 140+ interactive components, animations, mobile dashboards, layouts, design tips and built-in CSS/WCAG tools.',
      points: ['140+ interactive components', 'Animations, mobile dashboards and layouts', 'Design tips and built-in CSS/WCAG tools'],
      motif: 'grid' }
  ];

  var SKILLS = [
    { cat: 'Programming Languages', items: ['C', 'C++', 'JavaScript', 'TypeScript', 'HTML', 'CSS'] },
    { cat: 'Frontend Development', items: ['React', 'Vite', 'Tailwind CSS'] },
    { cat: 'Core Computer Science', items: ['OOP', 'DSA', 'Software Engineering'] },
    { cat: 'Developer Tools', items: ['Git', 'GitHub', 'VS Code', 'Microsoft Office'] }
  ];

  /* Shared read-only data for the optional 3D world (js/world.js) */
  window.PORTFOLIO_DATA = { socials: SOCIALS, projects: PROJECTS, skills: SKILLS };

  /* ---------- Socials ---------- */
  $$('[data-socials]').forEach(function (ul) {
    SOCIALS.forEach(function (s) {
      var li = document.createElement('li');
      li.innerHTML = '<a href="' + s.url + '" target="_blank" rel="noopener noreferrer" aria-label="' + s.name + ' (opens in a new tab)" data-name="' + s.name + '">' + s.icon + '</a>';
      ul.appendChild(li);
    });
  });
  var sg = $('#socialGrid');
  SOCIALS.forEach(function (s) {
    var a = document.createElement('a');
    a.className = 'scl magnetic';
    a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', s.name + ' (opens in a new tab)');
    a.innerHTML = s.icon + '<b>' + s.name + '</b><span>' + s.handle + '</span><i>Open ↗</i>';
    sg.appendChild(a);
  });

  /* ---------- Project art (generated SVG) ---------- */
  function art(p, i) {
    var id = 'g' + i, m = '';
    var motifs = {
      wave: function () { var s = ''; for (var k = 0; k < 5; k++) s += '<path d="M0 ' + (210 + k * 22) + ' Q 100 ' + (130 + k * 14) + ' 200 ' + (210 + k * 22) + ' T 400 ' + (210 + k * 22) + ' T 600 ' + (210 + k * 22) + ' T 800 ' + (210 + k * 22) + '" fill="none" stroke="#FF9E44" stroke-opacity="' + (.9 - k * .15) + '" stroke-width="3"/>'; return s; },
      doc: function () { return '<rect x="470" y="60" width="240" height="290" rx="14" fill="#fff" fill-opacity=".06" stroke="#FF9E44"/><g fill="#FF9E44" fill-opacity=".8"><rect x="494" y="90" width="120" height="10" rx="5"/></g><g fill="#fff" fill-opacity=".35"><rect x="494" y="124" width="190" height="7" rx="3"/><rect x="494" y="146" width="160" height="7" rx="3"/><rect x="494" y="168" width="180" height="7" rx="3"/><rect x="494" y="214" width="150" height="7" rx="3"/><rect x="494" y="236" width="190" height="7" rx="3"/></g>'; },
      qr: function () { var s = '', r = 7; for (var x = 0; x < 11; x++) for (var y = 0; y < 11; y++) { if (((x * 7 + y * 13 + x * y) % 3) === 0 || (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7)) s += '<rect x="' + (470 + x * 22) + '" y="' + (80 + y * 22) + '" width="18" height="18" rx="4" fill="#FF9E44" fill-opacity="' + (.35 + ((x + y) % 4) * .15) + '"/>'; } return s; },
      hand: function () { return '<path d="M80 330 C 200 80, 320 380, 460 160 S 650 120, 740 260" fill="none" stroke="#FF9E44" stroke-width="5" stroke-linecap="round"/><circle cx="740" cy="260" r="16" fill="#FF6B00"/><circle cx="740" cy="260" r="34" fill="none" stroke="#FF6B00" stroke-opacity=".5"/>'; },
      shield: function () { return '<path d="M590 60 L720 110 V220 C720 300 660 350 590 380 C520 350 460 300 460 220 V110 Z" fill="#FF6B00" fill-opacity=".12" stroke="#FF9E44" stroke-width="3"/><path d="M535 215 l42 42 l74 -84" fill="none" stroke="#FF9E44" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'; },
      grid: function () { var s = ''; for (var x = 0; x < 4; x++) for (var y = 0; y < 3; y++) s += '<rect x="' + (430 + x * 90) + '" y="' + (90 + y * 90) + '" width="76" height="76" rx="14" fill="#FF9E44" fill-opacity="' + (.12 + ((x + y) % 3) * .12) + '" stroke="#FF9E44" stroke-opacity=".6"/>'; return s; }
    };
    m = motifs[p.motif]();
    return '<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Abstract preview artwork for ' + p.title + '">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c1f27"/><stop offset="1" stop-color="#2a1608"/></linearGradient>' +
      '<pattern id="p' + i + '" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#fff" stroke-opacity=".05"/></pattern>' +
      '<radialGradient id="r' + i + '" cx=".75" cy=".3" r=".7"><stop offset="0" stop-color="#FF6B00" stop-opacity=".35"/><stop offset="1" stop-color="#FF6B00" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="800" height="450" fill="url(#' + id + ')"/><rect width="800" height="450" fill="url(#p' + i + ')"/><rect width="800" height="450" fill="url(#r' + i + ')"/>' + m +
      '<text x="40" y="410" font-family="Segoe UI,Arial,sans-serif" font-weight="900" font-size="64" fill="#fff" fill-opacity=".92" letter-spacing="-3">' + p.title.replace(/&/g, '&amp;') + '</text></svg>';
  }

  /* ---------- Render projects ---------- */
  var grid = $('#pgrid');
  PROJECTS.forEach(function (p, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pcard reveal';
    b.setAttribute('aria-haspopup', 'dialog');
    b.setAttribute('aria-label', p.title + ' — open project details');
    b.innerHTML = '<div class="pcard__art">' + art(p, i) + '</div><div class="pcard__body"><span class="pcard__no">0' + (i + 1) + ' / 0' + PROJECTS.length + '</span><h3>' + p.title + '</h3><p>' + p.desc + '</p><div class="tags">' + p.tech.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div></div>';
    b.addEventListener('click', function () { openModal(i, b); });
    grid.appendChild(b);
  });

  /* ---------- Modal ---------- */
  var modal = $('#modal'), lastFocus = null;
  function openModal(i, trigger) {
    var p = PROJECTS[i];
    lastFocus = trigger;
    $('#mArt').innerHTML = art(p, 'm' + i);
    $('#mIdx').textContent = 'PROJECT 0' + (i + 1);
    $('#mTitle').textContent = p.title;
    $('#mDesc').textContent = p.desc;
    $('#mList').innerHTML = p.points.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('#mTech').innerHTML = p.tech.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    var cta = '';
    if (p.live) cta += '<a class="btn btn--primary" href="' + p.live + '" target="_blank" rel="noopener noreferrer"><span>Live Demo</span><svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg></a>';
    if (p.repo) cta += '<a class="btn btn--ghost" href="' + p.repo + '" target="_blank" rel="noopener noreferrer"><span>GitHub Repository</span></a>';
    $('#mCta').innerHTML = cta;
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    if (typeof modal.close === 'function') modal.close(); else modal.removeAttribute('open');
  }
  modal.addEventListener('close', function () { document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); });
  $('#mClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  /* ---------- Skills ---------- */
  var sgrid = $('#sgrid');
  SKILLS.forEach(function (g) {
    var d = document.createElement('div');
    d.className = 'scard reveal';
    d.innerHTML = '<h3>' + g.cat + '</h3><ul>' + g.items.map(function (x, k) { return '<li style="--i:' + k + '">' + x + '</li>'; }).join('') + '</ul>';
    sgrid.appendChild(d);
  });

  /* ---------- Hero text split ---------- */
  $$('[data-split]').forEach(function (el, n) {
    var t = el.textContent; el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    t.split('').forEach(function (c, k) {
      var s = document.createElement('span');
      s.className = 'ch'; s.textContent = c;
      s.style.transitionDelay = (n * 0.25 + k * 0.05) + 's';
      el.appendChild(s);
    });
  });

  /* ---------- Rotating headline word ---------- */
  var words = ['software engineering', 'web development', 'problem solving', 'modern technology'];
  var swapEl = $('#swap');
  if (!reduce) {
    var wi = 0;
    setInterval(function () {
      swapEl.classList.add('out');
      setTimeout(function () { wi = (wi + 1) % words.length; swapEl.textContent = words[wi]; swapEl.classList.remove('out'); }, 350);
    }, 2800);
  }

  /* ---------- Loader ---------- */
  var pct = 0, bar = $('#loaderBar'), pctEl = $('#loaderPct'), loader = $('#loader');
  function finish() {
    if (document.body.classList.contains('ready')) return;
    loader.classList.add('done');
    document.body.classList.remove('is-loading');
    document.body.classList.add('ready');
    setTimeout(function () { loader.setAttribute('aria-hidden', 'true'); loader.style.display = 'none'; }, 1600);
  }
  var tick = setInterval(function () {
    pct = Math.min(100, pct + (pct < 70 ? 4 : 2));
    bar.style.width = pct + '%'; pctEl.textContent = pct + '%';
    if (pct >= 100) { clearInterval(tick); setTimeout(finish, 350); }
  }, reduce ? 4 : 40);
  setTimeout(finish, 6000);

  /* ---------- Reveal + skills animation ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' }) : null;
  $$('.reveal,.scard').forEach(function (el, k) {
    if (io) io.observe(el); else el.classList.add('in');
  });

  /* ---------- Nav: spy, hide on scroll, progress ---------- */
  var nav = $('#nav'), prog = $('#progress'), links = $$('[data-spy]'), toTop = $('#toTop');
  var spy = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' }) : null;
  if (spy) ['home', 'about', 'projects', 'skills', 'education', 'contact'].forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
  var lastY = 0, ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.width = (h > 0 ? y / h * 100 : 0) + '%';
      nav.classList.toggle('hide', y > lastY && y > 300 && !document.body.classList.contains('menu-open'));
      lastY = y; ticking = false;
      if (!reduce) { var sc = $('#scene'); if (sc && y < window.innerHeight * 1.2) sc.style.transform = 'translateY(calc(-50% + ' + (y * .15) + 'px))'; }
    });
  }, { passive: true });

  /* ---------- Mobile menu ---------- */
  var burger = $('#burger'), mm = $('#mobileMenu');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mm.setAttribute('aria-hidden', !open);
    if (open) nav.classList.remove('hide');
  }
  burger.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  $$('a', mm).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Footer ---------- */
  $('#year').textContent = new Date().getFullYear();
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ---------- Cursor, magnetic, tilt ---------- */
  if (finePointer && !reduce) {
    document.body.classList.add('has-cursor');
    var cur = $('#cursor'), dot = $('#cursorDot'), cx = 0, cy = 0, tx = 0, ty = 0;
    window.addEventListener('mousemove', function (e) { tx = e.clientX; ty = e.clientY; dot.style.transform = 'translate(' + tx + 'px,' + ty + 'px)'; });
    (function loop() { cx += (tx - cx) * .18; cy += (ty - cy) * .18; cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)'; requestAnimationFrame(loop); })();
    document.addEventListener('mouseover', function (e) { cur.classList.toggle('hover', !!e.target.closest('a,button,.pcard')); });

    $$('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .25) + 'px,' + ((e.clientY - r.top - r.height / 2) * .35) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
    $$('.tilt,.pcard').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transition = 'border-color .3s, box-shadow .4s';
        el.style.transform = 'perspective(900px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg) translateZ(0)';
      });
      el.addEventListener('mouseleave', function () { el.style.transition = ''; el.style.transform = ''; });
    });
  }

  /* ---------- Interactive hero background ---------- */
  var cv = $('#bg');
  if (cv && cv.getContext && !reduce) {
    var ctx = cv.getContext('2d'), W, H, pts = [], mouse = { x: -999, y: -999 }, running = true, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function size() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(90, Math.round(W * H / 14000)); pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 });
    }
    size(); window.addEventListener('resize', size);
    cv.parentNode.addEventListener('mousemove', function (e) { var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    cv.parentNode.addEventListener('mouseleave', function () { mouse.x = mouse.y = -999; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { running = e[0].isIntersecting; if (running) draw(); }).observe(cv);
    function draw() {
      if (!running) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i]; p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1;
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 120) { p.x += dx / d * 1.6; p.y += dy / d * 1.6; }
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, 6.283); ctx.fillStyle = 'rgba(255,158,68,.8)'; ctx.fill();
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j], ex = p.x - q.x, ey = p.y - q.y, dd = ex * ex + ey * ey;
          if (dd < 14400) { ctx.strokeStyle = 'rgba(255,107,0,' + (.22 * (1 - dd / 14400)) + ')'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
      }
      requestAnimationFrame(draw);
    }
    draw();
  }
})();
