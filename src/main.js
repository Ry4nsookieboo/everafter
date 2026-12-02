import {travel} from './memory-warp.js';
import {wedding as w} from './config.js';
import {createSheetsClient,createSubmission} from './sheets.js';
import {createI18n} from './i18n/index.js';
import {createChapterNavigation} from './chapters.js';
import {startMusic} from './music.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const query=new URLSearchParams(location.search);
const i18n = createI18n(w.defaultLanguage);
const localized = new WeakMap();

function applyCopy(node, attribute, value) {
  if (attribute) {
    if (node.getAttribute(attribute) !== value) node.setAttribute(attribute, value);
  } else if (node.textContent !== value) {
    node.textContent = value;
  }
}

function bind(node, render, attribute = null) {
  if (!localized.has(node)) {
    localized.set(node, new Map());
    node.setAttribute('data-localized', '');
  }
  localized.get(node).set(attribute, render);
  applyCopy(node, attribute, render());
  return node;
}

function bindCopy(node, key, values = {}, attribute = null) {
  return bind(node, () => i18n.t(key, values), attribute);
}

const openingControls = $('[data-opening-controls]');
openingControls.prepend($('.header-controls .language-switcher').cloneNode(true));
startMusic(w.music, $$('[data-music]'), (button, {enabled, playing, unavailable}) => {
  button.setAttribute('aria-pressed', String(playing));
  button.dataset.musicEnabled = String(enabled && !unavailable);
  const state = unavailable ? 'unavailable' : !enabled ? 'paused' : playing ? 'playing' : 'waiting';
  button.dataset.musicState = state;
  bind(button, () => state === 'waiting' ? i18n.t('music.waiting') : '', 'aria-description');
  const key = unavailable ? 'music.unavailable' : playing ? 'music.pause' : enabled ? 'music.turnOff' : 'music.play';
  bindCopy(button, key, {}, 'aria-label');
  applyCopy(button.querySelector('span'), null, playing ? 'Ⅱ' : '♫');
}, () => toast('music.unavailable'));

function renderLanguage() {
  document.documentElement.lang = i18n.language;
  for (const [keyAttribute, target] of [
    ['data-i18n', null], ['data-i18n-label', 'aria-label'],
    ['data-i18n-placeholder', 'placeholder'], ['data-i18n-content', 'content']
  ]) {
    $$('[' + keyAttribute + ']').forEach(node => {
      applyCopy(node, target, i18n.t(node.getAttribute(keyAttribute)));
    });
  }
  $$('[data-i18n-text]').forEach(node => {
    const text = [...node.childNodes].find(child => child.nodeType === Node.TEXT_NODE && child.data.trim());
    if (text) text.data = i18n.t(node.dataset.i18nText) + ' ';
  });
  $$('[data-localized]').forEach(node => {
    for (const [attribute, render] of localized.get(node)) applyCopy(node, attribute, render());
  });
  $$('[data-language]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.language === i18n.language));
  });
}

const invitedGuest = (query.get('to') || '').slice(0, 100);
const coupleNames = w.groom.name + ' & ' + w.bride.name;
$$('[data-groom]').forEach(node => node.textContent = w.groom.name);
$$('[data-bride]').forEach(node => node.textContent = w.bride.name);
$$('[data-names]').forEach(node => node.textContent = coupleNames);
$$('[data-date]').forEach(node => bind(node, () => i18n.date(w.date, w.timeZone, true)));
bind($('#guest'), () => invitedGuest || i18n.t('cover.guest'));
bind($('#cover-tagline'), () => i18n.content(w.coverTagline) || i18n.t('cover.tagline'));
bind($('#hero-tagline'), () => i18n.content(w.tagline) || i18n.t('hero.tagline'));
bind($('#closing-message'), () => i18n.content(w.closingMessage) || i18n.t('closing.message'));

let artId=0;
function artwork(kind=0){const id='art'+(++artId), gold=['#d6b87d','#c3acd6','#9daedb','#e2bd9b'][kind%4];let stars='';for(let i=0;i<34;i++)stars+=`<circle cx="${(i*127+37)%400}" cy="${(i*83+21)%500}" r="${i%7===0?2:.8}" opacity="${.2+i%5*.12}" fill="${gold}"/>`;return `<svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}"><stop stop-color="${gold}" stop-opacity=".2"/><stop offset="1" stop-color="${gold}" stop-opacity="0"/></radialGradient></defs><rect width="400" height="500" fill="#101526"/><ellipse cx="200" cy="215" rx="240" ry="260" fill="url(#${id})"/>${stars}<g stroke="${gold}" fill="none"><path d="M45 450V210a155 155 0 0 1 310 0V450" opacity=".4"/><path d="M62 450V210a138 138 0 0 1 276 0V450" opacity=".18"/><ellipse cx="200" cy="235" rx="99" ry="137" transform="rotate(32 200 235)" opacity=".4"/><ellipse cx="200" cy="235" rx="99" ry="137" transform="rotate(-32 200 235)" opacity=".3"/><path d="M200 135L217 219L275 235L217 251L200 335L183 251L125 235L183 219Z" fill="${gold}" fill-opacity=".09" stroke-width=".8"/><circle cx="200" cy="235" r="37" opacity=".55"/><path d="M200 225V245M190 235H210" stroke-width="1.6"/><path d="M62 385L130 345L200 388L275 343L338 385" opacity=".4"/></g></svg>`}
function media(parent, path, kind = 0, label = () => i18n.t('media.placeholder'), lazy = true, alt = label) {
  parent.innerHTML = artwork(kind);
  parent.classList.remove('loaded');
  const caption = bind(el('span', 'placeholder-label'), label);
  parent.append(caption);
  if (!path) return;
  const img = new Image();
  bind(img, alt, 'alt');
  img.decoding = 'async';
  if (lazy) img.loading = 'lazy';
  img.style.visibility = 'hidden';
  img.onload = () => {
    parent.classList.add('loaded');
    img.style.visibility = 'visible';
  };
  img.onerror = () => img.remove();
  img.src = path;
  parent.append(img);
}

