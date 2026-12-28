// Regions and their common areas. Coordinates are approximate and only centre the map pin picker.
export interface Area { name: string; lat: number; lng: number }
export interface Region { name: string; lat: number; lng: number; areas: Area[] }

export const REGIONS: Region[] = [
  {
    name: 'Dar es Salaam', lat: -6.7924, lng: 39.2083,
    areas: [
      { name: 'Sinza', lat: -6.7783, lng: 39.2339 },
      { name: 'Mikocheni', lat: -6.7637, lng: 39.2419 },
      { name: 'Mbezi Beach', lat: -6.7217, lng: 39.2161 },
      { name: 'Mwenge', lat: -6.7691, lng: 39.2441 },
      { name: 'Masaki', lat: -6.7456, lng: 39.2799 },
      { name: 'Ubungo', lat: -6.7955, lng: 39.2217 },
      { name: 'Kinondoni', lat: -6.7787, lng: 39.2635 },
      { name: 'Kariakoo', lat: -6.8203, lng: 39.2736 },
      { name: 'Kimara', lat: -6.796, lng: 39.18 },
      { name: 'Tabata', lat: -6.828, lng: 39.221 },
      { name: 'Mabibo', lat: -6.8097, lng: 39.2214 },
      { name: 'Ilala', lat: -6.832, lng: 39.248 },
      { name: 'Temeke', lat: -6.865, lng: 39.261 },
      { name: 'Mbagala', lat: -6.8946, lng: 39.2719 },
      { name: 'Kigamboni', lat: -6.824, lng: 39.31 },
      { name: 'Tegeta', lat: -6.656, lng: 39.159 },
    ],
  },
  {
    name: 'Dodoma', lat: -6.163, lng: 35.7516,
    areas: [
      { name: 'Area C', lat: -6.165, lng: 35.758 },
      { name: 'Area D', lat: -6.157, lng: 35.76 },
      { name: 'Kisasa', lat: -6.178, lng: 35.783 },
      { name: 'Makole', lat: -6.174, lng: 35.76 },
      { name: 'Ilazo', lat: -6.19, lng: 35.77 },
      { name: 'Nzuguni', lat: -6.18, lng: 35.81 },
      { name: 'Nkuhungu', lat: -6.145, lng: 35.73 },
      { name: "Chang'ombe", lat: -6.155, lng: 35.745 },
    ],
  },
  {
    name: 'Mwanza', lat: -2.5164, lng: 32.9175,
    areas: [
      { name: 'Capri Point', lat: -2.525, lng: 32.89 },
      { name: 'Isamilo', lat: -2.505, lng: 32.905 },
      { name: 'Kirumba', lat: -2.49, lng: 32.905 },
      { name: 'Nyakato', lat: -2.53, lng: 32.95 },
      { name: 'Buzuruga', lat: -2.515, lng: 32.94 },
      { name: 'Igoma', lat: -2.55, lng: 32.99 },
      { name: 'Nyegezi', lat: -2.59, lng: 32.92 },
      { name: 'Ilemela', lat: -2.46, lng: 32.91 },
    ],
  },
  {
    name: 'Arusha', lat: -3.3869, lng: 36.683,
    areas: [
      { name: 'Njiro', lat: -3.41, lng: 36.7 },
      { name: 'Sakina', lat: -3.365, lng: 36.66 },
      { name: 'Sekei', lat: -3.355, lng: 36.69 },
      { name: 'Kijenge', lat: -3.38, lng: 36.7 },
      { name: 'Moshono', lat: -3.385, lng: 36.735 },
      { name: 'Themi', lat: -3.385, lng: 36.695 },
      { name: 'Sombetini', lat: -3.39, lng: 36.66 },
      { name: 'Ngaramtoni', lat: -3.33, lng: 36.63 },
    ],
  },
  {
    name: 'Zanzibar', lat: -6.1659, lng: 39.2026,
    areas: [
      { name: 'Stone Town', lat: -6.1622, lng: 39.189 },
      { name: 'Michenzani', lat: -6.165, lng: 39.2 },
      { name: 'Mbweni', lat: -6.215, lng: 39.215 },
      { name: 'Bububu', lat: -6.095, lng: 39.215 },
      { name: 'Fumba', lat: -6.32, lng: 39.28 },
      { name: 'Nungwi', lat: -5.726, lng: 39.299 },
      { name: 'Paje', lat: -6.266, lng: 39.535 },
    ],
  },
  {
    name: 'Morogoro', lat: -6.8235, lng: 37.6611,
    areas: [
      { name: 'Kihonda', lat: -6.773, lng: 37.66 },
      { name: 'Mazimbu', lat: -6.8, lng: 37.65 },
      { name: 'Forest', lat: -6.832, lng: 37.675 },
      { name: 'Kilakala', lat: -6.84, lng: 37.65 },
      { name: 'Mafiga', lat: -6.82, lng: 37.645 },
      { name: 'Bigwa', lat: -6.84, lng: 37.72 },
      { name: 'Mzumbe', lat: -6.92, lng: 37.57 },
    ],
  },
  {
    name: 'Kilimanjaro', lat: -3.349, lng: 37.34,
    areas: [
      { name: 'Moshi', lat: -3.349, lng: 37.34 },
      { name: 'Shanty Town', lat: -3.325, lng: 37.335 },
      { name: 'Majengo', lat: -3.355, lng: 37.33 },
      { name: 'Rau', lat: -3.31, lng: 37.36 },
      { name: 'Pasua', lat: -3.365, lng: 37.355 },
      { name: 'Himo', lat: -3.385, lng: 37.55 },
      { name: "Bomang'ombe", lat: -3.33, lng: 37.15 },
      { name: 'Marangu', lat: -3.28, lng: 37.52 },
      { name: 'Same', lat: -4.07, lng: 37.73 },
    ],
  },
];

export const DAR_CENTER = { lat: -6.7924, lng: 39.2083 };
