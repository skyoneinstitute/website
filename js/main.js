/* ==========================================================================
   SKY ONE INSTITUTE - CORE JAVASCRIPT (v2)
   Fixes: Continuous testimonial autoplay + hover pause, strict category
   filtering, WhatsApp form notification, hero social icons.
   ========================================================================== */

/* Owner WhatsApp number — change this to update notifications */
const OWNER_WHATSAPP = '919042646977';

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initMobileMenu();
  initActiveNavLinks();
  initScrollReveal();
  initStatsCounter();
  initTestimonialsSlider();
  initVideoMarquee();
  // Courses & Testimonials pages share .course-item class
  initCategoryFilter('.course-item', '.filter-container .filter-btn[data-filter]');
  // Gallery page uses .gallery-item-card class
  initCategoryFilter('.gallery-item-card', '.filter-container .filter-btn[data-filter]');
  initGalleryLightbox();
  initContactFormValidation();
  initBookingModal();
  initBackToTop();
});


/* ==========================================================================
   1. STICKY HEADER
   ========================================================================== */
function initHeaderScroll() {
  const header = document.querySelector('.header');
  if (!header) return;
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 50);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ==========================================================================
   2. MOBILE NAVIGATION MENU
   ========================================================================== */
function initMobileMenu() {
  const burger   = document.querySelector('.burger-menu');
  const navMenu  = document.querySelector('.nav-menu');
  const navLinks = document.querySelectorAll('.nav-link');
  if (!burger || !navMenu) return;

  const close = () => {
    burger.classList.remove('active');
    navMenu.classList.remove('active');
    document.body.style.overflow = '';
  };

  burger.addEventListener('click', () => {
    const open = navMenu.classList.toggle('active');
    burger.classList.toggle('active', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });

  navLinks.forEach(link => link.addEventListener('click', close));

  document.addEventListener('click', e => {
    if (navMenu.classList.contains('active') &&
        !navMenu.contains(e.target) &&
        !burger.contains(e.target)) close();
  });
}

/* ==========================================================================
   3. ACTIVE NAV LINKS
   ========================================================================== */
function initActiveNavLinks() {
  const navLinks   = document.querySelectorAll('.nav-link');
  const currentPath = window.location.pathname;
  navLinks.forEach(link => {
    const href = link.getAttribute('href') || '';
    const active =
      (currentPath.endsWith('/') || currentPath.endsWith('index.html')) && (href === 'index.html' || href === '/') ||
      currentPath.includes(href) && href !== 'index.html';
    link.classList.toggle('active', active);
  });
}

/* ==========================================================================
   4. SCROLL REVEAL
   ========================================================================== */
function initScrollReveal() {
  const els = document.querySelectorAll('.reveal-on-scroll');
  if (!els.length) return;
  const obs = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
  els.forEach(el => obs.observe(el));
}

/* ==========================================================================
   5. STATISTICS COUNTER
   ========================================================================== */
function initStatsCounter() {
  const statsSection = document.querySelector('.stats');
  const statNumbers  = document.querySelectorAll('.stat-number');
  if (!statsSection || !statNumbers.length) return;
  let animated = false;

  const animateCounters = () => {
    statNumbers.forEach(stat => {
      const target   = parseInt(stat.getAttribute('data-target'), 10);
      const suffix   = stat.getAttribute('data-suffix') || '';
      const duration = 2000;
      const startTime = performance.now();
      const update = now => {
        const t = Math.min((now - startTime) / duration, 1);
        stat.textContent = Math.floor(t * (2 - t) * target) + suffix;
        if (t < 1) requestAnimationFrame(update);
        else stat.textContent = target + suffix;
      };
      requestAnimationFrame(update);
    });
  };

  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      animateCounters();
      obs.disconnect();
    }
  }, { threshold: 0.4 });
  obs.observe(statsSection);
}

/* ==========================================================================
   6. TESTIMONIALS SLIDER — continuous, pause on hover/touch
   ========================================================================== */
