import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from './vendor/obscenity.min.js';

const greeting = /\b(?:andrew|hi+|he+y+|hell+o+|hiya|howdy|aloha|hola|greetings|yo+|sup|yerr+|wass?up|what(?:['’]?s| is) up|good (?:morning|afternoon|evening))\b/i;
const replies = ['yo', 'sup', 'yerrrr'];
const reminders = ['keep it pg bro', 'not in front of the children', "chill it's not that deep"];

const dictionary = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers
});

// Extra PG terms and compounds the English dictionary leaves alone.
const pg = /\b(?:wtf|stfu|hell|pussies|crap(?:py)?|(?:god)?damn(?:ed|it)?|douche(?:bags?)?|(?:bad|dumb|jack|smart|fat|kick)?ass(?:es|holes?|hats?|wipe[rs]?)?|spics?)\b/;

// Only join across word boundaries for distinctive terms. Joining the entire
// dictionary would censor phrases like "this hits" and "a bit chilly".
const disguised = /n+[il]+[gq]{2,}(?:e+r+|a+)|n+i+g+e+r+i+a{2,}|f+a+g+o+t+|f+u+c+k+/;
const ordinaryWords = /\b(?:niger(?:ia(?:ns?)?|iens?)?|snigger(?:s|ed|ing)?)\b/g;
// A single inserted word, or the same padding repeated between letters.
const gap = String.raw`\s*[a-z]{1,16}\s*`;
const filler = new RegExp(`ni${gap}gg(er|a)|nig(?!ht)${gap}g(er|a)|nigg${gap}er|fag${gap}got`);
const repeated = /n([a-z]{1,8})i\1g\1g\1(?:e\1r|a)|f([a-z]{1,8})a\2g\2g\2o\2t/;

export function isProfane(message) {
  const text = message.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu, '');
  if (dictionary.hasMatch(text) || pg.test(text)) return true;
  const letters = text.replace(/[1!]/g, 'i').replace(/[69]/g, 'g').replace(/3/g, 'e')
    .replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/0/g, 'o').replace(/7/g, 't');
  const joined = letters.replace(/[^a-z\s]/g, '');
  if (pg.test(letters) || pg.test(joined)) return true;
  if (joined !== text && dictionary.hasMatch(joined)) return true;
  const filtered = joined.replace(ordinaryWords, ' ');
  const compact = filtered.replace(/\s/g, '');
  return filler.test(filtered) || disguised.test(compact) || repeated.test(compact);
}

// Use the same variation on every screen, including when history is reloaded.
export function chatResponse(message, id) {
  const choose = lines => lines[id ? id.charCodeAt(id.length - 1) % lines.length : Math.floor(Math.random() * lines.length)];
  if (message === '****' || isProfane(message)) {
    return { text: '****', reply: choose(reminders) };
  }
  const reply = greeting.test(message) ? choose(replies) : '';
  return { text: message, reply };
}
