export type ArtworkTier = "daily" | "archive";
export type ArtworkDifficulty = "Easy" | "Medium" | "Boss";

export interface CutoutMask {
  /** Left offset in percentage (0–100) */
  x: number;
  /** Top offset in percentage (0–100) */
  y: number;
  /** Width in percentage (0–100) */
  width: number;
  /** Height in percentage (0–100) */
  height: number;
}

export interface Artwork {
  id: string;
  title: string;
  /** Concise title for mobile top bar so it never truncates */
  shortTitle: string;
  artist: string;
  year: string;
  tier: ArtworkTier;
  difficulty: ArtworkDifficulty;
  /** Display badge for archive gallery ("EXPERT" | "BOSS") */
  wingTag?: "EXPERT" | "BOSS";
  imagePath: string;
  mask: CutoutMask;
  /** 6 punchy free pigments: dark outline ink, bright highlight, + 4 vibrant painting colors */
  palette: [string, string, string, string, string, string];
  /** 2 padlocked Pro Studio bonus pigments */
  proPalette: [string, string];
}

export const ARTWORKS: Artwork[] = [
  // ==========================================
  // DAILY HEIST (3 ROUNDS)
  // ==========================================
  {
    id: "girl-with-pearl-earring",
    title: "Girl with a Pearl Earring",
    shortTitle: "Pearl Earring",
    artist: "Johannes Vermeer",
    year: "1665",
    tier: "daily",
    difficulty: "Easy",
    imagePath: "/art/girl-with-pearl-earring.png",
    mask: { x: 30, y: 31, width: 32, height: 27 },
    palette: ["#16110e", "#fbf6ea", "#f0cca0", "#2266a8", "#e8b931", "#c95b48"],
    proPalette: ["#ffd966", "#74c7e8"],
  },
  {
    id: "the-scream",
    title: "The Scream",
    shortTitle: "The Scream",
    artist: "Edvard Munch",
    year: "1893",
    tier: "daily",
    difficulty: "Medium",
    imagePath: "/art/the-scream.png",
    mask: { x: 39, y: 48, width: 22, height: 22 },
    palette: ["#141118", "#f7edd6", "#e8d199", "#eb5e28", "#2d5a8c", "#9e3c24"],
    proPalette: ["#ff9f1c", "#52b2cf"],
  },
  {
    id: "mona-lisa",
    title: "Mona Lisa",
    shortTitle: "Mona Lisa",
    artist: "Leonardo da Vinci",
    year: "1503",
    tier: "daily",
    difficulty: "Boss",
    imagePath: "/art/mona-lisa.png",
    mask: { x: 36, y: 20, width: 26, height: 21 },
    palette: ["#1a1410", "#f6ebd4", "#e3ba86", "#9e6340", "#496152", "#c48c5a"],
    proPalette: ["#d4af37", "#7d2930"],
  },

  // ==========================================
  // ARCHIVE COLLECTION (6 MASTERPIECES)
  // ==========================================
  {
    id: "starry-night",
    title: "The Starry Night",
    shortTitle: "Starry Night",
    artist: "Vincent van Gogh",
    year: "1889",
    tier: "archive",
    difficulty: "Medium",
    wingTag: "EXPERT",
    imagePath: "/art/starry-night.png",
    mask: { x: 32, y: 15, width: 34, height: 30 },
    palette: ["#11192b", "#fff9e2", "#f5ce42", "#4c8ee0", "#1e3d78", "#76b9f0"],
    proPalette: ["#ff9f43", "#2ec4b6"],
  },
  {
    id: "american-gothic",
    title: "American Gothic",
    shortTitle: "American Gothic",
    artist: "Grant Wood",
    year: "1930",
    tier: "archive",
    difficulty: "Medium",
    wingTag: "EXPERT",
    imagePath: "/art/american-gothic.png",
    mask: { x: 61, y: 17, width: 23, height: 24 },
    palette: ["#191614", "#f5efe2", "#e3b88c", "#8c5c3e", "#6d98b5", "#c48f68"],
    proPalette: ["#d9a441", "#b5423a"],
  },
  {
    id: "great-wave",
    title: "The Great Wave off Kanagawa",
    shortTitle: "The Great Wave",
    artist: "Katsushika Hokusai",
    year: "1831",
    tier: "archive",
    difficulty: "Boss",
    wingTag: "BOSS",
    imagePath: "/art/great-wave.png",
    mask: { x: 16, y: 15, width: 36, height: 34 },
    palette: ["#102544", "#faf5e6", "#235ea8", "#4888cc", "#d9c29c", "#8ab4d9"],
    proPalette: ["#f0b443", "#e05a47"],
  },
  {
    id: "son-of-man",
    title: "The Son of Man",
    shortTitle: "Son of Man",
    artist: "René Magritte",
    year: "1964",
    tier: "archive",
    difficulty: "Easy",
    wingTag: "EXPERT",
    imagePath: "/art/son-of-man.png",
    mask: { x: 38, y: 13, width: 24, height: 17 },
    palette: ["#141418", "#f7f4ec", "#69c437", "#a6e665", "#e6c199", "#c9302c"],
    proPalette: ["#8cb4cc", "#f5c542"],
  },
  {
    id: "birth-of-venus",
    title: "The Birth of Venus",
    shortTitle: "Birth of Venus",
    artist: "Sandro Botticelli",
    year: "1485",
    tier: "archive",
    difficulty: "Boss",
    wingTag: "BOSS",
    imagePath: "/art/birth-of-venus.png",
    mask: { x: 44, y: 14, width: 18, height: 28 },
    palette: ["#261c16", "#fbf3e4", "#f2cfa8", "#d68236", "#6aa8a0", "#e69c8a"],
    proPalette: ["#f5c542", "#9ec9d9"],
  },
  {
    id: "self-portrait-van-gogh",
    title: "Self-Portrait (1889)",
    shortTitle: "Van Gogh 1889",
    artist: "Vincent van Gogh",
    year: "1889",
    tier: "archive",
    difficulty: "Medium",
    wingTag: "EXPERT",
    imagePath: "/art/self-portrait-van-gogh.png",
    mask: { x: 32, y: 25, width: 32, height: 32 },
    palette: ["#1b2936", "#f7efe0", "#e06d2b", "#ebbf88", "#4ea3ad", "#2d5575"],
    proPalette: ["#f5c542", "#96d1d4"],
  },
];

export const DAILY_ARTWORKS = ARTWORKS.filter((a) => a.tier === "daily");
export const ARCHIVE_ARTWORKS = ARTWORKS.filter((a) => a.tier === "archive");

export function getArtworkById(id: string | null | undefined): Artwork | undefined {
  if (!id) return undefined;
  return ARTWORKS.find((a) => a.id === id);
}
