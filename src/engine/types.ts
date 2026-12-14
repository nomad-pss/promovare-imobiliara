/** Orice sursă de imagine pe care o putem desena pe canvas și care are dimensiuni. */
export type Img = ImageBitmap | HTMLCanvasElement | OffscreenCanvas;

export type Transition =
  | 'fade' | 'slide' | 'zoom' | 'flash'
  | 'drop' | 'blade' | 'iris' | 'blinds' | 'flip' | 'slit' | 'portal' | 'warp' | 'splat'
  | 'bats' | 'burst' | 'heart' | 'leaves' | 'petals' | 'wave' | 'tear' | 'crack';

/** Stilurile cu scene desenate special (nu doar alte culori și fonturi). */
export type StyleId =
  | 'cinema' | 'space' | 'xmas'
  | 'halloween' | 'newyear' | 'love' | 'spring' | 'easter' | 'summer' | 'autumn' | 'blackfriday';

export interface Theme {
  name: string;
  /** Descriere scurtă afișată în interfață. */
  desc: string;
  bg: string;
  ink: string;
  acc: string;
  /** Fontul titlurilor (Google Fonts). */
  head: string;
  /** Grosimea fontului de titlu. */
  headWeight: number;
  trans: Transition;
  /** Secunde pe poză. */
  pace: number;
  /** Intensitatea efectului Ken Burns (zoom), ex. 0.12 = 12%. */
  kb: number;
  /** Textul de pe poze stă pe un card colorat (true) sau direct pe poză, cu umbră (false). */
  card: boolean;
  /** A doua culoare de accent (folosită de stiluri). */
  acc2?: string;
  /** Stilul cu scene proprii; lipsă = scenele clasice. */
  style?: StyleId;
  /** Muzica generată (presetare din sound.ts); implicit după stil și ritm. */
  music?: string;
}

export interface Photo {
  img: Img;
  /** Text afișat pe poză; gol = generat automat din date. */
  cap: string;
  /** URL pentru miniatura din interfață (doar pozele încărcate). */
  url?: string;
}

export type Seller = 'agency' | 'agent' | 'owner';

export interface Listing {
  rent: boolean;
  type: string;
  city: string;
  zone: string;
  price: number;
  cur: string;
  area: string;
  rooms: string;
  floor: string;
  year: string;
  feat: string[];
  phone: string;
  /** Cine publică anunțul. */
  seller: Seller;
  /** Numele agentului, al agenției sau al proprietarului. */
  agent: string;
  desc: string;
  hook: string;
}

export type SceneType = 'intro' | 'photo' | 'stats' | 'price' | 'outro';

export interface Scene {
  type: SceneType;
  start: number;
  dur: number;
  photo?: Photo;
  /** Indexul pozei, folosit pentru a varia direcția efectului Ken Burns. */
  i?: number;
  cap?: string;
}

export interface Timeline {
  scenes: Scene[];
  total: number;
  listing: Listing;
  theme: Theme;
  photos: Photo[];
  blurFirst: Img;
  blurLast: Img;
}
