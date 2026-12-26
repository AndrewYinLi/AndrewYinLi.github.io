const greeting = /\b(?:andrew|hi+|he+y+|hell+o+|hiya|howdy|aloha|hola|greetings|yo+|sup|yerr+|wass?up|what(?:['’]?s| is) up|good (?:morning|afternoon|evening))\b/i;
const replies = ['yo', 'sup', 'yerrrr'];
const reminders = ['keep it pg bro', 'not in front of the children', "chill it's not that deep"];

// Match complete words so ordinary phrases like "this class" pass through.
const profanity = [
  /\b(?:(?:mother|dumb|what the )?f+u+c+k+|fck|wtf|stfu)(?:s|ed|ing|in|ers?|heads?|ups?|off|you)?\b/,
  /\b(?:bull|horse|dog|dip|holy|pieceof)?s+h+i+t+(?:s|ty|tier|tiest|ting|ted|heads?|show)?\b/,
  /\b(?:bad|dumb|jack|smart|fat|kick)?ass(?:es|holes?|hats?|wipe[rs]?)?\b/,
  /\b(?:b+i+t+c+h+(?:es|ing|y)?|bastards?|cunts?|piss(?:ed|ing|off)?|pricks?|dicks?(?:heads?)?|cocks?(?:suckers?)?)\b/,
  /\b(?:crap(?:py)?|(?:god)?damn(?:ed|it)?|hell|whore[s]?|sluts?|twats?|puss(?:y|ies)|wankers?|douche(?:bags?)?|bollocks|nigg(?:er|a)s?|faggots?)\b/
];
const substitutes = { '@': 'a', '4': 'a', '3': 'e', '1': 'i', '0': 'o', '$': 's', '5': 's', '7': 't' };

export function isProfane(message) {
  const normalized = message.normalize('NFKC').toLowerCase().replace(/[@4310$57]/g, c => substitutes[c]);
  const joined = normalized.replace(/[._*\-\u200b]+/g, '');
  return profanity.some(pattern => pattern.test(normalized) || pattern.test(joined));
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
