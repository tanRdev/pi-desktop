export const DEFAULT_UNTITLED_THREAD_TITLE = "New thread";

/** Untitled threads saved by earlier versions carry this title. */
const LEGACY_UNTITLED_THREAD_TITLE = "Pi";

/** Maps the old placeholder title to the current one; keeps real titles. */
export function upgradeLegacyThreadTitle(title: string): string {
  return title === LEGACY_UNTITLED_THREAD_TITLE
    ? DEFAULT_UNTITLED_THREAD_TITLE
    : title;
}

export const FALLBACK_THREAD_TITLES = [
  "Signal",
  "Axiom",
  "Beacon",
  "Brio",
  "Cinder",
  "Cipher",
  "Clove",
  "Cobalt",
  "Comet",
  "Crux",
  "Dawn",
  "Drift",
  "Echo",
  "Ember",
  "Fable",
  "Flint",
  "Flux",
  "Frost",
  "Gale",
  "Glimmer",
  "Glyph",
  "Harbor",
  "Haze",
  "Helix",
  "Indigo",
  "Iris",
  "Jasper",
  "Jolt",
  "Karma",
  "Kite",
  "Lattice",
  "Lumen",
  "Lyric",
  "Mirth",
  "Mist",
  "Muse",
  "Nimbus",
  "Nova",
  "Nyx",
  "Onyx",
  "Orbit",
  "Parallax",
  "Phoenix",
  "Pillar",
  "Pixel",
  "Prism",
  "Pulse",
  "Quasar",
  "Quest",
  "Quill",
  "Radiant",
  "Raven",
  "Ripple",
  "Rune",
  "Sable",
  "Saffron",
  "Sage",
  "Scarlet",
  "Shiver",
  "Solace",
  "Spark",
  "Static",
  "Strata",
  "Summit",
  "Sylvan",
  "Tangent",
  "Tempest",
  "Thorn",
  "Thrum",
  "Torrent",
  "Umber",
  "Vale",
  "Vector",
  "Velvet",
  "Vesper",
  "Vivid",
  "Warden",
  "Whisper",
  "Willow",
  "Zephyr",
  "Zinnia",
  "Aurora",
  "Mosaic",
  "Tundra",
  "Crescent",
  "Marble",
  "Topaz",
  "Kindle",
  "Riddle",
  "Vertex",
  "Cascade",
  "Briar",
  "Aster",
  "Lucent",
  "Kestrel",
  "Mirage",
  "Dusk",
] as const;

export function getDefaultThreadTitle(): string {
  return DEFAULT_UNTITLED_THREAD_TITLE;
}

export function createThreadTitle(
  random = Math.random,
  usedTitles: ReadonlySet<string> = new Set(),
): string {
  const availableTitles = FALLBACK_THREAD_TITLES.filter(
    (title) => !usedTitles.has(title),
  );

  if (availableTitles.length === 0) {
    return DEFAULT_UNTITLED_THREAD_TITLE;
  }

  const index = Math.floor(random() * availableTitles.length);
  return availableTitles[index] ?? DEFAULT_UNTITLED_THREAD_TITLE;
}

const MAX_TITLE_LENGTH = 48;

/**
 * Generates a thread title from the first line of the first user message.
 * Long lines are cut at a word boundary and end with an ellipsis, so a
 * shortened title never reads like a complete sentence.
 */
export function generateThreadTitleFromMessage(messageText: string): string {
  const firstLine = messageText.trim().split(/\r?\n/, 1)[0] ?? "";
  let title = firstLine.replace(/\s+/g, " ").trim();
  if (!title) {
    return DEFAULT_UNTITLED_THREAD_TITLE;
  }

  if (title.length > MAX_TITLE_LENGTH) {
    const cut = title.slice(0, MAX_TITLE_LENGTH - 1);
    const lastSpace = cut.lastIndexOf(" ");
    title = `${(lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
  }

  // Capitalize the first letter
  return title.charAt(0).toUpperCase() + title.slice(1);
}