function stage(parent, path, closing = false) {
  const name = closing ? 'closing' : 'hero';
  const pair = closing ? '' : [[535, 368, 1], [860, 458, .76]].map(([x, y, scale], index) =>
    '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')"><g class="stage-twinkle' +
    (index ? ' stage-twinkle-second' : '') + '">' +
    '<circle class="hero-star-halo" r="49" fill="url(#hero-star-glow)"/><path class="hero-star-core" d="M0 -20Q3 -4 17 0Q3 4 0 20Q-3 4 -17 0Q-3 -4 0 -20Z" fill="#ffebc1"/><circle r="2" fill="#fff3d6"/></g></g>'
  ).join('');
  const faintOrbit = closing ? [
    '<g class="stage-orbit stage-orbit-faint" stroke="#c3acd6">',
    '<g class="stage-inclination">',
    '<ellipse cx="700" cy="380" rx="435" ry="139" transform="rotate(27 700 380)"/>',
    '<circle cx="1034" cy="572" r="15" fill="url(#closing-orbit-glow)" stroke="none"/>',
    '<circle cx="1034" cy="572" r="1.6" fill="#ffe5af" stroke="none"/>',
    '</g></g>'
  ].join('') : '';
  let stars = '';
  for (let i = 0; i < 48; i++) {
    stars += '<circle cx="' + ((i * 193 + 27) % 1400) + '" cy="' + ((i * 83 + 11) % 650) +
      '" r="' + (i % 8 === 0 ? 2 : .7) + '" fill="#e6d4ad" opacity="' + (.2 + i % 4 * .13) + '"/>';
  }

  parent.innerHTML = [
    '<svg class="stage-orbits" viewBox="0 0 1400 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
    '<defs><radialGradient id="' + name + '-stage-glow"><stop stop-color="#756086" stop-opacity="' +
        (closing ? '.48' : '.35') + '"/><stop offset="1" stop-color="#756086" stop-opacity="0"/></radialGradient>',
    closing ? '' : '<radialGradient id="hero-star-glow"><stop stop-color="#f6dfb0"/><stop offset=".42" stop-color="#f6dfb0"/><stop offset="1" stop-color="#d6b87d" stop-opacity="0"/></radialGradient>',
    closing ? '<radialGradient id="closing-orbit-glow"><stop stop-color="#ffdf98" stop-opacity=".65"/><stop offset="1" stop-color="#ffdf98" stop-opacity="0"/></radialGradient>' : '',
    '</defs><ellipse cx="700" cy="380" rx="590" ry="380" fill="url(#' + name + '-stage-glow)"/>',
    stars,
    '<g class="stage-orbit-lines" fill="none" stroke="#d6b87d">',
    '<g class="stage-orbit"><g class="stage-inclination"><ellipse cx="700" cy="380" rx="280" ry="254"/><ellipse cx="700" cy="380" rx="300" ry="277"/></g></g>',
    '<g class="stage-orbit stage-orbit-secondary"><g class="stage-inclination">',
    '<ellipse cx="700" cy="380" rx="405" ry="175" transform="rotate(-20 700 380)"/>',
    closing ? '<circle cx="361" cy="506" r="24" fill="url(#closing-orbit-glow)" stroke="none"/><circle cx="361" cy="506" r="2" fill="#ffe5af" stroke="none"/>' : '',
    '</g></g>' + faintOrbit + '</g>',
    pair,
    '<path d="M0 620L120 580 230 635 370 560 480 640 610 600 720 675 840 591 1000 650 1120 570 1240 620 1400 565V800H0Z" fill="#0c1020" fill-opacity=".8"/>',
    '<path d="M0 695L160 660 310 720 460 665 650 730 850 690 1050 735 1210 665 1400 710V800H0Z" fill="#080b18"/></svg>'
  ].join('');
  if (path) {
    const img = new Image();
    img.alt = '';
    img.className = 'stage-photo';
    img.decoding = 'async';
    img.style.visibility = 'hidden';
    img.onload = () => img.style.visibility = 'visible';
    img.onerror = () => img.remove();
    img.src = path;
    parent.append(img);
  }
}
stage($('#hero-art'), w.showHeroPhoto === false ? null : w.hero);
stage($('#closing-art'), w.closing, true);
const stageObserver = new IntersectionObserver(entries => {
  for (const entry of entries) entry.target.classList.toggle('stage-in-view', entry.isIntersecting);
});

for(const [i,person] of [w.groom,w.bride].entries()){
  const groom = i === 0;
  if(i===1)$('#couple-grid').append(el('div','amp reveal','&'));
  const a=el('article','reveal'),photo=el('div','photo flip-face'),shell=el('div','portrait-flip'),inner=el('div','flip-inner'),back=el('div','photo flip-face flip-back');
  media(photo, person.photo, i, () => i18n.t(groom ? 'couple.groomPortrait' : 'couple.bridePortrait'));
  media(back, null, i, () => i18n.t('couple.constellation'));
  back.append(el('span', 'portrait-monogram', person.name.slice(0,1)), bindCopy(el('span', 'portrait-quote'), groom ? 'couple.groomQuote' : 'couple.brideQuote'));
  inner.append(photo,back);shell.append(inner);

  const bio = bind(el('p'), () => i18n.content(person.bio));
  a.append(shell, bindCopy(el('p', 'eyebrow'), groom ? 'couple.groom' : 'couple.bride'), el('h3', '', person.fullName));
  const parents = [person.fatherName, person.motherName].filter(name => typeof name === 'string' && name.trim()).map(name => name.trim());
  if (parents.length) {
    a.append(bind(el('p', 'family'), () => i18n.t(groom ? 'couple.son' : 'couple.daughter', {parents: i18n.join(parents)})));
  }
  a.append(bio);
  $('#couple-grid').append(a)
}

const positions = [[77 / 4, 231 / 3.3], [197 / 4, 81 / 3.3], [324 / 4, 185 / 3.3]];
let selectedStoryIndex;
function selectStory(index) {
  selectedStoryIndex = index;
  storyStars.forEach((star, i) => star.setAttribute('aria-pressed', String(i === index)));
}

function renderStoryPreview() {
  const index = selectedStoryIndex;
  const data = w.story[index];
  const detail = $('#story-detail');
  const photo = el('div', 'photo');
  const chapter = bind(el('p', 'eyebrow'), () => i18n.t('story.chapter', {number: i18n.number(index + 1, 2)}));
  media(photo, data.photo, index, () => i18n.t('story.photo', {number: i18n.number(index + 1)}));
  detail.replaceChildren(photo, chapter,
    bind(el('h3'), () => i18n.content(data.title)),
    bind(el('p'), () => i18n.content(data.text)));
}

