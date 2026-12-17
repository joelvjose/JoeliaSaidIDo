(() => {
  const audio = document.getElementById('bg-music');
  const musicBtn = document.getElementById('music-toggle-btn');
  const openBtn = document.getElementById('open-invitation-btn');
  const landingView = document.getElementById('landing-view');
  const detailsView = document.getElementById('invitation-view');
  const landingHeading = document.getElementById('landing-heading');
  const detailsHeading = document.getElementById('details-heading');
  const announcer = document.getElementById('sr-announcer');
  const countdownEl = document.getElementById('countdown-text');
  const cdDaysEl = document.getElementById('cd-days');
  const cdHoursEl = document.getElementById('cd-hours');
  const cdMinutesEl = document.getElementById('cd-minutes');
  const cdSecondsEl = document.getElementById('cd-seconds');
  const cdWeekendsEl = document.getElementById('cd-weekends');
  const cdSleepsEl = document.getElementById('cd-sleeps');
  const cdFridaysEl = document.getElementById('cd-fridays');
  const downloadIcsBtn = document.getElementById('download-ics-btn');
  const calendarMenu = document.getElementById('calendar-menu');
  const navLinks = Array.from(document.querySelectorAll('.p2-nav__link'));

  if (!audio || !musicBtn || !openBtn || !landingView || !detailsView) {
    return;
  }

  let userMuted = false;
  let isTransitioning = false;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const supportsScrollTimeline =
    typeof CSS !== 'undefined' &&
    CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  let revealObserver = null;

  const pad2 = (n) => String(n).padStart(2, '0');

  const countWeekdayOccurrences = (startDate, endExclusive, targetDay) => {
    let count = 0;
    const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    while (cursor < endExclusive) {
      if (cursor.getDay() === targetDay) {
        count += 1;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return count;
  };

  const updateLiveCountdown = () => {
    if (!cdDaysEl || !cdHoursEl || !cdMinutesEl || !cdSecondsEl) return;

    const now = new Date();
    const weddingDateTime = new Date(2026, 11, 30, 10, 30, 0); // Dec 30, 2026, 10:30 AM local user time
    const diffMs = Math.max(0, weddingDateTime - now);
    const totalSeconds = Math.floor(diffMs / 1000);

    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    cdDaysEl.textContent = String(days);
    cdHoursEl.textContent = pad2(hours);
    cdMinutesEl.textContent = pad2(minutes);
    cdSecondsEl.textContent = pad2(seconds);

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weddingDay = new Date(2026, 11, 30);
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    const sleeps = Math.max(0, Math.round((weddingDay - today) / 86400000));
    const weekends = countWeekdayOccurrences(tomorrow, new Date(2026, 11, 31), 6); // Saturdays left before/on Dec 30
    const fridays = countWeekdayOccurrences(today, weddingDay, 5); // Fridays left to plan before Dec 30

    if (cdWeekendsEl) {
      cdWeekendsEl.textContent = `${weekends} ${weekends === 1 ? 'weekend' : 'weekends'} left`;
    }
    if (cdSleepsEl) {
      cdSleepsEl.textContent = `${sleeps} ${sleeps === 1 ? 'sleep' : 'sleeps'} to go`;
    }
    if (cdFridaysEl) {
      cdFridaysEl.textContent = `${fridays} ${fridays === 1 ? 'Friday' : 'Fridays'} to plan`;
    }
  };

  const downloadWeddingIcs = () => {
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Joel and Julia//Wedding Invitation//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:joelia-wedding-20261230@joeliasaidido',
      'DTSTAMP:20261215T000000Z',
      'DTSTART:20261230T050000Z',
      'DTEND:20261230T083000Z',
      'SUMMARY:Joel & Julia Wedding',
      'DESCRIPTION:Wedding of Joel and Julia at Loyal Convention Center, Kumbanad. #JoeliaSaidIDo',
      'LOCATION:Loyal Convention Center, Kumbanad, Thiruvalla, Kerala, India',
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Joel-and-Julia-Wedding.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    calendarMenu?.hidePopover?.();
  };

  const updateCountdown = () => {
    if (!countdownEl) return;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weddingDate = new Date(2026, 11, 30); // December 30, 2026
    const diffDays = Math.round((weddingDate - today) / 86400000);

    if (diffDays > 1) {
      countdownEl.textContent = `${diffDays} DAYS TO GO!`;
      countdownEl.hidden = false;
    } else if (diffDays === 1) {
      countdownEl.textContent = '1 DAY TO GO!';
      countdownEl.hidden = false;
    } else if (diffDays === 0) {
      countdownEl.textContent = 'TODAY IS THE DAY!';
      countdownEl.hidden = false;
    } else {
      // End the countdown cleanly after December 30, 2026
      countdownEl.textContent = '';
      countdownEl.hidden = true;
    }
  };

  const scheduleMidnightCountdownRefresh = () => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const msUntilMidnight = Math.max(1000, nextMidnight - now + 50);
    window.setTimeout(() => {
      updateCountdown();
      scheduleMidnightCountdownRefresh();
    }, msUntilMidnight);
  };

  const setupScrollReveals = () => {
    if (supportsScrollTimeline || reducedMotionQuery.matches) {
      document.documentElement.classList.remove('js-reveal-fallback');
      return;
    }

    document.documentElement.classList.add('js-reveal-fallback');
    revealObserver?.disconnect();
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -4% 0px' }
    );

    detailsView.querySelectorAll('.reveal-item').forEach((el) => {
      if (!el.classList.contains('is-revealed')) {
        revealObserver.observe(el);
      }
    });
  };

  const setActiveNavLink = (hash) => {
    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === hash;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };

  const announce = (message) => {
    if (!announcer) return;
    announcer.textContent = '';
    requestAnimationFrame(() => {
      announcer.textContent = message;
    });
  };

  const syncMusicUI = () => {
    const isPlaying = !audio.paused && !audio.muted;
    musicBtn.setAttribute('aria-pressed', String(isPlaying));
    musicBtn.setAttribute(
      'aria-label',
      isPlaying ? 'Mute background music' : 'Unmute and play background music'
    );
  };

  const tryPlayMusic = async () => {
    try {
      audio.loop = true;
      audio.muted = false;
      await audio.play();
      userMuted = false;
    } catch {
      // Mobile browsers block unmuted autoplay until a user tap; stay ready without errors.
    }
    syncMusicUI();
  };

  const toggleMusic = async () => {
    const isPlaying = !audio.paused && !audio.muted;
    if (isPlaying) {
      audio.muted = true;
      audio.pause();
      userMuted = true;
      syncMusicUI();
      announce('Background music muted');
    } else {
      userMuted = false;
      await tryPlayMusic();
      if (!audio.paused && !audio.muted) {
        announce('Background music playing');
      }
    }
  };

  const applyViewState = (target) => {
    const showDetails = target === 'details';

    landingView.hidden = showDetails;
    landingView.inert = showDetails;

    detailsView.hidden = !showDetails;
    detailsView.inert = !showDetails;

    document.title = showDetails
      ? 'Invitation Details | Joel & Julia'
      : 'Joel & Julia — Wedding Invitation';

    if (showDetails) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      updateCountdown();
      setupScrollReveals();
      detailsView.classList.remove('is-p2-active');
      void detailsView.offsetWidth;
      detailsView.classList.add('is-p2-active');
    } else {
      detailsView.classList.remove('is-p2-active');
    }
  };

  const switchView = (target, { updateHistory = true } = {}) => {
    const showDetails = target === 'details';
    const focusTarget = showDetails ? detailsHeading : landingHeading;

    if (updateHistory) {
      if (showDetails && !window.location.hash) {
        history.pushState({ view: 'details' }, '', '#details');
      } else if (!showDetails && window.location.hash) {
        history.pushState({ view: 'landing' }, '', window.location.pathname + window.location.search);
      }
    }

    if (!document.startViewTransition || reducedMotionQuery.matches) {
      applyViewState(target);
      focusTarget?.focus({ preventScroll: true });
      return;
    }

    const transition = document.startViewTransition(() => {
      applyViewState(target);
    });

    transition.finished.finally(() => {
      focusTarget?.focus({ preventScroll: true });
    });
  };

  const handleOpenInvitation = async () => {
    if (isTransitioning) return;
    isTransitioning = true;

    if (!userMuted && (audio.paused || audio.muted)) {
      await tryPlayMusic();
    }

    if (reducedMotionQuery.matches) {
      switchView('details');
      isTransitioning = false;
      return;
    }

    openBtn.classList.add('is-opening');
    window.setTimeout(() => {
      openBtn.classList.remove('is-opening');
      switchView('details');
      isTransitioning = false;
    }, 240);
  };

  musicBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleMusic();
  });

  openBtn.addEventListener('click', handleOpenInvitation);

  downloadIcsBtn?.addEventListener('click', downloadWeddingIcs);

  navLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetHash = link.getAttribute('href');
      if (!targetHash || !targetHash.startsWith('#')) return;
      const targetEl = document.querySelector(targetHash);
      if (!targetEl) return;

      event.preventDefault();
      setActiveNavLink(targetHash);
      targetEl.scrollIntoView({
        behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  });

  // Track visible section while scrolling on Page 2
  const trackedSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  if (trackedSections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveNavLink(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );
    trackedSections.forEach((sec) => sectionObserver.observe(sec));
  }

  window.addEventListener('popstate', () => {
    const target = window.location.hash ? 'details' : 'landing';
    switchView(target, { updateHistory: false });
  });

  // Photo Gallery lightbox modal (full-resolution view & download)
  const galleryTiles = Array.from(document.querySelectorAll('.p2-gallery-tile[data-gallery-src]'));
  const lightbox = document.getElementById('gallery-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxDownload = document.getElementById('lightbox-download');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');

  let activeGalleryIndex = 0;
  let lastTriggerTile = null;
  let touchStartX = 0;

  const renderLightboxPhoto = (index) => {
    if (!galleryTiles.length || !lightboxImg) return;
    activeGalleryIndex = (index + galleryTiles.length) % galleryTiles.length;
    const tile = galleryTiles[activeGalleryIndex];
    const src = tile.dataset.gallerySrc;
    const filename = tile.dataset.galleryName || `Joel-Julia-Photo-${activeGalleryIndex + 1}.jpg`;
    const thumbImg = tile.querySelector('img');
    const alt = thumbImg?.getAttribute('alt') || `Photo ${activeGalleryIndex + 1}`;

    lightboxImg.src = src;
    lightboxImg.alt = alt;
    if (lightboxCounter) lightboxCounter.textContent = `${activeGalleryIndex + 1} / ${galleryTiles.length}`;
    if (lightboxCaption) lightboxCaption.textContent = alt;
    if (lightboxDownload) {
      lightboxDownload.href = src;
      lightboxDownload.setAttribute('download', filename);
    }
  };

  if (lightbox && galleryTiles.length) {
    galleryTiles.forEach((tile, index) => {
      tile.addEventListener('click', () => {
        lastTriggerTile = tile;
        renderLightboxPhoto(index);
        if (!lightbox.open) {
          lightbox.showModal();
        }
      });
    });

    lightboxPrev?.addEventListener('click', () => renderLightboxPhoto(activeGalleryIndex - 1));
    lightboxNext?.addEventListener('click', () => renderLightboxPhoto(activeGalleryIndex + 1));
    lightboxClose?.addEventListener('click', () => lightbox.close());

    // Backdrop click fallback for browsers without closedby="any"
    lightbox.addEventListener('click', (event) => {
      if (event.target === lightbox) {
        lightbox.close();
      }
    });

    lightbox.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderLightboxPhoto(activeGalleryIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderLightboxPhoto(activeGalleryIndex + 1);
      }
    });

    lightbox.addEventListener('touchstart', (event) => {
      touchStartX = event.changedTouches[0]?.clientX ?? 0;
    }, { passive: true });

    lightbox.addEventListener('touchend', (event) => {
      const touchEndX = event.changedTouches[0]?.clientX ?? touchStartX;
      const deltaX = touchEndX - touchStartX;
      if (Math.abs(deltaX) > 48) {
        renderLightboxPhoto(deltaX > 0 ? activeGalleryIndex - 1 : activeGalleryIndex + 1);
      }
    }, { passive: true });

    lightbox.addEventListener('close', () => {
      if (lastTriggerTile && typeof lastTriggerTile.focus === 'function') {
        lastTriggerTile.focus();
      }
    });
  }

  // Respect audio element events if playback is paused by OS/headset controls
  audio.addEventListener('play', syncMusicUI);
  audio.addEventListener('pause', syncMusicUI);
  audio.addEventListener('volumechange', syncMusicUI);

  updateCountdown();
  updateLiveCountdown();
  window.setInterval(updateLiveCountdown, 1000);
  scheduleMidnightCountdownRefresh();

  // Sync initial route if loaded directly with a details or section hash
  if (window.location.hash) {
    applyViewState('details');
  } else {
    applyViewState('landing');
  }

  // Attempt autoplay where permitted; gracefully waits for tap on mobile browsers
  tryPlayMusic();
})();
