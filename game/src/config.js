// Kail Senja — every tuning number, species, spot, gear and time of day in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size. Money is in Indonesian Rupiah (Rp).

export const FIELD = { width: 1280, height: 720, horizonY: 205, waterTop: 205 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many catches finish one day on the lake. */
export const CATCHES_PER_DAY = 6;

export const TIMES = [
  { id: 'pagi', label: 'Pagi', sky: ['#ffd9a0', '#ffeecf', '#7ec8e3'], water: ['#3d9db5', '#1f6f8b'], sun: '#ffdf6b' },
  { id: 'siang', label: 'Siang', sky: ['#8ec9ee', '#cfeefb', '#5fb3e6'], water: ['#2f8fb0', '#17617e'], sun: '#fff3a0' },
  { id: 'senja', label: 'Senja', sky: ['#ff9a5c', '#ffc98a', '#7a5fa0'], water: ['#4a6a8a', '#2c3e5e'], sun: '#ff7a3c' },
  { id: 'malam', label: 'Malam', sky: ['#0d1530', '#1b2a52', '#31437a'], water: ['#16243d', '#0b1526'], sun: '#f4ead0' },
];

// Spots on Telaga Senja. depth changes how far the good fish sit; calm changes bite speed.
export const SPOTS = [
  {
    id: 'dermaga', name: 'Dermaga Kayu', blurb: 'Air tenang, ikan jinak. Cocok untuk pemula.',
    depth: 1, calm: 1.15, castBonus: 0, species: ['mas', 'nila', 'koi'],
  },
  {
    id: 'teratai', name: 'Rawa Teratai', blurb: 'Di antara teratai, gurame dan lele bersembunyi.',
    depth: 2, calm: 1.0, castBonus: 6, species: ['nila', 'gurame', 'lele', 'belut'],
  },
  {
    id: 'lubuk', name: 'Lubuk Dalam', blurb: 'Air dalam dan gelap. Ikan besar, tarikan ganas.',
    depth: 3, calm: 0.8, castBonus: 12, species: ['patin', 'gabus', 'arwana', 'lele'],
  },
];

// Fish of Telaga Senja — all original names and values for this game.
// weightKg: [min, max]; valuePerKg: Rp per kg; fight: 0..1 pull strength; stamina: seconds of fight.
// times: which TIMES_OF_DAY slots the fish feeds in; bait: baits it likes (bite faster).
export const SPECIES = {
  mas:    { name: 'Ikan Mas',    color: '#e8a33d', belly: '#f6d488', weightKg: [0.5, 2.0], valuePerKg: 12000, fight: 0.25, stamina: 6,  times: ['pagi', 'siang'],        bait: ['cacing'] },
  nila:   { name: 'Ikan Nila',   color: '#7a8a99', belly: '#c8d2da', weightKg: [0.3, 1.5], valuePerKg: 10000, fight: 0.3,  stamina: 6,  times: ['siang', 'senja'],       bait: ['cacing', 'jangkrik'] },
  gurame: { name: 'Gurame',      color: '#b08954', belly: '#e3c491', weightKg: [0.5, 2.5], valuePerKg: 25000, fight: 0.45, stamina: 9,  times: ['siang', 'senja'],       bait: ['jangkrik'] },
  lele:   { name: 'Lele',        color: '#3d4450', belly: '#9aa5b1', weightKg: [0.8, 3.0], valuePerKg: 15000, fight: 0.5,  stamina: 10, times: ['malam', 'senja'],      bait: ['jangkrik', 'udang'] },
  patin:  { name: 'Patin',       color: '#8fa3b5', belly: '#dfe9ef', weightKg: [1.0, 4.0], valuePerKg: 18000, fight: 0.55, stamina: 12, times: ['pagi', 'senja'],        bait: ['udang'] },
  gabus:  { name: 'Gabus',       color: '#4a6741', belly: '#b9c98f', weightKg: [0.8, 3.5], valuePerKg: 30000, fight: 0.75, stamina: 14, times: ['senja', 'malam'],      bait: ['udang', 'kilau'] },
  belut:  { name: 'Belut',       color: '#6b5a3e', belly: '#c9b183', weightKg: [0.3, 1.0], valuePerKg: 20000, fight: 0.6,  stamina: 8,  times: ['malam'],               bait: ['cacing'] },
  arwana: { name: 'Arwana Telaga', color: '#c0392b', belly: '#f0a080', weightKg: [1.0, 2.0], valuePerKg: 150000, fight: 0.9, stamina: 18, times: ['senja'],               bait: ['kilau'], rare: true },
  koi:    { name: 'Koi Senja',   color: '#e67e22', belly: '#fbe3c2', weightKg: [0.5, 1.5], valuePerKg: 120000, fight: 0.65, stamina: 12, times: ['senja'],               bait: ['kilau'], rare: true },
};

// Gear sold in the lakeside shop. A rod sets how far you can cast and how much line
// tension it can hold; a line sets the snap point; a bait changes what bites and how fast.
export const RODS = [
  { id: 'bambu',   name: 'Joran Bambu',   price: 0,      cast: 62, cap: 72,  blurb: 'Ringan dan lentur, warisan kakek.' },
  { id: 'fiber',   name: 'Joran Fiber',   price: 250000, cast: 82, cap: 86,  blurb: 'Lebih jauh, lebih kuat.' },
  { id: 'karbon',  name: 'Joran Karbon',  price: 750000, cast: 100, cap: 100, blurb: 'Untuk ikan besar di lubuk dalam.' },
];
export const LINES = [
  { id: 'nilon',   name: 'Senar Nilon',   price: 0,      snap: 90,  bite: 1.0, blurb: 'Senar biasa, cukup untuk pemula.' },
  { id: 'kepang',  name: 'Senar Kepang',  price: 150000, snap: 100, bite: 1.0, blurb: 'Hampir tak mungkin putus.' },
  { id: 'fluoro',  name: 'Senar Fluoro',  price: 200000, snap: 95,  bite: 1.35, blurb: 'Tak terlihat di air, ikan cepat menyambar.' },
];
export const BAITS = [
  { id: 'cacing',  name: 'Cacing Tanah',  price: 0,      bite: 1.0,  rare: 0,    blurb: 'Umpan klasik, semua ikan kenal.' },
  { id: 'jangkrik', name: 'Jangkrik',     price: 50000,  bite: 1.25, rare: 0,    blurb: 'Berisik di air, lele dan gurame suka.' },
  { id: 'udang',   name: 'Udang Kecil',   price: 120000, bite: 1.3,  rare: 0.1,  blurb: 'Aroma kuat, gabus dan patin mendekat.' },
  { id: 'kilau',   name: 'Umpan Kilau',   price: 300000, bite: 1.15, rare: 0.5,  blurb: 'Berkilau di senja, memanggil ikan langka.' },
];

/** Line-tension zones during a fight: green is safe, yellow warns, red snaps the line. */
export const TENSION = { greenMax: 75, yellowMax: 90, slackMax: 12 };
/** Seconds a slack line (tension under slackMax) may last while a fish runs before it escapes. */
export const SLACK_LIMIT = 2.2;
/** Seconds of red-zone tension before the line snaps. */
export const SNAP_TIME = 0.8;
/** Seconds the player has to strike after a real bite. */
export const STRIKE_WINDOW = 0.95;

export const PALETTE = {
  backdrop: '#0d1520',
  panel: 'rgba(12, 20, 30, 0.88)',
  panelEdge: '#3d5a73',
  text: '#f2ede0',
  muted: '#a8b8c4',
  gold: '#f2c94c',
  green: '#5ec97a',
  yellow: '#f2c94c',
  red: '#e5534b',
  dock: '#6b4a2f',
  dockDark: '#4a3220',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best day's earnings are kept between visits (this browser only). */
export const BEST_KEY = 'kail-senja.best-day';