const realm = el('dialog','memory-realm');
realm.setAttribute('aria-labelledby','memory-heading');
const scene = el('article','memory-scene');
const framePhoto = el('div','photo memory-landscape');
const prose = el('div','memory-prose');
const number = el('p','eyebrow');
const heading = el('h2');
heading.id='memory-heading';
const narrative = el('p','memory-narrative');
const back = bindCopy(el('button','memory-return'),'story.return');
const languages = $('.header-controls .language-switcher').cloneNode(true);
prose.append(number,heading,narrative,back);
scene.append(framePhoto,prose,languages);
realm.append(scene);
document.body.append(realm);
let traveling=false;
async function visitMemory(index, returning=false){
  if(traveling || realm.open !== returning)return;
  traveling=true;
  if(!returning)selectStory(index);
  const chapterIndex = selectedStoryIndex;
  const button = storyStars[chapterIndex];
  const source=returning?back:button;
  const rect=source.getBoundingClientRect();
  const origin={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  if(!returning){
    visitedStoryStars.add(button);
    storyGuide?.finish();
    button.classList.add('destiny-chosen');
    $('#constellation').classList.add('destiny-lit');
    const data=w.story[chapterIndex];
    media(framePhoto,data.photo,chapterIndex,()=>i18n.t('story.photo',{number:i18n.number(chapterIndex+1)}),false);
    bind(number,()=>i18n.t('story.chapter',{number:i18n.number(chapterIndex+1,2)}));
    bind(heading,()=>i18n.content(data.title));
    bind(narrative,()=>i18n.content(data.text));
    realm.showModal();
  }
  scene.inert=true;
  const veil=el('canvas','memory-veil');
  veil.setAttribute('aria-hidden','true');
  realm.append(veil);
  try{
    await travel(veil,origin,returning, swapScene,reduced);
  }finally{
    veil.remove();
    scene.inert=false;
    if(returning){
      realm.close();button.focus({preventScroll:true});
      storyGuide = nextStoryGuide();
      storyGuide?.start();
    }else back.focus({preventScroll:true});
    traveling=false;
  }
  function swapScene(){
    scene.classList.toggle('arrived',!returning);
    button.classList.remove('destiny-chosen');
    $('#constellation').classList.remove('destiny-lit');
    if(!returning){
      renderStoryPreview();
      scene.scrollTop=0;
    }
  }
}
back.onclick=()=>visitMemory(selectedStoryIndex,true);
realm.addEventListener('cancel',e=>{e.preventDefault();if(!traveling)back.click();});

const storyStars = w.story.map((entry, index) => {
  const button = el('button', 'star-button');
  const glyph = el('span', 'story-star-glyph', '✦');
  glyph.setAttribute('aria-hidden', 'true');
  const visual = el('span', 'story-star-visual');
  visual.append(glyph);
  button.append(visual);
  const [x, y] = positions[index] || [50, 50];
  button.style.left = x + '%';
  button.style.top = y + '%';
  bind(button, () => i18n.content(entry.title) || i18n.t('story.chapter', {number: i18n.number(index + 1, 2)}), 'aria-label');
  button.onclick = () => visitMemory(index);
  $('#star-buttons').append(button);
  return button;
});
if (storyStars.length) {
  selectStory(0);
  renderStoryPreview();
}

const countdownUnits = [
  ['day.days', 86400], ['day.hours', 3600, 24], ['day.minutes', 60, 60], ['day.seconds', 1, 60]
];
const countdownValues = countdownUnits.map(([key]) => {
  const tile = el('div');
  const value = el('strong');
  tile.append(value, bindCopy(el('small'), key));
  $('#countdown').append(tile);
  return value;
});
let countdownSeconds = 0;
function displayCountdown() {
  countdownUnits.forEach(([, divisor, limit], index) => {
    const total = Math.floor(countdownSeconds / divisor);
    applyCopy(countdownValues[index], null, i18n.number(limit ? total % limit : total, 2));
  });
}
const weddingStart = new Date(w.date).getTime();
let countdownTimer = 0;
let countdownVisible = false;
function updateCountdown() {
  countdownSeconds = Number.isFinite(weddingStart) ? Math.max(0, Math.floor((weddingStart - Date.now()) / 1000)) : 0;
  displayCountdown();
  if (!countdownSeconds && countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = 0;
  }
}
function syncCountdown() {
  if (countdownVisible && !document.hidden) {
    updateCountdown();
    if (countdownSeconds && !countdownTimer) countdownTimer = setInterval(updateCountdown, 1000);
  } else if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = 0;
  }
}
const countdownObserver = new IntersectionObserver(([entry]) => {
  countdownVisible = entry.isIntersecting;
  syncCountdown();
});
document.addEventListener('visibilitychange', syncCountdown);
updateCountdown();

w.events.forEach(event => {
  const card = el('article', 'event reveal');
  card.append(el('div', 'time', event.time),
    bind(el('h3'), () => i18n.content(event.name)),
    bind(el('p'), () => i18n.content(event.description)));
  $('#events').append(card);
});
bind($('#venue'), () => i18n.content(w.venue));
$('#location').textContent = w.address || w.location || '';
bind($('#dress'), () => i18n.content(w.dressCode));

const exactCoords=Number.isFinite(w.latitude)&&Number.isFinite(w.longitude);const mapQuery=exactCoords?`${w.latitude},${w.longitude}`:(w.address||w.location);const encoded=encodeURIComponent(mapQuery);
$('#map').href=w.mapUrl||`https://www.google.com/maps/search/?api=1&query=${encoded}`;
$('#directions').href=`https://www.google.com/maps/dir/?api=1&destination=${encoded}`;
bind($('#map-note'), () => i18n.content(w.mapNote) || i18n.t('day.mapPreview'));
$('#load-map').onclick=()=>{const iframe=el('iframe');bindCopy(iframe, 'day.mapTitle', {}, 'title');iframe.referrerPolicy='no-referrer';iframe.src=w.mapEmbedUrl||`https://maps.google.com/maps?q=${encoded}&output=embed`;iframe.loading='lazy';iframe.allowFullscreen=true;$('.map-illustration').replaceWith(iframe);$('#load-map').hidden=true};
function calendarText(value) {
  return String(value ?? '').replaceAll('\\', '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&');
}

$('#calendar').onclick = () => {
  if (!Number.isFinite(weddingStart)) return;
  const stamp = time => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const fields = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EVERAFTER//Wedding//EN', 'BEGIN:VEVENT',
    'DTSTART:' + stamp(weddingStart), 'DTEND:' + stamp(weddingStart + 5 * 60 * 60 * 1000),
    'SUMMARY:' + calendarText(i18n.t('day.calendarTitle', {names: coupleNames})),
    'LOCATION:' + calendarText(w.address || w.location),
    'DESCRIPTION:' + calendarText(i18n.t('day.calendarDescription')), 'END:VEVENT', 'END:VCALENDAR'];
  const url = URL.createObjectURL(new Blob([fields.join('\r\n')], {type: 'text/calendar;charset=utf-8'}));
  const link = el('a');
  link.href = url;
  link.download = 'everafter.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

let galleryIndex = 0;
const dialog = $('#lightbox');

function galleryLabel(key, index, padded = false) {
  return i18n.t(key, {number: i18n.number(index + 1, padded ? 2 : 1)});
}

function showPhoto(index) {
  if (!w.gallery.length) return;
  galleryIndex = (index + w.gallery.length) % w.gallery.length;
  const card = el('div', 'photo');
  const label = () => galleryLabel('gallery.photo', galleryIndex);
  media(card, w.gallery[galleryIndex], galleryIndex, label, false);
  $('#lightbox-art').replaceChildren(card);
  bind($('#lightbox-count'), () => i18n.t('gallery.position', {
    number: i18n.number(galleryIndex + 1), total: i18n.number(w.gallery.length)
  }));
  if (dialog.showModal && !dialog.open) dialog.showModal();
}

