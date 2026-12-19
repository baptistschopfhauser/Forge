function near(word: string, token: string, limit: number) {
  if (Math.abs(word.length - token.length) > limit) return false;
  const prev = Array.from({ length: token.length + 1 }, (_, index) => index);
  for (let i = 1; i <= word.length; i += 1) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= token.length; j += 1) {
      const cost = word[i - 1] === token[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      if (row[j] < best) best = row[j];
    }
    if (best > limit) return false;
    for (let j = 0; j < row.length; j += 1) prev[j] = row[j];
  }
  return prev[token.length] <= limit;
}

function fuzzyToken(hay: string, token: string) {
  if (hay.includes(token)) return true;
  // Modellnummern verzeihen keinen Tippfehler: 5070 ist nicht 5050. "rx9070" findet trotzdem "RX 9070".
  if (/\d/.test(token)) return hay.replace(/[^a-z0-9]/g, "").includes(token.replace(/[^a-z0-9]/g, ""));
  if (token.length < 4) return false;
  const limit = token.length >= 5 ? 2 : 1;
  return hay.split(/[^a-z0-9]+/).some((word) => word.length >= 3 && near(word, token, limit));
}

/** Für Treffer der Serversuche, die auch Zahlen unscharf vergleicht. */
export function numbersMatch(hay: string, query: string) {
  return fuzzyAll(hay, query.split(/\s+/).filter((token) => /\d/.test(token)).join(" "));
}

export function fuzzyAll(hay: string, query: string) {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const text = hay.toLowerCase();
  return tokens.every((token) => fuzzyToken(text, token));
}