function initTestimonialsSlider() {
  const container     = document.querySelector('.testimonial-carousel-container');
  const track         = document.querySelector('.testimonial-track');
  const slides        = document.querySelectorAll('.testimonial-slide');
  const dotsContainer = document.querySelector('.carousel-nav');
  if (!container || !track || !slides.length) return;

  let currentIndex = 0;
  let timer = null;

  /* ----- dots ----- */
  dotsContainer.innerHTML = '';
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    dot.addEventListener('click', () => { goTo(i); resetTimer(); });
    dotsContainer.appendChild(dot);
  });
  const dots = dotsContainer.querySelectorAll('.carousel-dot');

  /* ----- navigation ----- */
  const goTo = idx => {
    currentIndex = (idx + slides.length) % slides.length;
    track.style.transform = `translateX(-${currentIndex * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === currentIndex));
  };

  /* ----- autoplay ----- */
  const start = () => {
    if (timer) return;
    timer = setInterval(() => goTo(currentIndex + 1), 4500);
  };
  const stop  = () => { clearInterval(timer); timer = null; };
  const resetTimer = () => { stop(); start(); };

  /* pause on hover */
  container.addEventListener('mouseenter', stop);
  container.addEventListener('mouseleave', start);

  /* pause on touch hold, resume on release */
  container.addEventListener('touchstart', stop, { passive: true });
  container.addEventListener('touchend',   () => { resetTimer(); }, { passive: true });

  /* swipe */
  let startX = 0;
  track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend',   e => {
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) goTo(currentIndex + (diff > 0 ? 1 : -1));
    resetTimer();
  });

  start();
}

/* ==========================================================================
   7. GENERIC CATEGORY FILTER
   Works for both the courses page AND the gallery page AND testimonials.
   Call it once per filter group on the page.
   ========================================================================== */
/* ==========================================================================
   7. GENERIC CATEGORY FILTER (OPTIMIZED FOR ZERO LAG)
   ========================================================================== */
function initCategoryFilter(itemSelector, btnSelector) {
  const buttons = document.querySelectorAll(btnSelector);
  const items   = document.querySelectorAll(itemSelector);
  if (!buttons.length || !items.length) return;

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      // 1. Instantly swap active button states
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      // 2. Filter items instantly using a utility utility class
      items.forEach(item => {
        const cat = item.getAttribute('data-category') || '';
        
        if (filter === 'all' || cat === filter) {
          item.classList.remove('hidden');
        } else {
          item.classList.add('hidden');
        }
      });
    });
  });


  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      items.forEach(item => {
        const cat = item.getAttribute('data-category') || '';
        if (filter === 'all' || cat === filter) {
          show(item);
        } else {
          hide(item);
        }
      });
    });
  });
}

/* ==========================================================================
   8. GALLERY LIGHTBOX
   ========================================================================== */
function initGalleryLightbox() {
  const galleryItems = document.querySelectorAll('.gallery-item.gallery-item-card');
  if (!galleryItems.length) return;

  // build lightbox once
  let lightbox = document.querySelector('.lightbox');
  if (!lightbox) {
    lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.innerHTML = `
      <div class="lightbox-content">
        <button class="lightbox-close" aria-label="Close Lightbox">&times;</button>
        <img class="lightbox-img" src="" alt="Lightbox View">
        <div class="lightbox-caption"></div>
      </div>`;
    document.body.appendChild(lightbox);
  }

  const img     = lightbox.querySelector('.lightbox-img');
  const caption = lightbox.querySelector('.lightbox-caption');
  const closeBtn= lightbox.querySelector('.lightbox-close');

  galleryItems.forEach(item => {
    const box = item.querySelector('.gallery-image-box');
    if (!box) return;
    box.style.cursor = 'pointer';
    box.addEventListener('click', () => {
      const src   = box.querySelector('img')?.src || '';
      const title = item.querySelector('.gallery-title')?.textContent || '';
      img.src = src;
      caption.textContent = title;
      lightbox.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  });

  const close = () => { lightbox.classList.remove('active'); document.body.style.overflow = ''; };
  closeBtn.addEventListener('click', close);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

/* ==========================================================================
   9. CONTACT FORM VALIDATION + WHATSAPP NOTIFICATION
   ========================================================================== */
function initContactFormValidation() {
  const form = document.getElementById('contactForm');
  if (!form) return;
  // Find the alert-success element — it lives in the same .form-panel as the form
  const panel = form.closest('.form-panel') || form.parentElement;
  const successAlert = panel ? panel.querySelector('.alert-success') : null;


  form.addEventListener('submit', e => {
    e.preventDefault();

    const nameInput    = document.getElementById('name');
    const emailInput   = document.getElementById('email');
    const phoneInput   = document.getElementById('phone');
    const messageInput = document.getElementById('message');
    const interestSel  = document.getElementById('interest');
    const submitBtn    = form.querySelector('button[type="submit"]');

    let valid = true;

    if (!nameInput.value.trim())          { setErr(nameInput, 'Name is required'); valid = false; } else clearErr(nameInput);
    if (!emailInput.value.trim())         { setErr(emailInput, 'Email is required'); valid = false; }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) { setErr(emailInput, 'Enter a valid email'); valid = false; }
    else clearErr(emailInput);
    const rawPhone = phoneInput.value.replace(/\s+/g, '');
    if (!rawPhone)                        { setErr(phoneInput, 'Phone number is required'); valid = false; }
    else if (!/^[6-9]\d{9}$/.test(rawPhone)) { setErr(phoneInput, 'Enter a valid 10-digit number'); valid = false; }
    else clearErr(phoneInput);
    if (!messageInput.value.trim())       { setErr(messageInput, 'Message cannot be empty'); valid = false; } else clearErr(messageInput);

    if (!valid) return;

    const orig = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    setTimeout(() => {
      submitBtn.disabled = false;
      submitBtn.innerHTML = orig;
      form.reset();

      // Show success alert
      if (successAlert) {
        successAlert.style.display = 'flex';
        successAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => { successAlert.style.display = 'none'; }, 8000);
      }

      // WhatsApp notification to owner
      const interest = interestSel ? interestSel.value : 'Not specified';
      const msg = encodeURIComponent(
        `📌 *New Enquiry - Sky One Institute*\n\n` +
        `👤 Name: ${nameInput.value.trim()}\n` +
        `📱 Phone: ${rawPhone}\n` +
        `📧 Email: ${emailInput.value.trim()}\n` +
        `📚 Interest: ${interest}\n` +
        `💬 Message: ${messageInput.value.trim()}`
      );
      window.open(`https://wa.me/${OWNER_WHATSAPP}?text=${msg}`, '_blank');
    }, 1200);
  });

  function setErr(input, msg) {
    const grp = input.parentElement;
    input.classList.add('form-control-error');
    let el = grp.querySelector('.error-message');
    if (!el) { el = document.createElement('div'); el.className = 'error-message'; grp.appendChild(el); }
    el.textContent = msg;
  }
  function clearErr(input) {
    input.classList.remove('form-control-error');
    const el = input.parentElement.querySelector('.error-message');
    if (el) el.remove();
  }
}