function particleBurst(target){if (!canvasAllowed()) return; const rect=target.getBoundingClientRect(), x=rect.left+rect.width*.72, y=rect.top+rect.height*.3;for(let i=0;i<8;i++){bursts.push({x,y,vx:Math.cos(i/8*Math.PI*2)*(35+Math.random()*35),vy:Math.sin(i/8*Math.PI*2)*(35+Math.random()*35),age:0,r:.8+Math.random()*1.4});}if (bursts.length > 160) bursts=bursts.slice(-160)}
w.gallery.forEach((path, index) => {
  const card = el('article', 'memory-card reveal');
  const button = el('button', 'memory-toggle');
  const inner = el('div', 'flip-inner');
  const front = el('div', 'photo flip-face');
  const back = el('div', 'photo flip-face flip-back');
  const zoom = bindCopy(el('button', 'memory-zoom'), 'gallery.zoom');
  button.type = zoom.type = 'button';
  button.setAttribute('aria-pressed', 'false');
  bind(button, () => galleryLabel(button.getAttribute('aria-pressed') === 'true' ? 'gallery.hide' : 'gallery.reveal', index), 'aria-label');
  media(front, null, index, () => galleryLabel('gallery.memory', index, true));
  media(back, path, index, () => galleryLabel('gallery.missing', index, true), true, () => galleryLabel('gallery.photo', index));
  inner.append(front, back);
  if (index === 0) {
    const visual = el('div', 'memory-card-visual');
    visual.append(inner);
    button.append(visual);
  } else {
    button.append(inner);
  }
  zoom.hidden = true;
  zoom.onclick = () => showPhoto(index);
  button.onclick = () => {
    const open = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(open));
    applyCopy(button, 'aria-label', galleryLabel(open ? 'gallery.hide' : 'gallery.reveal', index));
    card.classList.toggle('flipped', open);
    zoom.hidden = !open;
    particleBurst(card);
    if (open && index === 0) galleryGuide?.finish();
  };
  card.append(button, zoom);
  $('#gallery-grid').append(card);
});

$('#previous').onclick=()=>showPhoto(galleryIndex-1);$('#next').onclick=()=>showPhoto(galleryIndex+1);$('#close-lightbox').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight')showPhoto(galleryIndex+1);if(e.key==='ArrowLeft')showPhoto(galleryIndex-1)});let touchX=0;dialog.addEventListener('touchstart',e=>touchX=e.changedTouches[0].clientX,{passive:true});dialog.addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-touchX;if(Math.abs(delta)>50)showPhoto(galleryIndex+(delta<0?1:-1))},{passive:true});

// Language changes touch presentation only. Each form keeps its request and retry state.
const sheets = createSheetsClient(w.sheetsEndpoint);
const sendRSVP = createSubmission(sheets, 'rsvp');
const sendWish = createSubmission(sheets, 'wish');
const rsvpForm = $('#rsvp-form'), wishForm = $('#wish-form');
const rsvpStatus = $('#form-status'), wishStatus = $('#wish-status');
if (invitedGuest) {
  rsvpForm.elements.name.value = invitedGuest;
  wishForm.elements.name.value = invitedGuest;
}

for (const form of [rsvpForm, wishForm]) {
  const trap = el('input');
  trap.name = 'website';
  trap.type = 'text';
  trap.tabIndex = -1;
  trap.autocomplete = 'off';
  trap.setAttribute('aria-hidden', 'true');
  trap.style.cssText = 'position:absolute;left:-10000px;width:1px;height:1px;opacity:0';
  form.append(trap);
  form.addEventListener('input', event => event.target.removeAttribute('aria-invalid'));
}

for (const option of rsvpForm.elements.guests.options) {
  const count = Number(option.value);
  bind(option, () => i18n.t(count === 1 ? 'rsvp.guest' : 'rsvp.guestsPlural', {count: i18n.number(count)}));
}

const serverMessages = new Map([
  ['Please check your submission.', 'form.invalid'],
  ['Busy. Please try again.', 'form.busy'],
  ['Too many submissions. Please try again in a minute.', 'form.limit'],
  ['Unable to confirm submission. Please retry.', 'form.unconfirmed']
]);
function statusKey(error) {
  if (error?.name === 'AbortError') return 'form.timeout';
  if (error?.name === 'TypeError') return 'form.network';
  return serverMessages.get(error?.message) || 'form.error';
}
function showFieldError(status, field, key, values = {}) {
  bindCopy(status, key, values);
  field.setAttribute('aria-invalid', 'true');
  field.focus();
  return false;
}
function checkText(status, field, requiredKey) {
  if (requiredKey && !field.value.trim()) return showFieldError(status, field, requiredKey);
  if (field.value.trim().length > field.maxLength) return showFieldError(status, field, 'form.tooLong', {count: field.maxLength});
  return true;
}
function setBusy(form, busy) {
  form.querySelector('button[type="submit"]').disabled = busy;
  form.setAttribute('aria-busy', String(busy));
}

function syncAttendance() {
  rsvpForm.elements.guests.disabled = rsvpForm.elements.attendance.value === 'no';
}
rsvpForm.addEventListener('change', syncAttendance);
syncAttendance();

rsvpForm.onsubmit = async event => {
  event.preventDefault();
  if (!sheets.configured || rsvpForm.getAttribute('aria-busy') === 'true') return;
  const {name, attendance, guests, message, website} = rsvpForm.elements;
  const guestCount = attendance.value === 'no' ? 0 : Number(guests.value);
  if (!checkText(rsvpStatus, name, 'form.nameRequired')) return;
  if (!attendance.value) {
    showFieldError(rsvpStatus, attendance[0], 'rsvp.attendanceRequired');
    return;
  }
  if (attendance.value === 'yes' && (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 4)) {
    showFieldError(rsvpStatus, guests, 'rsvp.guestCountInvalid');
    return;
  }
  if (!checkText(rsvpStatus, message)) return;
  const data = {name: name.value.trim(), attendance: attendance.value, guests: guestCount, message: message.value.trim(), website: website.value};
  setBusy(rsvpForm, true);
  bindCopy(rsvpStatus, 'rsvp.sending');
  try {
    await sendRSVP(data);
    bindCopy(rsvpStatus, 'rsvp.success');
  } catch (error) {
    bindCopy(rsvpStatus, statusKey(error));
  } finally {
    setBusy(rsvpForm, false);
  }
};

const WISH_PREVIEW_SIZE = 4;
const WISH_INTERVAL_MS = 2000;
const WISH_TRANSITION_MS = 700;
const wishCount = $('#wish-count'), wishList = $('#wish-list'), wishToggle = $('#more-wishes');
const wishTrack = el('div');
wishList.append(wishTrack);
let wishItems = [], wishLimited = false, wishesLoaded = false, loadingWishes = false;
let wishStart = 0, wishesExpanded = false, wishesVisible = false;
let wishTimer, wishSlide;
bindCopy(wishCount, 'wishes.connecting');

