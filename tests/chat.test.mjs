import test from 'node:test';
import assert from 'node:assert/strict';
import { chatResponse, isProfane } from '../assets/igloo/chat.js';

test('mask abusive messages and reject the same spellings in names', () => {
  for (const text of [
    'NIGERIAAS', 'xxN1gg3ryy', 'n i g g e r', 'N.Í.G.G.Ä', 'n_i_g_g_a', 'nig💬ger',
    'ni\u200bgg\u200der', 'ｎｉｇｇｅｒ', 'nigg filler er', 'nigabcger', 'nxixgxgxexr',
    'ni random gger', 'nigg words er', 'nabc iabc gabc gabc eabc r',
    'f.a.g.g.o.t', 'fagxxgot', 'kike', 'chink', 'f u c k', 'sh!t', 'b1tch', 'dumbass',
    'wtf', 'damn', 'crap', 'hell', 'bullshit', 'motherfucker'
  ]) {
    assert.equal(isProfane(text), true, text);
    assert.equal(chatResponse(text, 'a').text, '****', text);
  }
});

test('keep ordinary names, place names, greetings and phrases', () => {
  for (const text of [
    'Andrew2', 'Apple Chan', 'Hello Andrew!', 'I love you Andrew', 'Tell my son to be good',
    'Niger', 'Nigeria', 'Nigerian', 'Nigerians', 'Nigerien', 'Nigeria as a country', 'Nigerian game',
    'China', 'Jews', 'snigger', 'this class', 'this hits', 'a bit chilly', 'Goodnight gamers',
    'Nice bigger room', 'night game', 'nightingale', 'pass the ball', 'I love the sandcastle', 'Uranus'
  ]) {
    assert.equal(isProfane(text), false, text);
    assert.equal(chatResponse(text, 'a').text, text);
  }
  assert.ok(chatResponse('Hello Andrew!', 'a').reply);
  assert.deepEqual(chatResponse('****', 'a'), chatResponse('wtf', 'a'));
});
