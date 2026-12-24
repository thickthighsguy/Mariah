// Mariah revision 9
(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const {book, letters, openWhen = [], christmasLetter} = JSON.parse(get('writings').textContent);

  // Earlier downloads update the body only and leave a blank tab icon in the head.
  const blankIcon = document.head?.querySelector('link[rel="icon"][href="data:,"]');
  if (blankIcon) {
    const touchIcon = document.createElement('link');
    touchIcon.rel = 'apple-touch-icon';
    touchIcon.sizes = '180x180';
    touchIcon.href = get('seal').src;
    document.head.append(touchIcon);
    blankIcon.type = 'image/png';
    blankIcon.href = touchIcon.href;
  }

  // The original loader injected bare CSS and body markup into a file: document.
  if (window.MARIAH_LESSONS) {
    const base = 'https://raw.githubusercontent.com/thickthighsguy/Mariah/main/site/';
    const style = document.head.querySelector('style:last-of-type');
    if (style) style.textContent = style.textContent.replace(/url\('([^']+)'\)/g,
      (_, path) => "url('" + new URL(path, base).href + "')");
    for (const source of get('music').querySelectorAll('source')) {
      source.src = new URL(source.getAttribute('src'), base).href;
    }
  }
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
  }
  function oldList(key) {
    const saved = read(key, []);
    return Array.isArray(saved) ? saved.filter(item => item && item.title) : [];
  }
  const extras = oldList('mariah_books_v1');
  const existing = new Set(letters.map(letter => letter.id));
  for (const item of oldList('mariah_letters_v1')) {
    if (!existing.has(item.id) && !letters.some(letter => letter.description === item.description)) {
      letters.push(item);
    }
  }
  const chapters = book.parts.flatMap(part => part.chapters.map(chapter => ({
    ...chapter, part: part.title
  })));
  const storageKey = 'mariah_lessons_bookmark';
  let bookmark = read(storageKey, 0);
  const element = (tag, text) => {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    return node;
  };
  const pad = value => String(value).padStart(2, '0');

  function clock(id, round = Math.floor) {
    const slots = ['days', 'hours', 'minutes', 'seconds'].map(name => {
      const unit = element('div');
      unit.className = 'unit';
      const digit = element('b');
      unit.append(digit, element('span', name));
      get(id).append(unit);
      return digit;
    });
    return ms => {
      const time = Math.max(0, round(ms / 1000));
      const values = [Math.floor(time / 86400), Math.floor(time / 3600) % 24, Math.floor(time / 60) % 60, time % 60];
      slots.forEach((node, i) => {
        const value = i === 0 ? String(values[i]) : pad(values[i]);
        if (node.textContent !== value) node.textContent = value;
      });
    };
  }
  const together = clock('together');
  const remaining = clock('remaining', Math.ceil);
  // Eastern time observes daylight saving in July and standard time in December.
  const start = Date.parse('2026-07-29T04:03:00-04:00');
  const christmas = Date.parse('2026-12-25T00:00:00-05:00');
  let unlocked;
  function runClock() {
    // Align the next update with the wall clock even after a suspended tab resumes.
    setTimeout(runClock, 1000 - Date.now() % 1000);
    tick();
  }
  function tick() {
    const now = Date.now();
    together(now - start);
    const ready = now >= christmas;
    if (!ready) remaining(christmas - now);
    if (unlocked === ready) return;
    unlocked = ready;
    get('remaining').hidden = ready;
    get('unlockTime').hidden = ready;
    get('holiday').textContent = ready ? 'Merry Christmas, Mariah!' : 'Until Christmas';
    get('christmasText').textContent = ready ? christmasLetter?.text ?? '' : '';
    get('christmasLetter').hidden = !ready || !christmasLetter?.text;
  }

  function addEntry(parent, route, title, date) {
    const link = element('a');
    link.href = '#' + route;
    link.append(element('b', title), element('small', date));
    parent.append(link);
  }
  function populate() {
    get('subtitle').textContent = book.subtitle;
    for (const part of book.parts) {
      const details = element('details');
      const heading = element('summary');
      heading.append(element('b', part.title), element('small', part.range));
      const list = element('div');
      list.className = 'chapters';
      for (const chapter of part.chapters) {
        const link = element('a');
        link.href = '#chapter/' + chapter.number;
        link.append(element('span', pad(chapter.number)), chapter.title);
        list.append(link);
      }
      details.append(heading, list);
      get('parts').append(details);
    }
    if (extras.length) {
      const extraList = element('div');
      extraList.className = 'list';
      extras.forEach((item, i) => addEntry(extraList, 'book/' + (i + 1), item.title, item.date));
      get('parts').append(extraList);
    }
    letters.forEach((item, i) => addEntry(get('letterList'), 'letter/' + (i + 1), item.title, item.date));
    openWhen.forEach((item, i) => {
      const link = get('whenEnvelope').content.firstElementChild.cloneNode(true);
      link.href = '#when/' + (i + 1);
      link.querySelector('b').textContent = item.title;
      get('whenList').append(link);
    });
    if (!openWhen.length) get('whenList').textContent = 'No letters yet.';
  }

  function showBookmark() {
    const active = chapters.find(c => c.number === bookmark);
    if (!active) return;
    get('resume').href = '#chapter/' + active.number;
    get('resume').textContent = 'Continue · ' + active.title;
    document.querySelectorAll('.chapters a').forEach(link => {
      const chosen = link.hash === get('resume').hash;
      link.classList.toggle('bookmark', chosen);
      if (chosen) link.closest('details').open = true;
    });
  }

  const collections = {
    chapter: {items:chapters, parent:'books', label:'Chapters'},
    letter: {items:letters, parent:'letters', label:'Letters'},
    when: {items:openWhen, parent:'open-when', label:'Open when…'},
    book: {items:extras, parent:'books', label:'Books'}
  };
  function openText(type, number, collection) {
    const {items, label, parent} = collection;
    const item = items[number - 1];
    get('readingTitle').textContent = item.title;
    get('byline').textContent = type === 'chapter'
      ? item.part + ' · Chapter ' + item.number : (item.date || label);
    get('prose').textContent = item.text ?? item.body ?? item.description ?? '';
    for (const id of ['returnLink', 'browse']) {
      get(id).href = '#' + parent;
      get(id).textContent = label;
    }
    get('prev').hidden = number === 1;
    get('prev').href = '#' + type + '/' + (number - 1);
    get('next').hidden = number === items.length;
    get('next').href = '#' + type + '/' + (number + 1);
    if (type === 'chapter') {
      bookmark = item.number;
      try { localStorage.setItem(storageKey, JSON.stringify(bookmark)); }
      catch { /* The in-memory bookmark still works in a restricted file viewer. */ }
    }
    document.title = item.title + ' · For Mariah';
  }

  const tabs = [...document.querySelectorAll('.bar nav a')];
  function navigate() {
    const [page, argument] = location.hash.slice(1).split('/');
    if (page === 'christmas') tick();
    const number = Number(argument);
    const collection = Object.hasOwn(collections, page) ? collections[page] : null;
    let current = tabs.some(a => a.hash === '#' + page) ? page : 'home';
    let view = current;
    if (collection && Number.isInteger(number) && collection.items[number - 1]) {
      view = 'reading';
      current = collection.parent;
      openText(page, number, collection);
    } else {
      if (view === 'books') showBookmark();
      const label = tabs.find(a => a.hash === '#' + current).textContent;
      document.title = current === 'home' ? 'For Mariah' : label + ' · For Mariah';
    }
    for (const section of document.querySelectorAll('.view')) section.hidden = section.id !== view;
    for (const link of tabs) {
      if (link.hash === '#' + current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    window.scrollTo(0, 0);
    get('app').focus({preventScroll:true});
  }

  const welcome = get('welcome');
  function openWelcome() {
    welcome.showModal();
    welcome.scrollTop = 0;
  }
  get('readWelcome').addEventListener('click', () => {
    get('welcomeContinue').querySelector('span').textContent = 'Back to letters';
    openWelcome();
  });
  get('welcomeContinue').addEventListener('click', () => welcome.close());

  const audio = get('music');
  const sound = get('sound');
  const nextTrack = get('nextTrack');
  // Use one player across all pages so a single tap unlocks the entire playlist.
  const tracks = [...audio.querySelectorAll('source')].map(source => source.getAttribute('src'));
  audio.replaceChildren();
  let currentTrack = 0;
  let failures = 0;
  function selectTrack(index) {
    currentTrack = index % tracks.length;
    const src = tracks[currentTrack];
    // Older downloads stream newly added songs from GitHub.
    if (/^https?:/i.test(src)) audio.crossOrigin = 'anonymous';
    audio.src = src;
    get('trackNumber').textContent = (currentTrack + 1) + '/' + tracks.length;
  }
  function advance(interactive) {
    selectTrack(currentTrack + 1);
    playMusic(interactive);
  }
  const volume = 0.15;
  let mixer;
  // Set the level before the first play request, including on the offline copy.
  try { audio.volume = volume; } catch { /* Some phones use hardware volume only. */ }
  function musicState() {
    sound.setAttribute('aria-label', audio.paused ? 'Play music' : 'Pause music');
    sound.setAttribute('aria-pressed', String(!audio.paused));
  }
  function waitForInteraction() {
    document.addEventListener('click', firstInteraction);
    document.addEventListener('keydown', firstInteraction);
  }
  function stopWaiting() {
    document.removeEventListener('click', firstInteraction);
    document.removeEventListener('keydown', firstInteraction);
  }
  function firstInteraction(event) {
    if (sound.contains(event.target) || nextTrack.contains(event.target) ||
        event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.type === 'keydown' && ['Escape', 'Shift', 'CapsLock'].includes(event.key)) return;
    stopWaiting();
    if (audio.paused) playMusic(true);
  }
  async function playMusic(interactive) {
    get('audioError').hidden = true;
    try {
      // When the element's volume is read-only, attenuate the track with Web Audio.
      if (audio.volume > volume + 0.01) {
        if (!mixer) {
          const Context = window.AudioContext || window.webkitAudioContext;
          const context = new Context();
          const gain = context.createGain();
          gain.gain.value = volume;
          gain.connect(context.destination);
          context.createMediaElementSource(audio).connect(gain);
          mixer = context;
        }
        if (mixer.state !== 'running') {
          if (!interactive) return waitForInteraction();
          await mixer.resume();
        }
      }
      await audio.play();
    } catch (error) {
      if (!interactive && error.name === 'NotAllowedError') {
        waitForInteraction();
      } else if (error.name !== 'AbortError' && error.name !== 'NotSupportedError') {
        get('audioError').hidden = false;
      }
    }
  }
  sound.addEventListener('click', () => {
    stopWaiting();
    if (!audio.paused) return audio.pause();
    if (audio.error) {
      failures = 0;
      selectTrack(currentTrack);
    }
    playMusic(true);
  });
  nextTrack.addEventListener('click', () => {
    stopWaiting();
    failures = 0;
    advance(true);
  });
  audio.addEventListener('ended', () => advance(false));
  audio.addEventListener('playing', () => { failures = 0; });
  audio.addEventListener('error', () => {
    // A failed play request can reject AND emit an error. Advance only here.
    if (!audio.error) return;
    if (++failures < tracks.length) return advance(false);
    audio.pause();
    musicState();
    get('audioError').hidden = false;
  });
  audio.addEventListener('play', musicState);
  audio.addEventListener('pause', musicState);
  populate();
  runClock();
  navigate();
  openWelcome();
  selectTrack(0);
  playMusic(false);
  window.addEventListener('hashchange', navigate);
  window.addEventListener('pageshow', tick);
  document.addEventListener('visibilitychange', tick);
})();