function wishRow(item) {
  const row = el('article', 'wish-entry');
  const top = el('div', 'wish-entry-top');
  const time = bind(el('time'), () => i18n.date(item.date, w.timeZone));
  if (item.date && Number.isFinite(new Date(item.date).getTime())) time.dateTime = new Date(item.date).toISOString();
  top.append(el('strong', '', item.name), time);
  row.append(top, el('p', '', item.message));
  return row;
}

function endWishSlide(advance) {
  if (!wishSlide) return;
  if (advance) {
    wishTrack.firstElementChild.remove();
    wishStart = (wishStart + 1) % wishItems.length;
  } else {
    wishTrack.lastElementChild.remove();
  }
  wishSlide.movement.onfinish = null;
  wishSlide.movement.cancel();
  wishSlide.resize.cancel();
  wishSlide = null;
  wishList.removeAttribute('data-sliding');
}

function advanceWish() {
  if (wishSlide) return;
  const height = parseFloat(getComputedStyle(wishTrack).height);
  const outgoing = parseFloat(getComputedStyle(wishTrack.firstElementChild).height);
  const incoming = wishRow(wishItems[(wishStart + WISH_PREVIEW_SIZE) % wishItems.length]);
  wishList.setAttribute('data-sliding', '');
  wishTrack.append(incoming);
  const nextHeight = height - outgoing + parseFloat(getComputedStyle(incoming).height);
  const timing = {duration: WISH_TRANSITION_MS, easing: 'cubic-bezier(.27,.73,.23,1)', fill: 'both'};
  const resize = wishList.animate([{height: height + 'px'}, {height: nextHeight + 'px'}], timing);
  const movement = wishTrack.animate([{transform:'translateY(0)'}, {transform:'translateY(-' + outgoing + 'px)'}], timing);
  wishSlide = {resize, movement};
  movement.onfinish = () => endWishSlide(true);
}

function syncWishRotation() {
  clearInterval(wishTimer);
  if (wishesVisible && !document.hidden && !wishesExpanded && wishItems.length > WISH_PREVIEW_SIZE) {
    wishTimer = setInterval(advanceWish, WISH_INTERVAL_MS);
  } else {
    endWishSlide(false);
  }
}
const wishObserver = new IntersectionObserver(([entry]) => {
  wishesVisible = entry.isIntersecting;
  syncWishRotation();
});
wishObserver.observe(wishList);
document.addEventListener('visibilitychange', syncWishRotation);
window.addEventListener('pagehide', () => {
  wishObserver.disconnect();
  wishesVisible = false;
  syncWishRotation();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) wishObserver.observe(wishList);
});

function renderWishes() {
  endWishSlide(false);
  wishTrack.replaceChildren();
  bind(wishCount, () => wishesLoaded
    ? i18n.t(wishItems.length === 1 && !wishLimited ? 'wishes.one' : 'wishes.many', {
      count: i18n.number(wishItems.length) + (wishLimited ? '+' : '')
    })
    : i18n.t('wishes.unavailable'));
  if (!wishItems.length) {
    wishTrack.append(bindCopy(el('p', 'wish-empty'), wishesLoaded ? 'wishes.empty' : 'wishes.unavailable'));
  }
  const visibleCount = wishesExpanded ? wishItems.length : Math.min(wishItems.length, WISH_PREVIEW_SIZE);
  for (let i = 0; i < visibleCount; i++) {
    wishTrack.append(wishRow(wishItems[(wishStart + i) % wishItems.length]));
  }
  wishToggle.hidden = wishItems.length <= WISH_PREVIEW_SIZE;
  wishToggle.setAttribute('aria-controls', 'wish-list');
  wishToggle.setAttribute('aria-expanded', String(wishesExpanded));
  wishToggle.dataset.i18n = wishesExpanded ? 'wishes.less' : 'wishes.more';
  wishToggle.textContent = i18n.t(wishToggle.dataset.i18n);
  syncWishRotation();
}


async function refreshWishes() {
  if (!sheets.configured || loadingWishes) return;
  loadingWishes = true;
  $('#refresh-wishes').disabled = true;
  try {
    const result = await sheets.list();
    if (!Array.isArray(result.items)) throw new Error('Invalid guestbook response');
    const currentWish = wishItems[wishStart];
    wishItems = result.items.filter(item => item && typeof item.name === 'string' && typeof item.message === 'string');
    wishStart = 0;
    if (wishItems.length <= WISH_PREVIEW_SIZE) wishesExpanded = false;
    else if (!wishesExpanded && currentWish) {
      wishStart = Math.max(0, wishItems.findIndex(item =>
        item.name === currentWish.name && item.date === currentWish.date && item.message === currentWish.message));
    }
    wishLimited = !!result.limited;
    wishesLoaded = true;
    renderWishes();
  } catch {
    if (!wishesLoaded) renderWishes();
    bindCopy(wishCount, 'wishes.refreshError');
  } finally {
    loadingWishes = false;
    $('#refresh-wishes').disabled = false;
  }
}
$('#more-wishes').onclick = () => {
  wishesExpanded = !wishesExpanded;
  wishStart = 0;
  renderWishes();
};
$('#refresh-wishes').onclick = refreshWishes;

wishForm.onsubmit = async event => {
  event.preventDefault();
  if (!sheets.configured || wishForm.getAttribute('aria-busy') === 'true') return;
  const {name, message, website} = wishForm.elements;
  if (!checkText(wishStatus, name, 'form.nameRequired') || !checkText(wishStatus, message, 'wishes.required')) return;
  const data = {name: name.value.trim(), message: message.value.trim(), website: website.value};
  setBusy(wishForm, true);
  bindCopy(wishStatus, 'wishes.sending');
  try {
    await sendWish(data);
    if (message.value.trim() === data.message) message.value = '';
    bindCopy(wishStatus, 'wishes.success');
    await refreshWishes();
  } catch (error) {
    bindCopy(wishStatus, statusKey(error));
  } finally {
    setBusy(wishForm, false);
  }
};

if (sheets.configured) {
  refreshWishes();
  setInterval(() => {
    if (document.hidden) return;
    const rect = $('#wishes').getBoundingClientRect();
    if (rect.top < innerHeight && rect.bottom > 0) refreshWishes();
  }, 60000);
} else {
  renderWishes();
  setBusy(rsvpForm, true);
  setBusy(wishForm, true);
  $('#refresh-wishes').disabled = true;
  bindCopy(rsvpStatus, 'form.notConnected');
  bindCopy(wishStatus, 'form.notConnected');
}

const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting&&document.body.classList.contains('opened')){e.target.classList.add('shown');observer.unobserve(e.target)}}),{threshold:.12});
function observe(){ $$('.reveal').forEach((e,i)=>{e.style.setProperty('--delay',`${i%3*85}ms`); observer.observe(e)}) }

