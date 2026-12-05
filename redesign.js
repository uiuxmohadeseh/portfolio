(() => {
  const fa = document.documentElement.lang === 'fa';
  const menuButton = document.querySelector('.new-menu-button');
  const mobileNav = document.querySelector('.new-mobile-nav');
  const visualTrack = document.querySelector('.visual-track');
  if (visualTrack) {
    const gallery = visualTrack.closest('.visual-showcase');
    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    const originals = [...visualTrack.children];
    let clones = [], hovering = false, touching = false, visible = false, resumeAt = 0, lastTime = 0, remainder = 0;
    let dragStart = null, dragMoved = false, suppressClick = false;
    let curveFrame = 0;
    const updateCurve = () => {
      curveFrame = 0;
      const bounds = visualTrack.getBoundingClientRect();
      const middle = bounds.left + bounds.width / 2;
      const radius = Math.max(bounds.width / 2, 1);
      [...visualTrack.children].forEach(card => {
        const center = bounds.left + card.offsetLeft - visualTrack.scrollLeft + card.offsetWidth / 2;
        const distance = Math.max(-1, Math.min(1, (center - middle) / radius));
        card.style.setProperty('--curve-angle', `${distance * 3}deg`);
        card.style.setProperty('--curve-offset', `${distance * distance * 22}px`);
      });
    };
    const queueCurve = () => { if (!curveFrame) curveFrame = requestAnimationFrame(updateCurve); };
    visualTrack.addEventListener('scroll', queueCurve, {passive:true});
    window.addEventListener('resize', queueCurve);
    const clearClones = () => { clones.forEach(node => node.remove()); clones = []; visualTrack.classList.remove('is-moving'); };
    const setupClones = () => {
      clearClones();
      if (motionPreference.matches) return;
      clones = [0, 1].flatMap(() => originals.map(card => {
        const clone = card.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        clone.querySelectorAll('a,button').forEach(link => link.tabIndex = -1);
        visualTrack.appendChild(clone);
        return clone;
      }));
      visualTrack.classList.add('is-moving');
      const middleCard = clones[Math.floor(originals.length / 2)];
      visualTrack.scrollLeft = middleCard.offsetLeft + middleCard.offsetWidth / 2 - visualTrack.clientWidth / 2;
      queueCurve();
    };
    setupClones();
    queueCurve();
    motionPreference.addEventListener('change', setupClones);
    gallery?.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') hovering = true; });
    gallery?.addEventListener('pointerleave', () => { hovering = false; resumeAt = performance.now() + 100; });
    visualTrack.addEventListener('pointerdown', event => {
      touching = true;
      if (event.pointerType === 'mouse' && event.button === 0) {
        dragStart = {x: event.clientX, scroll: visualTrack.scrollLeft, id: event.pointerId};
        dragMoved = false;
      }
    });
    visualTrack.addEventListener('pointermove', event => {
      if (!dragStart || event.pointerId !== dragStart.id) return;
      const delta = event.clientX - dragStart.x;
      if (!dragMoved && Math.abs(delta) > 5) {
        dragMoved = true;
        visualTrack.setPointerCapture(event.pointerId);
        visualTrack.classList.add('is-dragging');
      }
      if (dragMoved) { event.preventDefault(); visualTrack.scrollLeft = dragStart.scroll - delta; }
    });
    const endDrag = () => {
      if (dragMoved) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 0); }
      dragStart = null; dragMoved = false; visualTrack.classList.remove('is-dragging');
      if (touching) { touching = false; resumeAt = performance.now() + 400; }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    visualTrack.addEventListener('click', event => { if (suppressClick) { event.preventDefault(); event.stopPropagation(); } }, true);
    visualTrack.addEventListener('dragstart', event => event.preventDefault());
    visualTrack.addEventListener('wheel', () => { resumeAt = performance.now() + 1800; }, {passive:true});
    const move = direction => {
      resumeAt = performance.now() + 2500;
      visualTrack.scrollBy({left: direction * visualTrack.clientWidth * .72, behavior: motionPreference.matches ? 'instant' : 'smooth'});
    };
    gallery?.querySelector('.visual-prev')?.addEventListener('click', () => move(-1));
    gallery?.querySelector('.visual-next')?.addEventListener('click', () => move(1));
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => { visible = entries[0].isIntersecting; lastTime = 0; }, {threshold:.05}).observe(visualTrack);
    else visible = true;
    const animate = now => {
      const elapsed = Math.min(now - (lastTime || now), 50); lastTime = now;
      if (visible && !document.hidden && !motionPreference.matches && !hovering && !touching && !gallery?.querySelector(':focus-visible') && now > resumeAt && clones.length) {
        const loopWidth = clones[0].offsetLeft - originals[0].offsetLeft;
        if (loopWidth > 0) {
          if (visualTrack.scrollLeft >= loopWidth * 1.5) visualTrack.scrollLeft -= loopWidth;
          else if (visualTrack.scrollLeft < loopWidth * .5) visualTrack.scrollLeft += loopWidth;
          remainder += elapsed * .025;
          if (remainder >= 1) { const distance = Math.floor(remainder); visualTrack.scrollLeft += distance; remainder -= distance; }
        }
      }
      requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }
  function closeMenu() {
    if (!menuButton || !mobileNav) return;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', fa ? 'باز کردن منو' : 'Open navigation');
    document.body.classList.remove('mobile-menu-open');
    mobileNav.hidden = true;
  }
  menuButton?.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? (fa ? 'بستن منو' : 'Close navigation') : (fa ? 'باز کردن منو' : 'Open navigation'));
    document.body.classList.toggle('mobile-menu-open', open);
    mobileNav.hidden = !open;
  });
  mobileNav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileNav && !mobileNav.hidden) {
      closeMenu(); menuButton.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.new-header')) closeMenu();
  });
  matchMedia('(min-width:1001px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
  const links = [...document.querySelectorAll('.new-nav a')];
  const sections = [...document.querySelectorAll('.new-hero, main>section[id]')];
  if (sections.length && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const hash = entry.target.classList.contains('new-hero') ? '#top' : '#' + entry.target.id;
        links.forEach(link => {
          const active = link.hash === hash;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
        });
      }
    }, {rootMargin:'-15% 0px -65% 0px',threshold:0}).observe(document.querySelector('.new-hero'));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(link => {
          const sectionHash = entry.target.id === 'visual-work' ? '#work' : entry.target.id === 'approach' ? '#about' : '#' + entry.target.id;
          const active = link.hash === sectionHash;
          link.classList.toggle('active', active);
          if (active) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
        });
      });
    }, {rootMargin:'-15% 0px -65% 0px',threshold:0});
    sections.filter(section => section.id).forEach(section => observer.observe(section));
  }
  document.querySelectorAll('.new-language').forEach(link => {
    const path = link.getAttribute('href').split('#')[0];
    link.href = path + location.hash;
    link.addEventListener('click', () => {link.href = path + location.hash;});
  });
  function initializeScrollMotion() {
    if (!document.body.classList.contains('redesign-home') || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const selector = '.featured-project, .visual-showcase-heading, .timeline-card, .design-approach .approach-portrait, .approach-copy > .section-label, .approach-copy > h2, .approach-intro, .approach-principle, .passion-copy, .passion-note, .new-contact > .section-label, .new-contact > h2, .new-contact > p, .contact-feature, .contact-alternatives';
    const targets = [...document.querySelectorAll(selector)];
    if (reduced.matches) return;
    let lastStart = 0;
    const running = new Set();
    const pending = new Set();
    function reveal(element) {
      element.style.removeProperty('opacity');
      element.style.removeProperty('translate');
      pending.delete(element);
    }
    // Prepare only elements below the initial viewport, before they can appear.
    targets.forEach(element => {
      if (element.getBoundingClientRect().top > innerHeight + 20) {
        element.style.opacity = '0';
        element.style.translate = '0 14px';
        pending.add(element);
      }
    });
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top).forEach(entry => {
        const element = entry.target;
        observer.unobserve(element);
        if (!pending.has(element)) return;
        if (element.contains(document.activeElement)) { reveal(element); return; }
        const now = performance.now();
        const delay = Math.min(220, Math.max(0, lastStart - now));
        lastStart = now + delay + 75;
        const animation = element.animate([
          { opacity: 0, translate: '0 14px' },
          { opacity: 1, translate: '0 0' }
        ], { duration: 720, delay, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
        running.add(animation);
        animation.onfinish = () => { reveal(element); running.delete(animation); animation.cancel(); };
        animation.oncancel = () => { reveal(element); running.delete(animation); };
      });
    }, { rootMargin: '0px 0px 80px 0px', threshold: 0 });
    targets.forEach(element => observer.observe(element));
    document.addEventListener('focusin', event => {
      const target = event.target.closest(selector);
      if (!target) return;
      observer.unobserve(target);
      reveal(target);
      target.getAnimations().filter(animation => running.has(animation)).forEach(animation => animation.finish());
    });
    reduced.addEventListener('change', event => {
      if (!event.matches) return;
      observer.disconnect();
      running.forEach(animation => animation.finish());
      pending.forEach(reveal);
    });
  }
  initializeScrollMotion();
  function initializeHeroTyping() {
    const heading = document.querySelector('.redesign-home .new-hero h1');
    if (!heading || !Element.prototype.animate || !('IntersectionObserver' in window)) return;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;
    const lines = [...heading.querySelectorAll(':scope>span')];
    if (!lines.length) return;
    // Keep full, connected Persian text and its original layout throughout typing.
    heading.setAttribute('aria-label',lines.map(line=>line.textContent).join(' '));
    heading.dataset.typingState = 'preparing';
    heading.dataset.typedLines = '0';
    const rtl = getComputedStyle(heading).direction === 'rtl';
    const hiddenClip = rtl ? 'inset(-12px 0px -12px 100%)' : 'inset(-12px 100% -12px 0px)';
    lines.forEach(line=>{line.style.clipPath=hiddenClip;});
    const caret = document.createElement('i');
    caret.className = 'hero-typing-caret';
    caret.setAttribute('aria-hidden','true');
    const animations = new Set();
    let finished = false;
    let started = false;
    function finishTyping() {
      if (finished) return;
      finished = true;
      animations.forEach(animation=>animation.cancel());
      animations.clear();
      lines.forEach(line=>line.style.removeProperty('clip-path'));
      caret.remove();
      heading.dataset.typingState = 'complete';
      heading.dataset.typedLines = String(lines.length);
      observer.disconnect();
      window.removeEventListener('resize',finishTyping);
      reducedMotion.removeEventListener('change',onMotionChange);
    }
    function onMotionChange(event) {if (event.matches) finishTyping();}
    async function typeLines() {
      if (started || finished) return;
      started = true;
      try {
        await document.fonts.ready;
        if (finished) return;
        heading.dataset.typingState = 'typing';
        heading.append(caret);
        for (const [index,line] of lines.entries()) {
          if (finished) return;
          const text = line.firstChild;
          const segments = typeof Intl.Segmenter === 'function'
            ? [...new Intl.Segmenter(fa?'fa':'en',{granularity:'grapheme'}).segment(text.textContent)].map(part=>part.segment)
            : Array.from(text.textContent);
          const bounds = line.getBoundingClientRect();
          const headingBounds = heading.getBoundingClientRect();
          const range = document.createRange();
          const frames = [{clipPath:hiddenClip,offset:0,easing:'steps(1,end)'}];
          const caretFrames = [];
          let offset = 0;
          const cursorY = bounds.top-headingBounds.top+bounds.height*.13;
          caret.style.height = `${bounds.height*.75}px`;
          for (let count=0;count<=segments.length;count++) {
            if (count) offset += segments[count-1].length;
            range.setStart(text,0);range.setEnd(text,offset);
            const prefix = range.getBoundingClientRect();
            const edge = count ? (rtl?prefix.left:prefix.right) : (rtl?bounds.right:bounds.left);
            const cursorX = edge-headingBounds.left+(rtl?-4:3);
            caretFrames.push({translate:`${cursorX}px ${cursorY}px`,offset:count/segments.length,easing:'steps(1,end)'});
            if (!count) continue;
            const remaining = Math.max(0,Math.min(100,(rtl?edge-bounds.left:bounds.right-edge)/bounds.width*100));
            frames.push({clipPath:rtl?`inset(-12px 0px -12px ${remaining}%)`:`inset(-12px ${remaining}% -12px -2px)`,offset:count/segments.length,easing:'steps(1,end)'});
          }
          const timing = {duration:segments.length*105,delay:index?200:220,fill:'both'};
          const lettering = line.animate(frames,timing);
          const cursor = caret.animate(caretFrames,timing);
          animations.add(lettering);animations.add(cursor);
          await Promise.all([lettering.finished,cursor.finished]);
          if (finished) return;
          line.style.removeProperty('clip-path');
          lettering.cancel();cursor.cancel();
          animations.delete(lettering);animations.delete(cursor);
          heading.dataset.typedLines = String(index+1);
        }
        finishTyping();
      } catch (_) {finishTyping();}
    }
    const observer = new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) {observer.disconnect();typeLines();}
    },{threshold:.15});
    observer.observe(heading);
    window.addEventListener('resize',finishTyping,{passive:true});
    reducedMotion.addEventListener('change',onMotionChange);
  }
  initializeHeroTyping();
  document.querySelectorAll('.estate-stack').forEach(async stack => {
    const cards = [...stack.querySelectorAll('img')];
    if (cards.length !== 3 || !Element.prototype.animate) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const slots = ['translate(0,0) scale(1)','translate(0,-15%) scale(.93)','translate(0,-30%) scale(.865)'];
    let visible = false;
    new IntersectionObserver(entries => {visible = entries[0].isIntersecting;}).observe(stack);
    const depth = [
      {opacity:1,boxShadow:'0 4px 12px #05031945'},
      {opacity:.72,boxShadow:'0 3px 8px #05031930'},
      {opacity:.45,boxShadow:'0 2px 5px #05031920'}
    ];
    const settle = () => cards.forEach((card,index) => {
      card.style.transform = slots[index];
      card.style.zIndex = String(3-index);
      Object.assign(card.style,depth[index]);
    });
    async function move(card,from,to,fromDepth=0,toDepth=0) {
      const animation = card.animate([{transform:from,...depth[fromDepth]},{transform:to,...depth[toDepth]}],
        {duration:850,easing:'cubic-bezier(.25,.1,.25,1)',fill:'forwards'});
      await animation.finished;
      card.style.transform = to;
      Object.assign(card.style,depth[toDepth]);
      animation.cancel();
    }
    await Promise.all(cards.map(card => card.decode().catch(() => {})));
    settle();
    while (stack.isConnected) {
      await new Promise(resolve => setTimeout(resolve,2200));
      if (!visible || document.hidden || reduced.matches) continue;
      const [front,middle,back] = cards;
      // Keep depth fixed until the outgoing screen is completely outside the clip.
      await move(front,slots[0],'translate(0,115%) scale(1)');
      front.style.zIndex = '0';
      await Promise.all([
        move(middle,slots[1],slots[0],1,0),
        move(back,slots[2],slots[1],2,1),
        move(front,'translate(0,115%) scale(1)',slots[2],0,2)
      ]);
      cards.push(cards.shift());
      settle();
    }
  });
  const status = document.querySelector('#copy-status');
  document.querySelectorAll('.new-copy').forEach(button => {
    let timer;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.classList.add('is-copied');
        status.textContent = fa ? 'کپی شد.' : 'Copied to clipboard.';
        clearTimeout(timer);
        timer = setTimeout(() => button.classList.remove('is-copied'), 2000);
      } catch (_) {
        status.textContent = fa ? 'کپی خودکار ممکن نشد؛ اطلاعات تماس را انتخاب و کپی کن.' : 'Please select and copy the contact information.';
      }
    });
  });
})();
