// Restore the floating header on back/forward navigation too.
const header = document.querySelector('.site-header');

if (header) {
  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 16);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('pageshow', updateHeader);
}

// Contact form handling 
const form = document.getElementById('contact-form');

if (form) {
  const result = document.getElementById('form-result');
  const subject = form.elements.namedItem('subject');
  if (subject && !subject.value && new URLSearchParams(location.search).get('asunto') === 'asesoria-tecnica') {
    subject.value = 'Asesoría técnica';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // Block submission if the captcha hasn't been completed
    const captchaField = form.querySelector('textarea[name="h-captcha-response"]');
    if (!captchaField || !captchaField.value) {
      result.textContent = 'Complete el CAPTCHA antes de enviar el mensaje.';
      result.className = 'form-result error';
      return;
    }

    result.textContent = 'Enviando…';
    result.className = 'form-result';

    const formData = new FormData(form);
    const payload = Object.fromEntries(formData);

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        const data = await response.json();
        if (response.ok && data.success) {
          result.textContent = "Gracias. Hemos recibido su mensaje.";
          result.classList.add('success');
          form.reset();
        } else {
          result.textContent = data.message || 'No se pudo enviar el mensaje. Inténtelo de nuevo.';
          result.classList.add('error');
        }
      })
      .catch(() => {
        result.textContent = 'Revise su conexión e intente enviar el mensaje de nuevo.';
        result.classList.add('error');
      });
  });
}

// Active nav link
const navLinks = document.querySelectorAll('.navigation > ul > li > a');
navLinks.forEach(link => {
    if (link.pathname === window.location.pathname) {
        link.classList.add('active');
    }
});

// footer year
const year = document.getElementById('year'); if(year) year.textContent = new Date().getFullYear();
const photoDialog=document.querySelector('.alper-lightbox');document.querySelectorAll('[data-photo]').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();const img=photoDialog.querySelector('img');img.src=button.dataset.photo;img.alt=button.querySelector('img').alt;photoDialog.showModal();}));photoDialog?.querySelector('button').addEventListener('click',()=>photoDialog.close());photoDialog?.addEventListener('click',e=>{if(e.target===photoDialog)photoDialog.close();});

// Accessible mobile navigation; desktop service dropdown remains available.
const menuButton=document.querySelector('.alper-menu');const mobileNav=document.querySelector('#alper-nav');
function closeMenu(returnFocus=false){menuButton?.setAttribute('aria-expanded','false');mobileNav?.classList.remove('is-open');if(returnFocus)menuButton?.focus();}
menuButton?.addEventListener('click',()=>{const open=menuButton.getAttribute('aria-expanded')!=='true';menuButton.setAttribute('aria-expanded',String(open));mobileNav.classList.toggle('is-open',open);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuButton?.getAttribute('aria-expanded')==='true')closeMenu(true);});
mobileNav?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeMenu();});
matchMedia('(min-width: 801px)').addEventListener('change',()=>closeMenu());

// Progressive enhancement: visible content remains available without motion or JS.

// No mailing-list backend is configured: never display a false success.
document.querySelectorAll('.newsletter-form').forEach(form=>{const status=document.createElement('p');status.className='newsletter-status';status.setAttribute('role','status');form.append(status);form.addEventListener('submit',event=>{event.preventDefault();status.textContent='La suscripción en línea aún no está disponible. Escríbanos a alperpowerservices@gmail.com para solicitar novedades.';});});

// Animate only on entry: content is never permanently hidden while waiting.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const revealTargets=document.querySelectorAll('.split-inner,.service-detail-inner,.markets-inner>h2,.market-item,.cert-item,.alper-purpose-grid article,.alper-values li,.ab-story-inner,.ab-why-card,.ab-cert-card,.ab-area-inner,.cta-banner-inner,.ab-cta-inner,.contact-info');
let scrollObserver;
function configureReveals(){scrollObserver?.disconnect();revealTargets.forEach(el=>el.classList.remove('scroll-arrival'));if(motionPreference.matches||!('IntersectionObserver' in window))return;scrollObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){if(entry.target.getBoundingClientRect().top>0&&!entry.target.contains(document.activeElement))entry.target.classList.add('scroll-arrival');scrollObserver.unobserve(entry.target);}});},{threshold:0,rootMargin:'0px 0px -24px 0px'});revealTargets.forEach(el=>scrollObserver.observe(el));}
configureReveals();motionPreference.addEventListener('change',configureReveals);
document.addEventListener('focusin',e=>e.target.closest('.scroll-arrival')?.classList.remove('scroll-arrival'));

// Defer the film until the hero is visible. Remember a manual pause across scrolls.
const heroVideo = document.querySelector('.hero-video');
const playback = document.querySelector('.hero-playback');
if (heroVideo && playback && heroVideo.canPlayType('video/mp4')) {
  const autoPlayAllowed = () => !motionPreference.matches && !navigator.connection?.saveData;
  let wantsPlayback = autoPlayAllowed();
  let onScreen = !('IntersectionObserver' in window);

  function updateControl() {
    const playing = !heroVideo.paused;
    const label = playing ? 'Pausar video de fondo' : 'Reproducir video de fondo';
    playback.classList.toggle('playing', playing);
    playback.setAttribute('aria-label', label);
    playback.title = label;
  }

  function syncVideo() {
    if (!wantsPlayback || !onScreen || document.hidden || heroVideo.error) {
      if (!heroVideo.paused) heroVideo.pause();
      return;
    }
    if (!heroVideo.src) heroVideo.src = heroVideo.dataset.src;
    heroVideo.muted = true;
    heroVideo.play().catch(error => {
      if (error.name === 'AbortError') return;
      wantsPlayback = false;
      updateControl();
    });
  }

  heroVideo.addEventListener('play', updateControl);
  heroVideo.addEventListener('pause', updateControl);
  heroVideo.addEventListener('playing', () => heroVideo.classList.add('ready'));
  heroVideo.addEventListener('error', () => {
    heroVideo.classList.remove('ready');
    playback.hidden = true;
  });
  playback.addEventListener('click', () => {
    wantsPlayback = heroVideo.paused;
    syncVideo();
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      onScreen = entries[entries.length - 1].isIntersecting;
      syncVideo();
    });
    observer.observe(heroVideo);
  }
  document.addEventListener('visibilitychange', syncVideo);
  motionPreference.addEventListener('change', () => {
    wantsPlayback = autoPlayAllowed();
    syncVideo();
  });
  playback.hidden = false;
  updateControl();
  syncVideo();
}
