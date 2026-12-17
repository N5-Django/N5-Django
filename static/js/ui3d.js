(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 0. Center Loading Spinner Overlay (khi chuyển trang hoặc mạng chậm)
  const loader = document.getElementById('bl-page-loader');
  if (loader) {
    const showLoader = () => loader.classList.add('is-visible');
    const hideLoader = () => loader.classList.remove('is-visible');

    window.addEventListener('load', hideLoader);
    window.addEventListener('pageshow', hideLoader);

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      if (
        !href ||
        href.startsWith('#') ||
        href.startsWith('tel:') ||
        href.startsWith('mailto:') ||
        href.startsWith('javascript:') ||
        link.hasAttribute('download') ||
        link.target === '_blank' ||
        e.ctrlKey || e.metaKey || e.shiftKey
      ) {
        return;
      }
      showLoader();
    });

    document.addEventListener('submit', () => {
      showLoader();
    });
  }

  // 1. 3D Hero Carousel
  const stages = document.querySelectorAll('[data-hero-carousel]');
  stages.forEach((stage) => {
    const slides = Array.from(stage.querySelectorAll('[data-hero-slide]'));
    const dots = Array.from(stage.querySelectorAll('[data-hero-dot]'));
    const prevBtn = stage.querySelector('[data-hero-prev]');
    const nextBtn = stage.querySelector('[data-hero-next]');
    if (slides.length <= 1) return;

    let current = 0;
    let timer = null;

    const showSlide = (idx) => {
      current = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
    };

    const startAuto = () => {
      if (reducedMotion) return;
      stopAuto();
      timer = window.setInterval(() => showSlide(current + 1), 5500);
    };

    const stopAuto = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    prevBtn?.addEventListener('click', () => {
      showSlide(current - 1);
      startAuto();
    });
    nextBtn?.addEventListener('click', () => {
      showSlide(current + 1);
      startAuto();
    });
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        showSlide(i);
        startAuto();
      });
    });

    stage.addEventListener('mouseenter', stopAuto);
    stage.addEventListener('mouseleave', startAuto);
    startAuto();
  });

  // 2. Interactive 3D Tilt on Promo Cards
  if (!reducedMotion) {
    document.querySelectorAll('.bl-card-3d').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateY(-6px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  // 3. Chặn nhập chữ vào các ô chỉ nhận số (vd: Số điện thoại)
  document.querySelectorAll('input[data-digits-only="1"]').forEach((input) => {
    const sanitize = () => {
      const maxLen = parseInt(input.getAttribute('maxlength') || '11', 10);
      const cleaned = input.value.replace(/\D+/g, '').slice(0, maxLen);
      if (input.value !== cleaned) {
        input.value = cleaned;
      }
    };
    input.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 && !/^\d$/.test(e.key)) {
        e.preventDefault();
      }
    });
    input.addEventListener('input', sanitize);
    input.addEventListener('paste', () => window.setTimeout(sanitize, 0));
  });
})();
