// Client-side profanity filter for chat messages.
// Covers English + Roman Urdu/Hindi slurs including mixed-language combinations.
// Case, leetspeak, spacing, repeat-char, and substring tolerant.

// "Roots" — matched as substrings inside the compacted (spaces-removed) normalized text.
// Keep these to unambiguous slur stems so false positives stay low.
const ROOTS = [
  // English
  "fuck","fuk","fuq","phuck","fck","shit","shyt","biatch","bitch","bastard",
  "asshole","arsehole","dickhead","cunt","kunt","slut","whore",
  "motherfuck","mofo","retard","faggot","nigger","nigga",
  "jackass","prick","twat","wanker","bollock","douche",
  // Roman Urdu / Hindi core stems
  "chutiy","chutya","chuthiy","chutiyap","choot","chodu","chodoo","chood",
  "gandu","gaandu","gaand","gandmasti",
  "madarchod","maderchod","maadarchod","madrchod",
  "behenchod","bhenchod","bhainchod","behanchod","bhencho","bahenchod",
  "haramzad","harampi","haramkhor",
  "kutta","kutti","kamina","kaminey","kamini",
  "randi","randibaz","raand",
  "lauda","launda","laundiya","lundoora","lundfakir","lundpakora",
  "bhosdi","bhosdik","bhosda","bhosad","bhosadi","bhosadik","bhosdike",
  "tatti","tatty","chinal","chhinal","gashti","kanjar","kanjri","kanjari",
  "phudi","phuddi","fuddi","fudi",
  "jhaant","jhant","jhaat",
  "suarki","suwarki","suarka","suwarka",
  "teriman","teriama","terimaa","teribehen","teribhen","teribehn","terimakichut",
  "makichut","makilaudi","makilodi","behenkilodi","bhenkilodi","behenkilaud",
  "harami","harampna",
];

// Short/ambiguous tokens — only match as standalone whole words (not substrings).
// Prevents "class" -> "ass", "assessment" -> "ass", "scunthorpe" issues, etc.
const WHOLE_WORDS = [
  "fk","fuk","wtf","stfu","mf","bc","mc","bkl","mkc","mkb","tmkc","tbc","tmc",
  "ass","asses","dick","dik","cock","kock","pussy","pusy","hoe","fag",
  "chut","chood","chod","gand","lund","lodu","loda","lodi",
  "randi","harami","kutta","kutti","saala","saale","sala","sali","saali",
  "bhen","behen","behn","paki","pakii","suar","suwar","najayaz",
  "ma","maa","teri","meri","terima","terimaa","meriman","merimaa",
];

// Multi-word phrases (matched against normalized text with single spaces).
const PHRASES = [
  "teri maa","teri ma","teri behen","teri bhen","teri behn",
  "meri maa","meri ma",
  "maa ki","ma ki","behen ki","bhen ki","behn ki",
  "maa ka","ma ka","behen ka","bhen ka",
  "teri maa ki","teri ma ki","teri behen ki","teri bhen ki",
  "maa ki chut","ma ki chut","behen ki chut","bhen ki chut",
  "maa ka lauda","ma ka lauda","behen ka lauda","bhen ka lauda",
  "suar ki","suwar ki","suar ka","suwar ka",
  "kutte ki","kutte ka","kutti ki","kutta sala",
  "bhosdi ke","bhosdi ki","bhosdi ka","bhosdi wale",
  "your mom","your mother","ur mom","ur mother","fuck you","fuck u","f u",
  "go die","kill yourself","kys",
];

function normalize(input: string): string {
  let s = input.toLowerCase();
  // strip diacritics
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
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
    .replace(/[9]/g, "g")
    .replace(/[6]/g, "g")
    .replace(/[2]/g, "z");
  // common obfuscations
  s = s
    .replace(/ph/g, "f")   // phuck -> fuck
    .replace(/ck/g, "k")   // fuck -> fuk (canonicalise)
    .replace(/qu/g, "kw"); // 
  // remove any non-letter/space (punctuation, symbols, zero-width, etc.)
  s = s.replace(/[^a-z\s]/g, " ");
  // collapse 2+ repeated chars to 1 (fuuck -> fuk, chutiyaa -> chutiya)
  s = s.replace(/([a-z])\1+/g, "$1");
  // collapse whitespace
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

// Canonicalise a bad-word entry the same way, so lookups match normalized text.
function canon(word: string): string {
  return normalize(word);
}

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  const n = normalize(text);
  if (!n) return false;
  const compact = n.replace(/\s+/g, "");
  const tokens = n.split(" ").filter(Boolean);
  const tokenSet = new Set(tokens);

  // 1) Phrase match (mixed-language combinations like "your mom ki chut")
  for (const p of PHRASES) {
    const cp = canon(p);
    if (!cp) continue;
    if (n.includes(cp)) return true;
    // also allow phrase words to appear compacted together
    const compactP = cp.replace(/\s+/g, "");
    if (compactP.length >= 4 && compact.includes(compactP)) return true;
  }

  // 2) Whole-word match (short/ambiguous tokens)
  for (const w of WHOLE_WORDS) {
    const cw = canon(w);
    if (cw && tokenSet.has(cw)) return true;
  }

  // 3) Root substring match on compacted text (catches spacing, mixed langs, joined words)
  for (const r of ROOTS) {
    const cr = canon(r);
    if (cr.length < 4) continue;
    if (compact.includes(cr)) return true;
  }

  // 4) Spaced-out single-word obfuscation: c h u t i y a
  //    Rebuild tokens; if 3+ single-letter tokens appear consecutively, glue them.
  const glued: string[] = [];
  let buf = "";
  for (const t of tokens) {
    if (t.length === 1) {
      buf += t;
    } else {
      if (buf.length >= 3) glued.push(buf);
      buf = "";
      glued.push(t);
    }
  }
  if (buf.length >= 3) glued.push(buf);
  const gluedText = glued.join("");
  for (const r of ROOTS) {
    const cr = canon(r);
    if (cr.length >= 4 && gluedText.includes(cr)) return true;
  }

  return false;
}