const wipe = $('#celestial-wipe');
wipe.append(el('div', 'dust-veil'));
for (let i = 0; i < 42; i++) {
  const star = el('i', 'wipe-star', i % 4 === 0 ? '✦' : '✧');
  star.style.setProperty('--x', (i * 47 + 13) % 100 + '%');
  star.style.setProperty('--y', (i * 23 + 19) % 100 + '%');
  star.style.setProperty('--d', (i % 9) * 70 + 'ms');
  star.style.setProperty('--size', 8 + (i % 5) * 5 + 'px');
  wipe.append(star);
}
wipe.addEventListener('animationend', event => {
  if (event.target === wipe && event.animationName === 'wipe-lifetime') wipe.classList.remove('active');
});
function dustWipe() {
  if (reduced.matches || document.hidden) return;
  if (wipe.classList.contains('active')) {
    for (const animation of wipe.getAnimations({subtree: true})) animation.currentTime = 0;
  } else {
    wipe.classList.add('active');
  }
}

const startChapters = createChapterNavigation($('main'), $('header'),
  (node, key, attribute) => bindCopy(node, key, {}, attribute));

let mainOpened = false;
let enteringGate = false;
async function openInvitation() {
  if (enteringGate || mainOpened || !loader.hidden) return;
  enteringGate = true;
  const cover = $('#cover');
  const arch = $('.cover-arch');
  const gate = el('div', 'gate-space');
  gate.setAttribute('aria-hidden', 'true');
  if (!reduced.matches) {
    for (const side of ['left', 'right']) {
      const door = el('div', 'gate-door ' + side);
      door.innerHTML = `<svg viewBox="0 0 150 420" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor"><path d="M8 416V195Q8 38 143 7V416ZM18 406V199Q18 59 133 25V406Z"/><ellipse cx="149" cy="228" rx="98" ry="113"/><ellipse cx="149" cy="228" rx="77" ry="91"/><path d="M149 93L52 228l97 135M149 132L76 228l73 96M28 312l16-29 17 10 34-51"/><circle cx="44" cy="283" r="2"/><circle cx="61" cy="293" r="2"/></g><path fill="currentColor" d="m148 203 4 20 12 5-12 5-4 20-4-20-12-5 12-5Z"/></svg>`;
      gate.append(door);
    }
    arch.append(gate);
    cover.classList.add('gate-opening');
    const crossing = arch.getAnimations().find(a => a.animationName === 'gate-cross');
    const finish = () => crossing?.finish();
    reduced.addEventListener('change', finish, {once:true});
    try { await crossing?.finished; } catch { /* Continue if the animation was cancelled. */ }
    reduced.removeEventListener('change', finish);
  }
  mainOpened = true;
  dustWipe();
  document.body.classList.add('opened');
  $('#cover').classList.add('dismissed');
  $('#cover').inert=true;
  $('#site').inert=false;
  observe();
  observePortraits();
  storyGuide?.start();
  galleryGuide?.start();
  stageObserver.observe($('#home'));
  stageObserver.observe($('#closing'));
  countdownObserver.observe($('#countdown'));
  startChapters();
  $('#site').querySelector('.wordmark').focus({preventScroll:true});
  const clean = () => {
    gate.remove();
    cover.classList.remove('gate-opening');
    enteringGate = false;
  };
  Promise.allSettled(cover.getAnimations().map(a => a.finished)).then(clean);
}
$('#open').onclick=openInvitation;

const loader=$('#loader'), rotor=$('.orbit-rotor');
let entryState='loading', assetsReady=document.readyState==='complete', introAutoTimer=0;
for(let i=0;i<54;i++){const star=el('i','entry-dot'); star.style.cssText=`left:${(i*73+11)%100}%;top:${(i*37+7)%100}%;--d:${i%9*.45}s;--s:${i%8===0?2:1}px`; $('.entry-stars').append(star)}
for(let i=0;i<24;i++){const tick=document.createElementNS('http://www.w3.org/2000/svg','line'); tick.setAttribute('x1','180'); tick.setAttribute('x2','180'); tick.setAttribute('y1','31'); tick.setAttribute('y2',i%6===0?'24':'28'); tick.setAttribute('transform',`rotate(${i*15} 180 180)`); $('.orbit-ticks').append(tick)}
bindCopy($('#entry-hint'), 'loader.wait');
function setEntryReady(){ if(entryState==='entered'||entryState==='entering')return; entryState='ready'; loader.classList.add('ready'); bindCopy($('#entry-hint'), 'loader.ready'); }
function beginEntry(auto=false){ if(entryState==='entering'||entryState==='entered')return; entryState='entering'; clearTimeout(entryReadyTimer); clearTimeout(entryFallbackTimer); loader.classList.add('entering'); dustWipe(); $('#cover').inert=false; bindCopy($('#entry-hint'), auto ? 'loader.auto' : 'loader.opening'); setTimeout(()=>{$('#cover').append(openingControls); loader.hidden=true; entryState='entered'; syncCanvas(); $('#open').focus({preventScroll:true});}, reduced.matches?0:1450); }
if(!assetsReady) window.addEventListener('load',()=>{assetsReady=true; setEntryReady()},{once:true});
const entryReadyTimer=setTimeout(()=>{assetsReady=true; setEntryReady()},800);
rotor.addEventListener('animationiteration',()=>{ if(entryState==='entered'||entryState==='entering')return; if(introAutoTimer>=1 && assetsReady) beginEntry(true); introAutoTimer++; });
const entryFallbackTimer=setTimeout(()=>beginEntry(true),5700);
loader.addEventListener('click', event => {
  if (!event.target.closest('[data-opening-controls]')) beginEntry(false);
});
document.addEventListener('keydown', event => {
  if (['Enter', ' '].includes(event.key) && !event.target.closest?.('[data-opening-controls]') && entryState !== 'entered' && entryState !== 'entering') {
    event.preventDefault();
    beginEntry(false);
  }
});

const sky = $('#sky'), spark = $('#sparks');
const ctx = sky.getContext('2d'), fx = spark.getContext('2d');
const pointer = {x: 0, y: 0, active: false};
let width = 0, height = 0, pixelRatio = 0;
let stars = [], bursts = [], rings = [];
let lastFrame = 0, canvasFrame = 0, effectsDrawn = false;

