// Basic client-side profanity filter for chat messages.
// Covers common English + Urdu/Hindi (Roman script) slurs. Case & leetspeak tolerant.
const WORDS = [
  "fuck","fucker","fucking","fck","f*ck","shit","sh1t","bitch","b1tch","bastard",
  "asshole","a**hole","dick","cock","pussy","cunt","slut","whore","motherfucker",
  "mf","wtf","stfu","retard","faggot","nigger","nigga","dumbass",
  // Roman Urdu / Hindi
  "chutiya","chutya","chuthiya","gandu","gaandu","madarchod","madarchood","mc",
  "behenchod","bhenchod","bhen chod","bc","harami","kutta","kutti","kamina",
  "kaminey","randi","lund","loda","lauda","chodu","bhosdi","bhosdike","bhosdika",
  "saala","sala","sali","tatti","chinal",
];

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[@]/g, "a")
    .replace(/[0]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[$]/g, "s")
    .replace(/[5]/g, "s")
    .replace(/[7]/g, "t")
    .replace(/\*/g, "")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ");
}

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  const n = normalize(text);
  return WORDS.some((w) => {
    const nw = normalize(w);
    const re = new RegExp(`(^|\\W)${nw.replace(/\s+/g, "\\s*")}(\\W|$)`, "i");
    return re.test(n);
  });
}