/* ==========================================================================
   10. APPOINTMENT MODAL + WHATSAPP NOTIFICATION
   ========================================================================== */
function initBookingModal() {
  const triggers = document.querySelectorAll('.btn-booking-trigger, a[href="https://your-booking-link.com"]');
  if (!triggers.length) return;

  let modal = document.querySelector('#bookingModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'bookingModal';
    modal.innerHTML = `
      <div class="modal-container">
        <div class="modal-header">
          <h3>📅 Book an Appointment</h3>
          <button class="modal-close" aria-label="Close">&times;</button>
        </div>
        <div class="modal-body">
          <form id="modalEnquiryForm">
            <div class="alert-success modal-alert" style="display:none;background:#DCFCE7;border:1px solid #BBF7D0;color:#166534;padding:12px;border-radius:6px;margin-bottom:15px;font-size:0.9rem;">
              ✓ Appointment submitted! We will contact you shortly.
            </div>
            <div class="form-group">
              <label for="modalName">Full Name *</label>
              <input type="text" id="modalName" class="form-control" placeholder="Your full name" required>
            </div>
            <div class="form-group">
              <label for="modalPhone">Mobile Number *</label>
              <input type="tel" id="modalPhone" class="form-control" placeholder="10-digit mobile number" required>
            </div>
            <div class="form-group">
              <label for="modalCourse">Interested Program *</label>
              <select id="modalCourse" class="form-control" style="background:#fff;" required>
                <option value="" disabled selected>Select a program</option>
                <option>Full Stack Web Development</option>
                <option>Java Programming</option>
                <option>C / C++ Programming</option>
                <option>MS Excel &amp; Office Tools</option>
                <option>Adobe Photoshop</option>
                <option>Video Editing</option>
                <option>Basic Computers</option>
                <option>UPSC Civil Services Coaching</option>
                <option>Railway Exams (RRB)</option>
                <option>TRB Teacher Recruitment</option>
                <option>School Tuition (Class X, XI, XII)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="modalDate">Preferred Date</label>
              <input type="date" id="modalDate" class="form-control">
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;margin-top:8px;">Submit Appointment</button>
          </form>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }

  const closeBtn  = modal.querySelector('.modal-close');
  const form      = modal.querySelector('#modalEnquiryForm');
  const alertEl   = modal.querySelector('.modal-alert');

  const open = () => {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    // Pre-fill tomorrow's date
    const d = new Date(); d.setDate(d.getDate() + 1);
    modal.querySelector('#modalDate').value = d.toISOString().split('T')[0];
  };

  const close = () => {
    modal.classList.remove('active');
    document.body.style.overflow = '';
    form.reset();
    alertEl.style.display = 'none';
  };

  triggers.forEach(btn => btn.addEventListener('click', e => { e.preventDefault(); open(); }));
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('active')) close(); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const name   = modal.querySelector('#modalName').value.trim();
    const phone  = modal.querySelector('#modalPhone').value.replace(/\s+/g, '');
    const course = modal.querySelector('#modalCourse').value;
    const date   = modal.querySelector('#modalDate').value;
    const sub    = form.querySelector('[type="submit"]');

    if (!name)                           { alert('Please enter your name.'); return; }
    if (!/^[6-9]\d{9}$/.test(phone))    { alert('Please enter a valid 10-digit mobile number.'); return; }
    if (!course)                         { alert('Please select a program.'); return; }

    sub.disabled = true;
    sub.textContent = 'Submitting…';

    setTimeout(() => {
      sub.disabled = false;
      sub.textContent = 'Submit Appointment';
      alertEl.style.display = 'block';

      // Send WhatsApp message to owner
      const msg = encodeURIComponent(
        `📌 *New Appointment - Sky One Institute*\n\n` +
        `👤 Name: ${name}\n` +
        `📱 Phone: ${phone}\n` +
        `📚 Course: ${course}\n` +
        `📅 Date: ${date || 'Not specified'}`
      );
      window.open(`https://wa.me/${OWNER_WHATSAPP}?text=${msg}`, '_blank');

      setTimeout(close, 3500);
    }, 1000);
  });
}

