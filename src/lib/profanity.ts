// Client-side profanity filter for chat messages.
// Covers English + Roman Urdu/Hindi slurs. Case, leetspeak, spacing & repeat-char tolerant.

const WORDS = [
  // English
  "fuck","fucker","fucking","fck","fuk","fuq","phuck","shit","shyt","bitch","biatch","bastard",
  "asshole","arsehole","dick","dik","cock","kock","pussy","pusy","cunt","kunt","slut","whore","hoe",
  "motherfucker","mofo","mf","wtf","stfu","retard","retarded","faggot","fag","nigger","nigga","dumbass",
  "jackass","prick","twat","wanker","bollocks","douche","douchebag",
  // Roman Urdu / Hindi
  "chutiya","chutya","chuthiya","chutiye","chutiyapa","chut","choot","chood","chodu","chodoo",
  "gandu","gaandu","gand","gaand","gandmasti",
  "madarchod","madarchood","maadarchod","maderchod","mc",
  "behenchod","bhenchod","bhainchod","behanchod","bhen","bc","bhencho",
  "harami","haramzada","haramzadi","harampi",
  "kutta","kuta","kutti","kuti","kutte","kamina","kaminey","kamini",
  "randi","raand","rand","randibaz",
  "lund","lauda","loda","launda","laundiya","lundoora",
  "bhosdi","bhosdike","bhosdika","bhosda","bhosad","bhosadi","bhosadike",
  "saala","saale","sala","sali","saali",
  "tatti","tatty","chinal","chhinal","gashti","kanjar","kanjri","kanjari",
  "phudi","phuddi","fuddi","fudi","paki","pakii",
  "teri maa","teri ma","teri behen","teri bhen","teri behn","meri maa ki",
  "maa ki","ma ki","behen ki","bhen ki","behn ki",
  "suar","suwar","suar ki","suwar ki",
  "jhaant","jhant","jhaat","jhat","najayaz",
];

function normalize(input: string): string {
  let s = input.toLowerCase();
  // leetspeak
  s = s
    .replace(/[@]/g, "a")
    .replace(/[0]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[\$5]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/[4]/g, "a")
    .replace(/[8]/g, "b")
    .replace(/[9]/g, "g");
  // strip diacritics
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  // remove any non-letter/space (punctuation, symbols, zero-width, etc.)
  s = s.replace(/[^a-z\s]/g, " ");
  // collapse 3+ repeated chars to 1 (fuuuuck -> fuck, chutiyaaaa -> chutiya)
  s = s.replace(/([a-z])\1{2,}/g, "$1");
  // collapse whitespace
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  const n = normalize(text);
  if (!n) return false;
  // also build a spaced-out variant with no spaces to catch "b c" style splits
  const compact = n.replace(/\s+/g, "");

  return WORDS.some((w) => {
    const nw = normalize(w);
    if (!nw) return false;
    // allow arbitrary spaces between characters of the bad word (catches "c h u t i y a")
    const spaced = nw.split("").map((c) => (c === " " ? "\\s*" : c)).join("\\s*");
    // word-boundary-ish match in the spaced-normal text
    const re = new RegExp(`(^|[^a-z])${spaced}([^a-z]|$)`, "i");
    if (re.test(n)) return true;
    // also match against compacted text (no spaces at all) as a substring
    const compactNw = nw.replace(/\s+/g, "");
    if (compactNw.length >= 3 && compact.includes(compactNw)) return true;
    return false;
  });
}