function resizeCanvas() {
  if (reduced.matches) return;
  const dpr = Math.min(devicePixelRatio || 1, 1.7);
  if (width === innerWidth && height === innerHeight && pixelRatio === dpr) return;
  width = innerWidth;
  height = innerHeight;
  pixelRatio = dpr;
  for (const [canvas, context] of [[sky, ctx], [spark, fx]]) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  effectsDrawn = false;
  stars = Array.from({length: Math.min(330, Math.max(110, Math.floor(width * height / 4400)))}, () => {
    const x = Math.random() * width, y = Math.random() * height;
    return {x, y, bx: x, by: y, vx: 0, vy: 0, r: .35 + Math.random() * 1.25,
      phase: Math.random() * Math.PI * 2, depth: .45 + Math.random() * .55};
  });
}
function clearPointer() {
  mouseSample = null;
  pointer.active = false;
}
function trackPointer(event) {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  pointer.active = true;
}
function canvasAllowed() {
  return loader.hidden && !document.hidden && !reduced.matches;
}
window.addEventListener('resize', resizeCanvas, {passive: true});
let mouseSample = null;
let lastEmission = -Infinity;
let trail = [];
function trackMouse(event) {
  trackPointer(event);
  const x = event.clientX, y = event.clientY, now = performance.now();
  if (!mouseSample) { mouseSample = {x,y}; return; }
  if (now - lastEmission < 24 || Math.hypot(x-mouseSample.x,y-mouseSample.y) < 7) return;
  mouseSample = {x,y};
  lastEmission = now;
  if (trail.length >= 32) trail.shift();
  trail.push({x,y, age:0, life:.3+Math.random()*.48, drift:Math.random()*18-9,
    size:1+Math.random()*1.5, star:Math.random()<.42, phase:Math.random()*6});
}
window.addEventListener('pointermove', event => {
  if (!canvasAllowed()) return;
  if (event.pointerType === 'mouse') trackMouse(event);
  if (event.pointerType === 'touch' && event.isPrimary && event.buttons) trackPointer(event);
}, {passive:true});
for (const name of ['pointerup','pointercancel']) {
  window.addEventListener(name, e => { if (e.pointerType === 'touch') clearPointer(); }, {passive:true});
}
// Touch events continue delivering native pan coordinates after pointercancel.
for (const name of ['touchstart','touchmove','touchend','touchcancel']) {
  window.addEventListener(name, e => {
    if (canvasAllowed() && e.touches.length === 1) trackPointer(e.touches[0]);
    else clearPointer();
  }, {passive:true,capture:true});
}
window.addEventListener('pointerout', event => {
  if (!event.relatedTarget) clearPointer();
});
window.addEventListener('blur', clearPointer);
window.addEventListener('pointerdown', event => {
  if (!canvasAllowed() || event.button !== 0) return;
  const x = event.clientX, y = event.clientY;
  rings.push({x, y, age: 0});
  for (let i = 0; i < 15; i++) {
    const angle = Math.random() * Math.PI * 2, speed = 25 + Math.random() * 100;
    bursts.push({x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, r: .6 + Math.random() * 1.6});
  }
  if (event.pointerType === 'touch') {
    trackPointer(event);
    mouseSample = null;
  }
  if (bursts.length > 180) bursts = bursts.slice(-180);
  if (rings.length > 8) rings = rings.slice(-8);
}, {passive: true});

function drawStars(now, dt) {
  ctx.clearRect(0, 0, width, height);
  const step = Math.min(1, dt * 60);
  const damping = Math.pow(.83, step);
  const twinkleTime = now * .0011;
  const radius = Math.max(100, Math.min(205, Math.min(width,height)*.27));
  for (const star of stars) {
    let tx = star.bx, ty = star.by;
    if (pointer.active) {
      const dx = star.bx - pointer.x, dy = star.by - pointer.y;
      const radiusSquared = dx * dx + dy * dy;
      if (radiusSquared > 0 && radiusSquared < radius * radius) {
        const distance = Math.sqrt(radiusSquared);
        const force = (1 - distance / radius) * radius * (.86 + .24 * star.depth) / distance;
        tx += dx * force;
        ty += dy * force;
      }
    }
    star.vx = (star.vx + (tx - star.x) * .038 * step) * damping;
    star.vy = (star.vy + (ty - star.y) * .038 * step) * damping;
    star.x += star.vx * step;
    star.y += star.vy * step;
    ctx.globalAlpha = .22 + .48 * (.5 + .5 * Math.sin(twinkleTime * star.depth + star.phase));
    ctx.fillStyle = star.depth > .78 ? '#f0d7a1' : star.depth > .62 ? '#ede5d7' : '#c3bddc';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
    if (star.r > 1.45) {
      ctx.strokeStyle = '#e7d2a2';
      ctx.lineWidth = .5;
      ctx.beginPath();
      ctx.moveTo(star.x - 3, star.y);
      ctx.lineTo(star.x + 3, star.y);
      ctx.moveTo(star.x, star.y - 3);
      ctx.lineTo(star.x, star.y + 3);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawEffects(dt) {
  if (!effectsDrawn && !rings.length && !bursts.length && !trail.length) return;
  fx.clearRect(0, 0, width, height);
  fx.strokeStyle = '#e7c982';
  fx.lineWidth = .85;
  for (const ring of rings) {
    ring.age += dt;
    if (ring.age >= .65) continue;
    fx.globalAlpha = (1 - ring.age / .65) * .75;
    fx.beginPath();
    fx.arc(ring.x, ring.y, 5 + ring.age * 85, 0, Math.PI * 2);
    fx.stroke();
    fx.globalAlpha *= .45;
    fx.beginPath();
    fx.arc(ring.x, ring.y, 2 + ring.age * 55, 0, Math.PI * 2);
    fx.stroke();
  }
  if (rings.length) rings = rings.filter(ring => ring.age < .65);
  const drag = Math.pow(.35, dt);
  fx.fillStyle = '#f9dfa6';
  for (const burst of bursts) {
    burst.age += dt;
    if (burst.age >= .8) continue;
    burst.vx *= drag;
    burst.vy *= drag;
    burst.x += burst.vx * dt;
    burst.y += burst.vy * dt;
    fx.globalAlpha = 1 - burst.age / .8;
    fx.beginPath();
    fx.arc(burst.x, burst.y, burst.r, 0, Math.PI * 2);
    fx.fill();
  }
  if (bursts.length) bursts = bursts.filter(burst => burst.age < .8);
  for (const p of trail) {
    p.age += dt;
    if (p.age >= p.life) continue;
    p.x += p.drift*dt;
    p.y += 12*dt;
    fx.globalAlpha = (1-p.age/p.life)*(.7+.3*Math.sin(p.phase+p.age*18));
    fx.beginPath();
    if (p.star) {
      for (let i=0;i<8;i++) {
        const angle=i*Math.PI/4, r=i%2?p.size*.28:p.size*1.6;
        fx.lineTo(p.x+Math.cos(angle)*r,p.y+Math.sin(angle)*r);
      }
    } else fx.arc(p.x,p.y,p.size*.65,0,Math.PI*2);
    fx.fill();
  }
  if (trail.length) trail = trail.filter(p => p.age < p.life);
  fx.globalAlpha = 1;
  effectsDrawn = trail.length > 0 || rings.length > 0 || bursts.length > 0;
}

function drawFrame(now) {
  const dt = lastFrame ? Math.max(0, Math.min(.04, (now - lastFrame) / 1000)) : .016;
  lastFrame = now;
  drawStars(now, dt);
  drawEffects(dt);
  canvasFrame = requestAnimationFrame(drawFrame);
}

function syncCanvas() {
  cancelAnimationFrame(canvasFrame);
  canvasFrame = 0;
  lastFrame = 0;
  if (canvasAllowed()) {
    resizeCanvas();
    canvasFrame = requestAnimationFrame(drawFrame);
  } else {
    clearPointer();
    trail.length = 0;
    rings.length = 0;
    bursts.length = 0;
    if (effectsDrawn) fx.clearRect(0, 0, width, height);
    effectsDrawn = false;
  }
}

function syncDecorations() {
  document.documentElement.classList.toggle('document-hidden', document.hidden);
  if (document.hidden || reduced.matches) wipe.classList.remove('active');
  syncCanvas();
}
document.addEventListener('visibilitychange', syncDecorations);
reduced.addEventListener('change', syncDecorations);
syncDecorations();

// Observe the stable shells and use separate enter/exit thresholds to avoid chatter.
const portraitObserver = new IntersectionObserver(entries => {
  for (const {target, intersectionRatio} of entries) {
    if (intersectionRatio >= .3) target.classList.add("is-front");
    else if (intersectionRatio <= .08) target.classList.remove("is-front");
  }
}, {threshold: [.08, .3]});

function observePortraits() {
  $$(".portrait-flip").forEach(card => portraitObserver.observe(card));
}

function createGuide(target, instruction, ornament) {
  if (!target) return;
  const guide = el("span", "interaction-guide");
  guide.setAttribute("aria-hidden", "true");
  guide.hidden = true;
  const outline = el("span", "guide-outline");
  const marker = el("span", "guide-marker");
  const cursor = el("span", "guide-arrow");
  cursor.innerHTML = '<svg width="32" height="32" viewBox="0 0 32 32"><path d="M8 6L10 24L15 18L19 25L22 23L18 17L26 16Z" fill="#fff1cf" stroke="#201917" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 6L15 18L10 24Z" fill="#d6b87d"/></svg>';
  const ripple = el("span", "guide-ripple");
  marker.append(cursor, ripple);
  const ornamentMarker = ornament && el("span", "guide-marker");
  if (ornamentMarker) {
    ornamentMarker.append(ripple);
    ornament.append(outline, ornamentMarker);
  }
  if (!ornament) guide.append(outline);
  guide.append(marker, bindCopy(el('span', 'guide-label'), instruction));
  (target.querySelector('.memory-card-visual') || target).append(guide);
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= .4) guide.hidden = false;
    else if (entry.intersectionRatio <= .12) guide.hidden = true;
  }, {threshold: [.12, .4]});
  return {
    start: () => observer.observe(target),
    finish() {
      observer.disconnect();
      guide.remove();
      outline.remove();
      ornamentMarker?.remove();
    }
  };
}

