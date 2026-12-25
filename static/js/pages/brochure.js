(() => {
  const book = document.getElementById('bl-book');
  if (!book) return;

  const leaves = Array.from(book.querySelectorAll('.bl-leaf'));
  const prevBtn = document.getElementById('bl-brochure-prev');
  const nextBtn = document.getElementById('bl-brochure-next');
  const labelEl = document.getElementById('bl-brochure-label');
  const dotsWrap = document.getElementById('bl-brochure-dots');

  const totalSpreads = leaves.length;
  let current = 0; // 0 = Cover, 1..totalSpreads-1 = Spreads, totalSpreads = Back Cover

  const labels = [
    book.dataset.labelCover || 'Bìa',
    book.dataset.labelS1 || 'Trang 2 – 3',
    book.dataset.labelS2 || 'Trang 4 – 5',
    book.dataset.labelS3 || 'Trang 6 – 7',
    book.dataset.labelEnd || 'Bìa sau',
  ];

  // Build indicator dots
  const dots = [];
  for (let i = 0; i <= totalSpreads; i++) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'bl-dot';
    dot.setAttribute('aria-label', labels[i] || `${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
    dots.push(dot);
  }

  function render() {
    if (current === 0) {
      book.dataset.state = 'cover';
    } else if (current === totalSpreads) {
      book.dataset.state = 'end';
    } else {
      book.dataset.state = 'open';
    }

    leaves.forEach((leaf, idx) => {
      const flipped = idx < current;
      leaf.classList.toggle('is-flipped', flipped);
      const zOrder = flipped ? idx + 1 : totalSpreads - idx;
      leaf.style.zIndex = zOrder;
      // Explicit 3D Z-offset prevents z-fighting / wrong face bleed in Chrome preserve-3d
      const zOffset = (flipped ? idx : totalSpreads - idx) * 1.5;
      leaf.style.transform = flipped
        ? `rotateY(-180deg) translateZ(${-zOffset}px)`
        : `rotateY(0deg) translateZ(${zOffset}px)`;
    });

    labelEl.textContent = labels[current] || `${current + 1}`;
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === totalSpreads;
    dots.forEach((d, idx) => d.setAttribute('aria-current', idx === current ? 'true' : 'false'));
  }

  function goTo(step) {
    current = Math.max(0, Math.min(totalSpreads, step));
    render();
  }

  leaves.forEach((leaf, idx) => {
    leaf.addEventListener('click', (e) => {
      if (e.target.closest('a, button')) return;
      if (window.matchMedia('(max-width: 820px)').matches) return;
      if (idx < current) {
        goTo(current - 1);
      } else {
        goTo(current + 1);
      }
    });
  });

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') goTo(current + 1);
    if (e.key === 'ArrowLeft') goTo(current - 1);
  });

  render();
})();
