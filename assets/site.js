(() => {
  'use strict';
  const pending = new WeakMap();
  function trackImage(img) {
    const token = {};
    pending.set(img, token);
    img.classList.add('is-loading');
    const finish = () => {
      if (pending.get(img) !== token) return;
      pending.delete(img);
      img.classList.remove('is-loading');
    };
    const reveal = () => {
      img.removeEventListener('load', reveal);
      img.removeEventListener('error', reveal);
      if (img.naturalWidth && img.decode) img.decode().then(finish, finish);
      else finish();
    };
    if (img.complete) reveal();
    else {
      img.addEventListener('load', reveal);
      img.addEventListener('error', reveal);
    }
  }
  document.querySelectorAll('img[src]:not(.brand img)').forEach(trackImage);

  const slider = document.getElementById('project-slider');
  const slides = slider ? Array.from(slider.querySelectorAll('.hero-slide')) : [];
  let active = 0;
  let timer = null;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Inactive slides overlap the viewport, so native lazy loading alone can fetch them all.
  function prepareSlide(index) {
    const slide = slides[index];
    const template = slide?.querySelector('template');
    if (!template) return;
    const img = template.content.querySelector('img');
    img.loading = 'eager';
    template.replaceWith(img);
    trackImage(img);
  }

  function showSlide(index) {
    if (!slides.length) return;
    active = (index + slides.length) % slides.length;
    prepareSlide(active);
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === active);
      slide.setAttribute('aria-hidden', String(i !== active));
    });
    const current = document.getElementById('slide-current');
    if (current) current.textContent = String(active + 1).padStart(2, '0');
  }
  function stopSlider() { if (timer) window.clearTimeout(timer); timer = null; }
  function startSlider() {
    stopSlider();
    if (!reduceMotion && slides.length > 1 && !document.hidden) {
      timer = window.setTimeout(() => {
        prepareSlide((active + 1) % slides.length);
        timer = window.setTimeout(() => {
          showSlide(active + 1);
          startSlider();
        }, 2000);
      }, 4500);
    }
  }
  document.getElementById('slider-prev')?.addEventListener('click', () => { showSlide(active - 1); startSlider(); });
  document.getElementById('slider-next')?.addEventListener('click', () => { showSlide(active + 1); startSlider(); });
  slider?.addEventListener('mouseenter', stopSlider);
  slider?.addEventListener('mouseleave', startSlider);
  slider?.addEventListener('focusin', stopSlider);
  slider?.addEventListener('focusout', e => { if (!slider.contains(e.relatedTarget)) startSlider(); });
  slider?.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); showSlide(active - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); showSlide(active + 1); }
  });
  document.addEventListener('visibilitychange', () => document.hidden ? stopSlider() : startSlider());
  startSlider();

  // Native modal dialog keeps keyboard focus inside the mobile drawer.
  const drawer = document.getElementById('mobile-drawer');
  const menuToggle = document.getElementById('mobile-menu-toggle');
  const menuClose = document.getElementById('mobile-menu-close');
  const compactHeader = window.matchMedia('(max-width:1240px)');
  if (drawer && menuToggle && menuClose) {
    menuToggle.addEventListener('click', () => {
      if (drawer.open) return;
      drawer.showModal();
      document.documentElement.classList.add('drawer-open');
      menuToggle.setAttribute('aria-expanded', 'true');
      menuClose.focus({preventScroll:true});
    });
    menuClose.addEventListener('click', () => drawer.close());
    drawer.addEventListener('click', event => {
      if (event.target !== drawer) return;
      const bounds = drawer.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) drawer.close();
    });
    drawer.querySelectorAll('a[href^="#"]').forEach(link => {
      link.addEventListener('click', () => drawer.close());
    });
    drawer.addEventListener('close', () => {
      document.documentElement.classList.remove('drawer-open');
      menuToggle.setAttribute('aria-expanded','false');
      if (compactHeader.matches) menuToggle.focus({preventScroll:true});
    });
    compactHeader.addEventListener('change', event => {
      if (!event.matches && drawer.open) drawer.close();
    });
  }



  // Project presentation: native dialogs, focus restoration and a nested photo viewer.
  document.querySelectorAll('.project-dialog').forEach(projectDialog => {
    const projectButtons = document.querySelectorAll(`[aria-controls="${projectDialog.id}"]`);
    const projectClose = projectDialog.querySelector('.project-close');
    const lightboxId = projectDialog.querySelector('.project-photo')?.getAttribute('aria-controls');
    const projectLightbox = document.getElementById(lightboxId);
    const projectPhotoClose = projectLightbox?.querySelector('.project-close');
    const projectLargePhoto = projectLightbox?.querySelector('img');
    if (!projectButtons.length || !projectClose || !projectPhotoClose || !projectLargePhoto) return;

    let selectedPhoto = null;
    let opener;
    projectButtons.forEach(button => button.addEventListener('click', () => {
      if (projectDialog.open) return;
      opener = button;
      projectDialog.showModal();
      document.documentElement.classList.add('project-open');
      opener?.setAttribute('aria-expanded','true');
      projectDialog.scrollTop = 0;
      projectDialog.querySelector('.project-story').scrollTop = 0;
      projectClose.focus({preventScroll:true});
    }));
    projectClose.addEventListener('click', () => projectDialog.close());
    projectDialog.addEventListener('close', () => {
      if (projectLightbox.open) projectLightbox.close();
      document.documentElement.classList.remove('project-open');
      opener?.setAttribute('aria-expanded','false');
      opener?.focus({preventScroll:true});
    });
    projectDialog.querySelectorAll('.project-photo').forEach(button => {
      button.addEventListener('click', () => {
        const img = button.querySelector('img');
        if (!img || projectLightbox.open) return;
        selectedPhoto = button;
        projectLargePhoto.src = img.getAttribute('src');
        projectLargePhoto.alt = img.alt;
        trackImage(projectLargePhoto);
        projectLightbox.showModal();
        projectPhotoClose.focus({preventScroll:true});
      });
    });
    projectPhotoClose.addEventListener('click', () => projectLightbox.close());
    projectLightbox.addEventListener('click', event => {
      if (event.target === projectLightbox) projectLightbox.close();
    });
    projectLightbox.addEventListener('close', () => {
      pending.delete(projectLargePhoto);
      projectLargePhoto.classList.remove('is-loading');
      projectLargePhoto.removeAttribute('src');
      projectLargePhoto.alt = '';
      if (projectDialog.open) selectedPhoto?.focus({preventScroll:true});
      selectedPhoto = null;
    });
  });

  // Native range input handles dragging, touch, keyboard and screen readers.
  document.querySelectorAll('.comparison').forEach(comparison => {
    const control = comparison.querySelector('.comparison-control');
    if (!control) return;
    const render = () => comparison.style.setProperty('--comparison-position', control.value + '%');
    control.addEventListener('input', render);
    control.addEventListener('change', render);
    render();
  });


  // Static preview only: don't collect or transmit data from the staging form.
  document.getElementById('contact-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const note = document.getElementById('contact-error');
    if (note) {
      note.hidden = false;
      note.scrollIntoView({behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest'});
    }
  });
})();
