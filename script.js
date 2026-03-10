(() => {
  const THEME_KEY = "portfolioTheme";

  const html = document.documentElement;
  const toggleBtn = document.getElementById("themeToggle");
  const toggleIcon = document.getElementById("themeToggleIcon");
  const toggleText = document.getElementById("themeToggleText");
  const yearEl = document.getElementById("year");

  function getPreferredTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(theme) {
    html.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);

    const isDark = theme === "dark";
    if (toggleIcon) toggleIcon.className = isDark ? "bi bi-sun" : "bi bi-moon-stars";
    if (toggleText) toggleText.textContent = isDark ? "Light" : "Dark";
    if (toggleBtn) toggleBtn.setAttribute("aria-label", isDark ? "Toggle light mode" : "Toggle dark mode");
  }

  function setupThemeToggle() {
    applyTheme(getPreferredTheme());
    toggleBtn?.addEventListener("click", () => {
      const current = html.getAttribute("data-theme") === "dark" ? "dark" : "light";
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  function setupActiveNavOnScroll() {
    const links = Array.from(document.querySelectorAll('.navbar a.nav-link[href^="#"]'));
    const ids = links
      .map((a) => (a.getAttribute("href") || "").slice(1))
      .filter(Boolean);
    const sections = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const byId = new Map(links.map((a) => [(a.getAttribute("href") || "").slice(1), a]));

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
        if (!visible) return;

        const id = visible.target.id;
        byId.forEach((a) => a.classList.remove("active"));
        byId.get(id)?.classList.add("active");
      },
      {
        root: null,
        threshold: [0.25, 0.35, 0.5, 0.65],
      }
    );

    sections.forEach((s) => obs.observe(s));
  }

  function setupSmoothScrollingAndCollapse() {
    const nav = document.querySelector(".navbar");
    const collapseEl = document.getElementById("navbarNav");

    const links = Array.from(document.querySelectorAll('a.nav-link[href^="#"], a.btn[href^="#"]'));
    links.forEach((a) => {
      a.addEventListener("click", (e) => {
        const href = a.getAttribute("href");
        if (!href || !href.startsWith("#")) return;
        const id = href.slice(1);
        const target = document.getElementById(id);
        if (!target) return;

        e.preventDefault();

        const navH = nav?.offsetHeight || 0;
        const y = target.getBoundingClientRect().top + window.scrollY - navH + 6;
        window.scrollTo({ top: y, behavior: "smooth" });

        if (collapseEl && window.bootstrap?.Collapse) {
          const instance = window.bootstrap.Collapse.getOrCreateInstance(collapseEl, { toggle: false });
          instance.hide();
        }
      });
    });
  }

  function setupScrollReveal() {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const candidates = document.querySelectorAll(
      [
        ".section-title",
        ".card-surface",
        ".mini-card",
        ".hero-visual",
        ".contact-item",
        ".footer .row",
      ].join(",")
    );

    candidates.forEach((el) => el.classList.add("reveal"));

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("is-visible");
          obs.unobserve(e.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
    );

    candidates.forEach((el) => obs.observe(el));
  }

  function setupElectronLines() {
    const canvas = document.getElementById("electronCanvas");
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!canvas || reduceMotion) return;

    const ctx = canvas.getContext("2d");
    const particles = [];
    const maxParticles = window.innerWidth < 768 ? 40 : 75;
    // تتحرك لوحدها دايمًا، وتتهرب بس لما الماوس يقرب
    let mouse = { x: null, y: null };
    let width = 0;
    let height = 0;
    let animationId = null;

    function resize() {
      width = canvas.width = window.innerWidth * window.devicePixelRatio;
      height = canvas.height = window.innerHeight * window.devicePixelRatio;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    }

    function createParticle() {
      const speedBase = 1.25;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * speedBase,
        vy: (Math.random() - 0.5) * speedBase,
        // تكبير حجم الإلكترون قليلًا
        radius: 1.8 + Math.random() * 1.6,
      };
    }

    function initParticles() {
      particles.length = 0;
      const count = maxParticles;
      for (let i = 0; i < count; i++) {
        particles.push(createParticle());
      }
    }

    function update() {
      ctx.clearRect(0, 0, width, height);

      const linkDistance = window.innerWidth < 768 ? 130 : 190;
      const mouseRadius = 130;

      // حدد الإلكترونات القريبة من الماوس عشان بس هي اللي تهرب
      let nearby = [];
      if (mouse.x !== null && mouse.y !== null) {
        const mx = mouse.x * window.devicePixelRatio;
        const my = mouse.y * window.devicePixelRatio;
        const radiusSq = (mouseRadius * window.devicePixelRatio) ** 2;
        for (const p of particles) {
          const dx = p.x - mx;
          const dy = p.y - my;
          const distSq = dx * dx + dy * dy;
          if (distSq < radiusSq && distSq > 0.01) {
            nearby.push({ p, distSq });
          }
        }
        // خُد أقرب مجموعة فقط عشان الإحساس يكون "مجموعة" حوالين الماوس
        nearby.sort((a, b) => a.distSq - b.distSq);
        nearby = nearby.slice(0, 18);
      }

      // Update positions
      for (const p of particles) {
        const isNear =
          nearby.length && mouse.x !== null && mouse.y !== null
            ? nearby.some((item) => item.p === p)
            : false;

        // jitter أكبر عشان السرعة تبان أوضح (بس للإلكترونات البعيدة عن الماوس)
        if (!isNear) {
          p.vx += (Math.random() - 0.5) * 0.075;
          p.vy += (Math.random() - 0.5) * 0.075;
        }

        // Electron-style repulsion فقط للإلكترونات اللي في المجموعة القريبة
        if (isNear && mouse.x !== null && mouse.y !== null) {
          const match = nearby.find((item) => item.p === p);
          if (match) {
            const dx = p.x - mouse.x * window.devicePixelRatio;
            const dy = p.y - mouse.y * window.devicePixelRatio;
            const distSq = match.distSq;
            const dist = Math.sqrt(distSq);
            const invDist = 1 / dist;
            const radiusSq = (mouseRadius * window.devicePixelRatio) ** 2;
            const force = -1.15;
            const factor = (force * (radiusSq - distSq)) / radiusSq;

            // دفعة سريعة في جزء من الثانية (إتجاه خارج الماوس)
            p.vx += (dx * invDist) * factor * 0.16;
            p.vy += (dy * invDist) * factor * 0.16;

            // تأكد إن السرعة مش رايحة ناحية الماوس (منع الجذب)
            const toMouseX = mouse.x * window.devicePixelRatio - p.x;
            const toMouseY = mouse.y * window.devicePixelRatio - p.y;
            const dot = p.vx * toMouseX + p.vy * toMouseY;
            if (dot > 0) {
              const lenSq = toMouseX * toMouseX + toMouseY * toMouseY || 1;
              const projFactor = dot / lenSq;
              // شيل أي كومبوننت للسرعة في اتجاه الماوس
              p.vx -= projFactor * toMouseX * 1.2;
              p.vy -= projFactor * toMouseY * 1.2;
            }

            // لو قريب جدًا من الماوس حركه مسافة صغيرة فورية
            if (dist < 32 * window.devicePixelRatio) {
              const push = 26 * window.devicePixelRatio;
              p.x += (dx * invDist) * push;
              p.y += (dy * invDist) * push;
            }
          }
        }

        // friction خفيف للحفاظ على سرعة عالية بدون انفلات
        p.vx *= 0.999;
        p.vy *= 0.999;

        p.x += p.vx;
        p.y += p.vy;

        // Bounds مع التفاف ناعم بدلاً من الارتداد
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;
      }

      // Draw connections (electron lines)
      ctx.lineWidth = 0.7;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p1 = particles[i];
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.hypot(dx, dy);
          if (dist < linkDistance * window.devicePixelRatio) {
            const alpha = 1 - dist / (linkDistance * window.devicePixelRatio);
            // ذهبي ناعم للخطوط
            ctx.strokeStyle = `rgba(212, 175, 55, ${0.28 * alpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.x / window.devicePixelRatio, p1.y / window.devicePixelRatio);
            ctx.lineTo(p2.x / window.devicePixelRatio, p2.y / window.devicePixelRatio);
            ctx.stroke();
          }
        }
      }

      // Draw particles (electrons)
      for (const p of particles) {
        ctx.beginPath();
        // ذهبي لامع خفيف للإلكترونات
        ctx.fillStyle = "rgba(242, 208, 107, 0.9)";
        ctx.arc(
          p.x / window.devicePixelRatio,
          p.y / window.devicePixelRatio,
          p.radius,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      animationId = requestAnimationFrame(update);
    }

    function handleMove(e) {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    }

    function handleLeave() {
      mouse.x = null;
      mouse.y = null;
    }

    resize();
    initParticles();
    animationId = requestAnimationFrame(update);

    window.addEventListener("resize", () => {
      resize();
      initParticles();
    });
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerleave", handleLeave);

    window.addEventListener("beforeunload", () => {
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerleave", handleLeave);
    });
  }

  function init() {
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
    setupThemeToggle();
    setupSmoothScrollingAndCollapse();
    setupActiveNavOnScroll();
    setupScrollReveal();
    setupElectronLines();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

