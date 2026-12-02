// Fictional demo details. Replace them before sharing an invitation.
export const wedding = {
  sheetsEndpoint: "https://script.google.com/macros/s/AKfycbxz6k3I0-DbokLCo22zXbDrzzRh6Ma8Iw_atEsFfWn25rPC6D7JE-9ZhSnmvKeuB6rj/exec", // Paste your deployed Google Apps Script /exec URL here.
  defaultLanguage: 'id',
  // Leave unavailable parent names blank. Blank names are not displayed.
  groom: {
    name: 'Ryan', fullName: 'RyanK', fatherName: 'Bapak Bagia', motherName: 'Ibu Seriani',
    bio: {en: 'A quiet soul who found his favorite place in another person.', id: 'Pribadi yang tenang, yang menemukan tempat ternyamannya dalam diri seseorang.'},
    photo: './assets/images/groom.png'
  },
  bride: {
    name: 'Intan', fullName: 'IntanK', fatherName: 'Bapak Wiryawan', motherName: 'Ibu Srinadi',
    bio: {en: 'A little light, a little wonder, and a lifetime of reasons to smile.', id: 'Secercah cahaya, sedikit keajaiban, dan begitu banyak alasan untuk tersenyum seumur hidup.'},
    photo: './assets/images/bride.png'
  },
  date:'2027-06-19T16:00:00+09:00',
  timeZone: 'Asia/Tokyo',
  tagline: {en: 'Two souls. One constellation.', id: 'Dua jiwa, satu rasi bintang.'},
  coverTagline: {en: 'A little universe, made for two.', id: 'Semesta kecil untuk kita berdua.'},
  closingMessage: {en: 'Thank you for being part of our little universe.', id: 'Terima kasih telah menjadi bagian dari semesta kecil kami.'},
  location:'Fujikawaguchiko, Yamanashi, Japan',
  showHeroPhoto: false,
  hero:'./assets/images/hero.png',
  closing:'./assets/images/closing.png',
  music:'./assets/audio/wedding-theme.mp3',
  story:[
    {year:'01',title:{en:'The first hello',id:'Sapa pertama'},text:{en:'Somewhere between ordinary days, an extraordinary person appeared.',id:'Di sela hari-hari biasa, hadir seseorang yang istimewa.'},photo:'./assets/images/story-01.png '},
    {year:'02',title:{en:'A thousand little moments',id:'Seribu momen kecil'},text:{en:'A collection of quiet evenings, unexpected laughter, and the comfort of being understood.',id:'Malam-malam yang tenang, tawa yang datang tiba-tiba, dan rasa nyaman karena saling memahami.'},photo:'./assets/images/story-02.png'},
    {year:'03',title:{en:'The promise',id:'Sebuah janji'},text:{en:'Not a promise of perfect days, but of choosing one another through all of them.',id:'Kami berjanji untuk terus memilih satu sama lain, dalam suka dan duka.'},photo:'./assets/images/closing.png'}
  ],
  events:[
    {name:{en:'The ceremony',id:'Upacara pernikahan'},time:'16:00',description:{en:'The vows, the rings, and the beginning of forever.',id:'Janji diucapkan, cincin disematkan, dan perjalanan seumur hidup pun dimulai.'}},
    {name:{en:'The reception',id:'Resepsi'},time:'18:00',description:{en:'Dinner, music, and a night beneath the stars.',id:'Jamuan makan malam, alunan musik, dan kebersamaan di bawah bintang.'}}
  ],
  venue:{en:'Lake Kawaguchi · Garden celebration',id:'Danau Kawaguchi · Perayaan di taman'},
  address:'Fujikawaguchiko, Yamanashi, Japan',
  latitude:35.5179,
  longitude:138.7518,
  mapUrl:'https://www.google.com/maps/search/?api=1&qu  ery=Lake%20Kawaguchi%20Fujikawaguchiko%20Yamanashi%20Japan',
  mapEmbedUrl:'https://maps.google.com/maps?q=35.5179,138.7518&z=12&output=embed',
  dressCode:{en:'Garden evening attire · Champagne, ivory & midnight tones',id:'Busana elegan untuk pesta taman malam hari · Nuansa Champagne, Ivory & Midnight Blue'},
  gallery:['./assets/images/gallery-01.png','./assets/images/gallery-02.png','./assets/images/gallery-03.png','./assets/images/gallery-04.png']
};
