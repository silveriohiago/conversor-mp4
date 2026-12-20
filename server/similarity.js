
const STOP = new Set('de da do das dos e a o as os um uma para com em no na nos nas por pelo pela que se ao aos'.split(' '));
export function words(text='') {
  return [...new Set(text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/#\w+/g,' ').match(/[a-z0-9]{3,}/g) || [])].filter(w=>!STOP.has(w));
}
export function scoreSimilarity(source, candidate) {
  const reasons = [];
  let score = 0;
  const sameCreator = source.uploader && candidate.uploader && source.uploader.toLowerCase() === candidate.uploader.toLowerCase();
  const collab = !sameCreator && source.uploader && source.uploader.length > 2 && candidate.title && words(candidate.title).includes(source.uploader.toLowerCase());
  if (sameCreator) { score += 45; reasons.push('Mesmo criador'); }
  else if (collab) { score += 30; reasons.push('Colaboração com o criador'); }
  else { score += 10; reasons.push('Conta do mesmo tema'); }
  const titleWords = words(source.title);
  const captionWords = new Set(words(candidate.title));
  const hits = titleWords.filter(w=>captionWords.has(w));
  const wordScore = titleWords.length ? Math.round((hits.length / titleWords.length) * 55) : 0;
  score += wordScore;
  reasons.push(`${hits.length} de ${titleWords.length} palavras do título na legenda`);
  return { similarity: Math.min(100, score), reasons };
}
