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
  artist: string;
  year: string;
  tier: ArtworkTier;
  difficulty: ArtworkDifficulty;
  imagePath: string;
  mask: CutoutMask;
  /** 4 curated hex colors matching the painting's focal palette */
  palette: [string, string, string, string];
}

export const ARTWORKS: Artwork[] = [
  // ==========================================
  // DAILY HEIST (3 ROUNDS)
  // ==========================================
  {
    id: "girl-with-pearl-earring",
    title: "Girl with a Pearl Earring",
    artist: "Johannes Vermeer",
    year: "1665",
    tier: "daily",
    difficulty: "Easy",
    imagePath: "/art/girl-with-pearl-earring.png",
    mask: { x: 25, y: 28, width: 44, height: 36 },
    palette: ["#f0d2b0", "#225588", "#d4a72c", "#1b1411"],
  },
  {
    id: "the-scream",
    title: "The Scream",
    artist: "Edvard Munch",
    year: "1893",
    tier: "daily",
    difficulty: "Medium",
    imagePath: "/art/the-scream.png",
    mask: { x: 36, y: 46, width: 30, height: 28 },
    palette: ["#e5d3a1", "#d95b26", "#27446b", "#18151c"],
  },
  {
    id: "mona-lisa",
    title: "Mona Lisa",
    artist: "Leonardo da Vinci",
    year: "1503",
    tier: "daily",
    difficulty: "Boss",
    imagePath: "/art/mona-lisa.png",
    mask: { x: 33, y: 18, width: 32, height: 26 },
    palette: ["#dfb989", "#8c5c3e", "#3d4f43", "#1d1612"],
  },

  // ==========================================
  // ARCHIVE COLLECTION (6 MASTERPIECES)
  // ==========================================
  {
    id: "starry-night",
    title: "The Starry Night",
    artist: "Vincent van Gogh",
    year: "1889",
    tier: "archive",
    difficulty: "Medium",
    imagePath: "/art/starry-night.png",
    mask: { x: 28, y: 12, width: 44, height: 38 },
    palette: ["#f2c94c", "#4b83c9", "#182d57", "#111b24"],
  },
  {
    id: "american-gothic",
    title: "American Gothic",
    artist: "Grant Wood",
    year: "1930",
    tier: "archive",
    difficulty: "Medium",
    imagePath: "/art/american-gothic.png",
    mask: { x: 58, y: 15, width: 28, height: 30 },
    palette: ["#dfb68c", "#ebe3d0", "#6e4e35", "#1c1917"],
  },
  {
    id: "great-wave",
    title: "The Great Wave off Kanagawa",
    artist: "Katsushika Hokusai",
    year: "1831",
    tier: "archive",
    difficulty: "Boss",
    imagePath: "/art/great-wave.png",
    mask: { x: 12, y: 12, width: 46, height: 42 },
    palette: ["#f2ead7", "#23538a", "#132e54", "#c9b38c"],
  },
  {
    id: "son-of-man",
    title: "The Son of Man",
    artist: "René Magritte",
    year: "1964",
    tier: "archive",
    difficulty: "Easy",
    imagePath: "/art/son-of-man.png",
    mask: { x: 35, y: 12, width: 30, height: 20 },
    palette: ["#6cb83b", "#e6c39c", "#18181b", "#8ca6ba"],
  },
  {
    id: "birth-of-venus",
    title: "The Birth of Venus",
    artist: "Sandro Botticelli",
    year: "1485",
    tier: "archive",
    difficulty: "Boss",
    imagePath: "/art/birth-of-venus.png",
    mask: { x: 42, y: 12, width: 22, height: 36 },
    palette: ["#f0d1b0", "#c97d34", "#6e9c96", "#e8d9b5"],
  },
  {
    id: "self-portrait-van-gogh",
    title: "Self-Portrait (1889)",
    artist: "Vincent van Gogh",
    year: "1889",
    tier: "archive",
    difficulty: "Medium",
    imagePath: "/art/self-portrait-van-gogh.png",
    mask: { x: 28, y: 22, width: 42, height: 42 },
    palette: ["#d46a2c", "#e6be8a", "#529299", "#2a4966"],
  },
];

export const DAILY_ARTWORKS = ARTWORKS.filter((a) => a.tier === "daily");
export const ARCHIVE_ARTWORKS = ARTWORKS.filter((a) => a.tier === "archive");

export function getArtworkById(id: string | null | undefined): Artwork | undefined {
  if (!id) return undefined;
  return ARTWORKS.find((a) => a.id === id);
}