/* ==========================================================================
   11. BACK TO TOP
   ========================================================================== */
function initBackToTop() {
  const btn = document.querySelector('.btn-back-to-top');
  if (!btn) return;
  window.addEventListener('scroll', () => btn.classList.toggle('show', window.scrollY > 300), { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ==========================================================================
   12. VIDEO TESTIMONIALS MARQUEE — right-to-left auto-scroll
       • Runs continuously using CSS animation
       • Pauses on mouse-down or touch-start (hold to pause)
       • Resumes on mouse-up, mouse-leave, or touch-end
   ========================================================================== */
function initVideoMarquee() {
  const section = document.querySelector('.video-testimonials');
  if (!section) return;

  const originalGrid = section.querySelector('.video-grid');
  if (!originalGrid) return;

  /* Wrap the grid in a marquee track */
  const wrapper = document.createElement('div');
  wrapper.className = 'marquee-wrapper';
  wrapper.setAttribute('aria-label', 'Video testimonials auto-scroll');

  const track = document.createElement('div');
  track.className = 'marquee-track';

  /* Clone all cards — duplicate for seamless loop */
  const cards = Array.from(originalGrid.querySelectorAll('.video-card'));
  if (!cards.length) return;

  /* Move original cards into the track */
  cards.forEach(card => {
    card.classList.remove('reveal-on-scroll', 'reveal-slide-up', 'reveal-delay-1', 'reveal-delay-2', 'reveal-delay-3');
    track.appendChild(card);
  });

  /* Clone set for seamless infinite loop */
  cards.forEach(card => {
    const clone = card.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    track.appendChild(clone);
  });

  wrapper.appendChild(track);
  originalGrid.replaceWith(wrapper);

  /* Pause on hold (mouse or touch), resume on release */
  const pause  = () => track.style.animationPlayState = 'paused';
  const resume = () => track.style.animationPlayState = 'running';

  wrapper.addEventListener('mousedown',   pause,  { passive: true });
  wrapper.addEventListener('mouseup',     resume, { passive: true });
  wrapper.addEventListener('mouseleave',  resume, { passive: true });
  wrapper.addEventListener('touchstart',  pause,  { passive: true });
  wrapper.addEventListener('touchend',    resume, { passive: true });
  wrapper.addEventListener('touchcancel', resume, { passive: true });
}
