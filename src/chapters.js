const chapterLabels = {
  home: 'chapter.home',
  couple: 'nav.couple',
  story: 'nav.story',
  day: 'nav.day',
  gallery: 'chapter.gallery',
  rsvp: 'nav.rsvp',
  wishes: 'chapter.wishes',
  closing: 'chapter.closing'
};
const allowSnap = new Set(['home', 'couple', 'story', 'gallery', 'closing']);

export function createChapterNavigation(main, header, localize) {
  const root = document.documentElement;
  const rail = document.createElement('nav');
  rail.className = 'chapter-rail';
  rail.hidden = true;
  localize(rail, 'chapter.navigation', 'aria-label');

  const chapters = [...main.children].filter(section =>
    section.matches('section[id]') && Object.hasOwn(chapterLabels, section.id)
  ).map(section => {
    const link = document.createElement('a');
    link.href = '#' + section.id;
    link.className = 'chapter-link';
    localize(link, chapterLabels[section.id], 'aria-label');
    const dot = document.createElement('span');
    dot.className = 'chapter-dot';
    dot.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'chapter-name';
    label.setAttribute('aria-hidden', 'true');
    localize(label, chapterLabels[section.id]);
    link.append(dot, label);
    rail.append(link);
    return {section, link, top: 0};
  });
  if (!chapters.length) return () => {};
  main.after(rail);

  let active = -1;
  let frame = 0;
  let measurementNeeded = true;
  let headerHeight = 0;
  let viewportHeight = 0;
  let pageBottom = 0;

  function updateFrame() {
    frame = 0;
    if (measurementNeeded) {
      headerHeight = header.getBoundingClientRect().height;
      viewportHeight = innerHeight;
      pageBottom = document.scrollingElement.scrollHeight - viewportHeight;
      const chapterHeight = viewportHeight - headerHeight;
      const pageTop = scrollY;
      const rects = chapters.map(({section}) => section.getBoundingClientRect());
      chapters.forEach((chapter, index) => {
        chapter.top = rects[index].top + pageTop;
        chapter.section.classList.toggle('chapter-snap', allowSnap.has(chapter.section.id) && rects[index].height <= chapterHeight + 1);
      });
      measurementNeeded = false;
    }

    if (root.classList.contains('changing-language')) return;
    // Use a reading line below the sticky header with a small buffer around each boundary.
    const y = scrollY;
    const readingLine = y + headerHeight + (viewportHeight - headerHeight) * .24;
    let next = chapters.findLastIndex(chapter => chapter.top <= readingLine);
    if (y > 2 && y >= pageBottom - 2) next = chapters.length - 1;
    next = Math.max(0, next);
    if (next === active) return;
    if (active >= 0 && y > 2 && y < pageBottom - 2) {
      const boundary = chapters[Math.max(active, next)].top;
      if (Math.abs(readingLine - boundary) < 12) return;
    }
    chapters[active]?.link.removeAttribute('aria-current');
    chapters[next].link.setAttribute('aria-current', 'location');
    active = next;
  }

  function scheduleFrame() {
    if (!frame) frame = requestAnimationFrame(updateFrame);
  }
  function resumeSnapping() {
    if (!root.classList.contains('changing-language')) root.classList.remove('chapter-snap-deferred');
  }

  function scheduleMeasurement() {
    measurementNeeded = true;
    scheduleFrame();
  }

  return () => {
    rail.hidden = false;
    root.classList.add('chapter-snaps');
    const geometry = new ResizeObserver(scheduleMeasurement);
    geometry.observe(header);
    geometry.observe(main);
    chapters.forEach(({section}) => geometry.observe(section));
    window.addEventListener('resize', scheduleMeasurement, {passive: true});
    const supportsScrollEnd = 'onscrollend' in document;
    // A language change can move a snap point. Wait for the next native scroll before resuming.
    if (supportsScrollEnd) document.addEventListener('scrollend', resumeSnapping);
    window.addEventListener('scroll', () => {
      if (!supportsScrollEnd) resumeSnapping();
      scheduleFrame();
    }, {passive: true});
    scheduleMeasurement();
  };
}