const visitedStoryStars = new Set(storyStars.filter(star => star.getAttribute('aria-pressed') === 'true'));
function nextStoryGuide() {
  const target = storyStars.find(star => !visitedStoryStars.has(star));
  return createGuide(target, 'story.guide', target?.querySelector('.story-star-visual'));
}
let storyGuide = nextStoryGuide();
const galleryGuide = createGuide($(".memory-toggle"), "gallery.guide");

// Keep selection native. Only a settled, visible range supplies particle positions.
const forcedColors = matchMedia("(forced-colors: active)");
const selectionExcluded = "form,input,textarea,select,[contenteditable],[role=textbox]";
let selectionTimer = 0, sparkleTimer = 0, sparkleLayer = null;

function clearSelectionEffect() {
  if (selectionTimer) clearTimeout(selectionTimer);
  if (sparkleTimer) clearTimeout(sparkleTimer);
  selectionTimer = sparkleTimer = 0;
  sparkleLayer?.remove();
  sparkleLayer = null;
}

function selectionSparkles() {
  const selection = getSelection();
  if (!selection?.rangeCount || selection.isCollapsed || document.activeElement?.closest(selectionExcluded)) return;
  const range = selection.getRangeAt(0);
  const site = $("#site");
  const belongsToPage = node => {
    const element = node instanceof Element ? node : node.parentElement;
    return site.contains(element) && !element.closest(selectionExcluded);
  };
  if (!belongsToPage(range.startContainer) || !belongsToPage(range.endContainer)) return;

  const viewport = window.visualViewport;
  const left = (viewport?.offsetLeft ?? 0) + 7;
  const top = (viewport?.offsetTop ?? 0) + 7;
  const right = left + (viewport?.width ?? innerWidth) - 14;
  const bottom = top + (viewport?.height ?? innerHeight) - 14;
  const rects = Array.from(range.getClientRects(), rect => ({
    left: Math.max(left, rect.left), right: Math.min(right, rect.right),
    top: Math.max(top, rect.top), bottom: Math.min(bottom, rect.bottom)
  })).filter(rect => rect.right > rect.left && rect.bottom > rect.top);
  if (!rects.length) return;

  const first = rects[0], last = rects.at(-1);
  const points = [
    [first.left, first.top - 4],
    [first.right, first.top - 5],
    [last.right, last.bottom + 4]
  ];
  if (first !== last) points.push([last.left, last.bottom + 4]);

  sparkleLayer = el("div", "selection-sparkles");
  sparkleLayer.setAttribute("aria-hidden", "true");
  points.forEach(([x, y], index) => {
    const star = el("span", "selection-sparkle");
    star.style.left = Math.max(left, Math.min(right, x)) + "px";
    star.style.top = Math.max(top, Math.min(bottom, y)) + "px";
    star.style.animationDelay = index * 35 + "ms";
    sparkleLayer.append(star);
  });
  document.body.append(sparkleLayer);
  sparkleTimer = setTimeout(clearSelectionEffect, 780);
}

document.addEventListener("selectionchange", () => {
  clearSelectionEffect();
  if (mainOpened && !document.hidden && !reduced.matches && !forcedColors.matches && !getSelection()?.isCollapsed) {
    selectionTimer = setTimeout(selectionSparkles, 180);
  }
});
for (const target of [window, window.visualViewport]) {
  target?.addEventListener("scroll", clearSelectionEffect, {passive: true});
  target?.addEventListener("resize", clearSelectionEffect, {passive: true});
}
document.addEventListener("visibilitychange", clearSelectionEffect);
reduced.addEventListener("change", clearSelectionEffect);
forcedColors.addEventListener("change", clearSelectionEffect);

const toastEl = $('#toast');
function toast(key) {
  bindCopy(toastEl, key);
  toastEl.classList.add('show');
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

renderLanguage();
document.documentElement.classList.remove('i18n-pending');
let languageFrame = 0;
$$('[data-language]').forEach(button => {
  button.addEventListener('click', () => {
    if (!i18n.setLanguage(button.dataset.language)) return;
    const root = document.documentElement;
    // Changed line wrapping should not move the visitor's scroll position.
    root.classList.add('changing-language');
    if (root.classList.contains('chapter-snaps')) root.classList.add('chapter-snap-deferred');
    renderLanguage();
    displayCountdown();
    cancelAnimationFrame(languageFrame);
    languageFrame = requestAnimationFrame(() => {
      languageFrame = requestAnimationFrame(() => {
        root.classList.remove('changing-language');
      });
    });
  });
});
