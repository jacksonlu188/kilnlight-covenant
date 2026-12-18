// Kilnlight Covenant · 青花灯契 — a porcelain card duel.
// A deck-building card battler: six kiln wardens, four suits (porcelain,
// paper, bamboo, ink), a face-up enemy hand, telegraphed intents, relics,
// potions, campaign / endless / daily / quick-duel modes, achievements,
// a card gallery and a fully synthesised soundtrack. No network, no build.

import { SUITS, CARDS, CARD_BY_ID, STARTER_DECK, WARDENS, ENEMY_CARDS,
         RELICS, POTIONS, ACHIEVEMENTS, TIPS } from './data.js';
import { ensureAudio, sfx, audioState } from './audio.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- seeded RNG ----------
function hashSeed(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
let rngState = 1;
function seedRng(seed) { rngState = hashSeed(seed) || 1; }
function rnd() { rngState |= 0; rngState = rngState + 0x6D2B79F5 | 0; let t = Math.imul(rngState ^ rngState >>> 15, 1 | rngState); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

// ---------- persistent profile ----------
const SAVE_KEY = 'kilnlight-covenant-v1';
let profile = { seen: [], achievements: [], stats: { runs: 0, wins: 0, battles: 0, bestScore: 0, bestEndless: 0, cardsPlayed: 0 },
                settings: { sfx: true, music: true, particles: true, shake: true } };
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) profile = { ...profile, ...JSON.parse(raw) }; } catch (e) {}
function saveProfile() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)); } catch (e) {} }
audioState.sfx = profile.settings.sfx; audioState.music = profile.settings.music;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200);
}
function unlock(id) {
  if (profile.achievements.includes(id)) return;
  profile.achievements.push(id); saveProfile();
  const a = ACHIEVEMENTS.find(x => x.id === id);
  if (a) { toast('🏆 Achievement: ' + a.name + ' — ' + a.text); sfx.relic(); }
}
function markSeen(ids) {
  let changed = false;
  for (const id of ids) if (!profile.seen.includes(id)) { profile.seen.push(id); changed = true; }
  if (changed) { saveProfile(); if (profile.seen.length >= 25) unlock('collector'); }
}

// ---------- run & battle state ----------
let run = null;    // { mode, seed, floor, hp, maxHp, gold, deck:[{id,up}], relics:[], potions:[], score }
let B = null;      // battle state
let busy = false;  // animation lock
let uid = 1;
const mkCard = (id, up = false) => ({ uid: uid++, id, up });
const cardDef = c => CARD_BY_ID[c.id];
const cardFx = c => (c.up && cardDef(c).up) ? cardDef(c).up : cardDef(c).fx;

function newRun(mode, seed) {
  seedRng(seed);
  run = { mode, seed, floor: 0, hp: 72, maxHp: 72, gold: 40, score: 0,
          deck: STARTER_DECK.map(id => mkCard(id)), relics: [], potions: ['ember_tea', 'glaze_balm'],
          battlesWon: 0, startedAt: Date.now() };
  profile.stats.runs++; saveProfile();
  if (mode === 'daily') unlock('daily');
}
function wardenForFloor(floor) {
  if (run.mode === 'quick') return { ...WARDENS[5], hp: 130 };
  if (run.mode === 'endless') {
    const base = WARDENS[floor % WARDENS.length];
    const cycle = Math.floor(floor / WARDENS.length);
    return { ...base, hp: Math.round(base.hp * (1 + cycle * 0.45) + floor * 4),
             name: cycle ? base.name + ' · ' + ['II','III','IV','V'][Math.min(3, cycle - 1)] : base.name };
  }
  return WARDENS[Math.min(floor, WARDENS.length - 1)];
}
function buildEnemyDeck(warden) {
  const deck = [];
  for (const [id, n] of warden.deck) for (let i = 0; i < n; i++) deck.push(id);
  return shuffle(deck);
}

function startBattle() {
  const warden = wardenForFloor(run.floor);
  B = {
    warden, turn: 1, over: false, log: [], ticker: [],
    player: { hp: run.hp, maxHp: run.maxHp, block: 0, status: {} },
    enemy: { hp: warden.hp, maxHp: warden.hp, block: 0, status: {}, hand: [], draw: buildEnemyDeck(warden), discard: [], energy: 3 },
    draw: shuffle(run.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, playedThisTurn: [], suitsThisTurn: new Set(),
    firstAttackUsed: false, damageDealt: 0, cardsPlayed: 0,
  };
  if (run.relics.includes('paper_umbrella')) B.player.block += 8;
  if (run.relics.includes('ink_stone')) B.enemy.status.mark = 3;
  if (run.relics.includes('brass_lantern')) B.energy += 1;
  drawCards(run.relics.includes('bamboo_flute') ? 6 : 5);
  enemyDraw(4); planIntent();
  log(`<b>${warden.name}</b> bars the way through ${warden.district}. Their hand is face-up — read it.`);
  log(pick(TIPS));
  showScreen('battle'); renderBattle();
  banner(run.mode === 'endless' ? 'Floor ' + (run.floor + 1) : warden.district);
}

function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!B.draw.length) { if (!B.discard.length) break; B.draw = shuffle(B.discard); B.discard = []; }
    if (B.hand.length >= 9) break;
    B.hand.push(B.draw.pop());
  }
}
function enemyDraw(n) {
  for (let i = 0; i < n; i++) {
    if (!B.enemy.draw.length) { B.enemy.draw = shuffle(B.enemy.discard); B.enemy.discard = []; }
    if (B.enemy.hand.length >= 5 || !B.enemy.draw.length) break;
    B.enemy.hand.push(B.enemy.draw.pop());
  }
}
// The warden's plan: greedy by value within 3 energy. Shown to the player.
function planIntent() {
  const e = B.enemy; let energy = run.floor < 2 && run.mode === 'campaign' ? 2 : 3; const plan = [];
  const scored = e.hand.map((id, i) => ({ id, i, v: enemyCardValue(id) })).sort((a, b) => b.v - a.v);
  for (const s of scored) {
    const c = ENEMY_CARDS[s.id];
    if (c.cost <= energy) { plan.push(s.i); energy -= c.cost; }
  }
  B.intent = plan;
}
function enemyCardValue(id) {
  const c = ENEMY_CARDS[id];
  if (c.kind === 'attack') return c.value * (c.hits || 1) + (c.mark || 0) * 2;
  if (c.kind === 'block') return B.enemy.hp < B.enemy.maxHp * 0.6 ? c.value : c.value * 0.4;
  if (c.kind === 'heal') return B.enemy.hp < B.enemy.maxHp - 10 ? c.value : 1;
  return 7;
}
function intentSummary() {
  if (!B.intent.length) return 'The warden hesitates…';
  let dmg = 0, block = 0, heal = 0, debuff = false;
  for (const i of B.intent) {
    const c = ENEMY_CARDS[B.enemy.hand[i]];
    if (c.kind === 'attack') dmg += Math.max(0, (c.value + (B.enemy.status.str || 0) - (B.enemy.status.chill || 0) - (B.enemy.status.weak ? 2 : 0))) * (c.hits || 1);
    if (c.kind === 'block') block += c.value;
    if (c.kind === 'heal') heal += c.value;
    if (c.kind === 'debuff') debuff = true;
  }
  const parts = [];
  if (dmg) parts.push(`attack for <b>${dmg}</b>`);
  if (block) parts.push(`gain <b>${block} Block</b>`);
  if (heal) parts.push(`heal <b>${heal}</b>`);
  if (debuff) parts.push('curse you');
  return 'Intent 意图: ' + parts.join(' · ');
}

function log(html) { B.log.push(html); B.ticker = B.log.slice(-2); }
function addStatus(who, key, n) {
  who.status[key] = (who.status[key] || 0) + n;
  if (who === B.enemy && key === 'burn' && who.status.burn >= 10) unlock('burn');
}
function dealDamage(target, raw, opts = {}) {
  let dmg = Math.max(0, Math.round(raw));
  if (target === B.enemy && !opts.noMark) dmg += (B.enemy.status.mark || 0);
  if (target === B.player) dmg += (B.player.status.mark || 0);
  let blocked = 0;
  if (!opts.pierce && target.block > 0) { blocked = Math.min(target.block, dmg); target.block -= blocked; dmg -= blocked; }
  target.hp = Math.max(0, target.hp - dmg);
  if (target === B.enemy) { B.damageDealt += dmg; run.score += dmg * 2; }
  return { dmg, blocked };
}

// ---------- playing cards ----------
async function playCard(index, el) {
  if (busy || !B || B.over) return;
  const card = B.hand[index]; if (!card) return;
  const def = cardDef(card), fx = cardFx(card);
  if (def.cost > B.energy) { sfx.error(); toast('Not enough lantern oil — that card costs ' + def.cost + '.'); shakeEl(el); return; }
  busy = true; ensureAudio();
  B.energy -= def.cost;
  B.hand.splice(index, 1);
  const suitsBefore = new Set(B.suitsThisTurn);
  B.playedThisTurn.push(card); B.suitsThisTurn.add(def.suit); B.cardsPlayed++;
  profile.stats.cardsPlayed++;
  if (B.playedThisTurn.length >= 6) unlock('combo');
  markSeen([card.id]);
  sfx.play();
  if (el) await flyToCenter(el);
  const notes = [];
  const str = B.player.status.str || 0;
  let totalDmg = 0;
  const hit = (base, hits = 1) => {
    for (let h = 0; h < hits; h++) {
      let d = base + str;
      if (!B.firstAttackUsed && run.relics.includes('cracked_cup')) { d += 6; B.firstAttackUsed = true; notes.push('Cracked Cup +6'); }
      const r = dealDamage(B.enemy, d);
      totalDmg += r.dmg;
      floatNum('#enemy-portrait', '-' + r.dmg, r.dmg >= 18 ? '#ffd24a' : '#ffb199', r.dmg >= 18 ? 40 : 28);
      if (r.blocked) floatNum('#enemy-portrait', '🛡' + r.blocked, '#9fd0ff', 19);
    }
    sfx.hit(totalDmg >= 18);
    burst('#enemy-portrait', SUITS[def.suit].color, totalDmg >= 18 ? 42 : 22);
    const p = $('#enemy-portrait'); p.classList.remove('hit'); void p.offsetWidth;
    if (profile.settings.shake) p.classList.add('hit');
  };
  if (fx.dmg) hit(fx.dmg, fx.hits || 1);
  if (fx.paperEcho && B.playedThisTurn.filter(c => cardDef(c).suit === 'paper').length >= 2) hit(fx.dmg);
  if (fx.dmgFromBlock) hit(Math.min(fx.dmgFromBlock, B.player.block));
  if (fx.dmgPerHand) hit(fx.dmgPerHand * (B.hand.length + 1));
  if (fx.dmgPerPlayed) hit(fx.dmgPerPlayed * (B.playedThisTurn.length - 1)); // Final Stroke bonus
  if (fx.markBurst && (B.enemy.status.mark || 0) >= 6) { hit(fx.markBurst); notes.push('The name is spoken!'); }
  if (fx.fourfold && suitsBefore.size >= 3 && B.suitsThisTurn.size === 4) {
    hit(16); healPlayer(8); unlock('fourfold'); notes.push('FOURFOLD OATH — the covenant rings!');
    banner('四象誓 FOURFOLD'); sfx.relic();
  }
  if (totalDmg >= 30) unlock('big_hit');
  if (fx.block) { B.player.block += fx.block; floatNum('#player-panel', '+' + fx.block + ' 🛡', '#9fd0ff', 22); sfx.block(); }
  if (fx.blockPerSuit) { const b = fx.blockPerSuit * B.suitsThisTurn.size; B.player.block += b; floatNum('#player-panel', '+' + b + ' 🛡', '#9fd0ff', 22); }
  if (fx.draw) { drawCards(fx.draw); sfx.draw(); }
  if (fx.energy) B.energy += fx.energy;
  if (fx.heal) healPlayer(fx.heal);
  if (fx.gold) { gainGold(fx.gold); sfx.coin(); }
  if (fx.burn) { addStatus(B.enemy, 'burn', fx.burn); floatNum('#enemy-portrait', '🔥' + fx.burn, '#ff9a5a', 21); }
  if (fx.chill) addStatus(B.enemy, 'chill', fx.chill);
  if (fx.mark) { addStatus(B.enemy, 'mark', fx.mark); floatNum('#enemy-portrait', '印+' + fx.mark, '#d9b3ff', 21); }
  if (fx.weak) addStatus(B.enemy, 'weak', fx.weak);
  if (fx.str) addStatus(B.player, 'str', fx.str);
  if (fx.regen) addStatus(B.player, 'regen', fx.regen);
  if (fx.glaze) addStatus(B.player, 'glaze', fx.glaze);
  if (fx.sprout) addStatus(B.player, 'sprout', fx.sprout);
  if (fx.selfDmg) { const r = dealDamage(B.player, fx.selfDmg, { noMark: true }); floatNum('#player-panel', '-' + r.dmg, '#ffb199', 22); }
  if (fx.doubleStatus) {
    if (B.enemy.status.burn) B.enemy.status.burn *= 2;
    if (B.enemy.status.mark) B.enemy.status.mark *= 2;
    notes.push('Ink doubles what it touches.');
  }
  log(`You play <b>${def.name}</b>${totalDmg ? ` — ${totalDmg} damage` : ''}. ${notes.join(' ')}`);
  (fx.exhaustSelf ? B.exhaust : B.discard).push(card);
  renderBattle();
  busy = false;
  if (B.enemy.hp <= 0) return winBattle();
  if (B.player.hp <= 0) return loseRun();
}
function healPlayer(n) {
  const before = B.player.hp;
  B.player.hp = Math.min(B.player.maxHp, B.player.hp + n);
  if (B.player.hp > before) { floatNum('#player-panel', '+' + (B.player.hp - before) + ' ♥', '#8fe8a8', 23); sfx.heal(); }
}
function gainGold(n) {
  const g = run.relics.includes('golden_kiln') ? Math.round(n * 1.25) : n;
  run.gold += g; run.score += g;
  if (run.gold >= 200) unlock('rich');
  return g;
}

async function endTurn() {
  if (busy || !B || B.over) return;
  busy = true; ensureAudio(); sfx.turn();
  // retained cards stay; the rest are discarded
  const kept = [];
  for (const c of B.hand) (cardFx(c).retain ? kept : B.discard).push(c);
  B.hand = kept;
  renderBattle();
  banner('守卫回合 WARDEN');
  await sleep(620);
  await enemyTurn();
  if (B.over) { busy = false; return; }
  // ---- new player turn ----
  B.turn++;
  const p = B.player;
  if (p.status.burn) { const r = dealDamage(p, p.status.burn, { noMark: true, pierce: true }); log(`Burn sears you for ${r.dmg}.`); p.status.burn = Math.max(0, p.status.burn - 1); sfx.burn(); }
  if (p.status.regen) healPlayer(p.status.regen);
  if (!p.status.glaze) p.block = 0;
  B.energy = B.maxEnergy + (p.status.sprout || 0);
  p.status.sprout = 0;
  if (p.status.weak) p.status.weak--;
  B.playedThisTurn = []; B.suitsThisTurn = new Set();
  drawCards(5);
  log(`— Turn ${B.turn}. The lanterns sway; your move.`);
  renderBattle();
  banner('你的回合 YOUR TURN');
  busy = false;
  if (p.hp <= 0) loseRun();
}

async function enemyTurn() {
  const e = B.enemy, w = B.warden;
  // start-of-turn effects
  if (e.status.burn) {
    const r = dealDamage(e, e.status.burn, { noMark: true, pierce: true });
    log(`Burn consumes ${w.name} for ${r.dmg}.`); floatNum('#enemy-portrait', '🔥-' + r.dmg, '#ff9a5a', 26); sfx.burn();
    e.status.burn = Math.max(0, e.status.burn - 1);
    renderBattle(); await sleep(480);
    if (e.hp <= 0) return winBattle();
  }
  e.block = 0;
  if (w.id === 'glazier') e.block += 4;
  if (w.id === 'grove_keeper') { e.hp = Math.min(e.maxHp, e.hp + 3); }
  if (w.id === 'ink_judge') addStatus(B.player, 'mark', 1);
  const plan = [...B.intent].sort((a, b) => a - b);
  for (const idx of plan) {
    const id = e.hand[idx]; if (!id) continue;
    const c = ENEMY_CARDS[id];
    const el = $$('#enemy-hand .ecard')[idx];
    if (el) el.classList.add('playing');
    sfx.play(); await sleep(560);
    if (c.kind === 'attack') {
      let bonus = (e.status.str || 0) - (e.status.chill || 0) - (e.status.weak ? 2 : 0);
      if (w.boss && e.hp < e.maxHp / 2) bonus += 3;
      let total = 0;
      for (let h = 0; h < (c.hits || 1); h++) {
        const r = dealDamage(B.player, Math.max(0, c.value + bonus));
        total += r.dmg;
        floatNum('#player-panel', '-' + r.dmg, '#ffb199', r.dmg >= 15 ? 34 : 25);
        if (r.blocked) floatNum('#player-panel', '🛡' + r.blocked, '#9fd0ff', 18);
        await sleep(240);
      }
      if (c.mark) addStatus(B.player, 'mark', c.mark);
      sfx.hit(total >= 15); burst('#player-panel', '#ff8a6a', 18);
      log(`${w.name} plays <b>${c.name}</b> — ${total} damage to you.`);
    } else if (c.kind === 'block') {
      e.block += c.value; floatNum('#enemy-portrait', '+' + c.value + ' 🛡', '#9fd0ff', 21); sfx.block();
      log(`${w.name} glazes over: +${c.value} Block.`);
    } else if (c.kind === 'heal') {
      e.hp = Math.min(e.maxHp, e.hp + c.value); floatNum('#enemy-portrait', '+' + c.value + ' ♥', '#8fe8a8', 22); sfx.heal();
      log(`${w.name} mends the kiln: +${c.value} HP.`);
    } else if (c.kind === 'debuff') {
      addStatus(B.player, 'burn', c.value);
      if (id === 'curse') addStatus(B.player, 'weak', 1);
      floatNum('#player-panel', '🔥+' + c.value, '#ff9a5a', 21); sfx.burn();
      log(`${w.name} curses you with ash: +${c.value} Burn.`);
    }
    if (el) { el.classList.remove('playing'); el.classList.add('spent'); }
    renderBattle(true);
    if (B.player.hp <= 0) return loseRun();
    await sleep(340);
  }
  // discard played, draw back up, telegraph next plan
  const playedIdx = new Set(plan);
  e.hand = e.hand.filter((id, i) => { if (playedIdx.has(i)) { e.discard.push(id); return false; } return true; });
  if (e.status.weak) e.status.weak--;
  if (e.status.chill) e.status.chill = Math.max(0, e.status.chill - 1);
  enemyDraw(w.id === 'paper_witch' ? 5 : 4);
  planIntent();
  renderBattle();
}

async function usePotion(i) {
  if (busy || !B || B.over) return;
  const id = run.potions[i]; if (!id) return;
  ensureAudio(); run.potions.splice(i, 1);
  if (id === 'ember_tea') B.energy += 2;
  if (id === 'glaze_balm') { B.player.block += 16; sfx.block(); }
  if (id === 'crane_wine') { drawCards(3); sfx.draw(); }
  if (id === 'spring_water') healPlayer(14);
  if (id === 'ash_bomb') {
    const r = dealDamage(B.enemy, 18);
    floatNum('#enemy-portrait', '-' + r.dmg, '#ffd24a', 36); sfx.hit(true); burst('#enemy-portrait', '#ffb199', 36);
  }
  const p = POTIONS.find(x => x.id === id);
  log(`You drink <b>${p.name}</b>.`);
  renderBattle();
  if (B.enemy.hp <= 0) winBattle();
}

function winBattle() {
  if (B.over) return;
  B.over = true; busy = false;
  run.hp = Math.min(run.maxHp, B.player.hp + 6); run.battlesWon++; // a breath between districts
  profile.stats.battles++; profile.stats.wins++;
  unlock('first_win');
  if (B.player.hp >= B.player.maxHp) unlock('untouched');
  const gold = gainGold(ri(18, 30) + run.floor * 4);
  run.score += 150 + B.turn * -2 + Math.round(B.player.hp);
  sfx.win(); burst('#enemy-portrait', '#f0c96a', 90);
  $('#enemy-portrait').classList.add('dead');
  log(`<b>${B.warden.name}</b> cracks, bows, and lets the lanterns go. +${gold} gold.`);
  renderBattle();
  saveProfile();
  setTimeout(() => showReward(gold), 1250);
}
function loseRun() {
  if (B && B.over) return;
  if (B) B.over = true;
  busy = false; sfx.lose();
  profile.stats.battles++;
  profile.stats.bestScore = Math.max(profile.stats.bestScore, run.score);
  if (run.mode === 'endless') profile.stats.bestEndless = Math.max(profile.stats.bestEndless, run.floor + 1);
  saveProfile();
  showEnd(false);
}

// ---------- reward / progression ----------
function rewardChoices() {
  const pool = CARDS.filter(c => !STARTER_DECK.includes(c.id) || rnd() < 0.3);
  const weighted = [];
  for (const c of pool) { const w = c.rarity === 'rare' ? 2 : c.rarity === 'uncommon' ? 4 : 6; for (let i = 0; i < w; i++) weighted.push(c); }
  const out = [];
  while (out.length < 3) { const c = pick(weighted); if (!out.includes(c)) out.push(c); }
  return out;
}
function showReward(gold) {
  const last = run.mode === 'campaign' && run.floor >= WARDENS.length - 1;
  if (last || run.mode === 'quick') return finishRun(true);
  const choices = rewardChoices();
  markSeen(choices.map(c => c.id));
  const relicPool = RELICS.filter(r => !run.relics.includes(r.id));
  const offerRelic = (run.floor % 2 === 1 || run.mode === 'endless') && relicPool.length && rnd() < 0.8 ? pick(relicPool) : null;
  const offerPotion = run.potions.length < 3 && rnd() < 0.7 ? pick(POTIONS) : null;
  let html = `<h2>Victory 胜利 — ${B.warden.district} relit</h2>
    <p>The warden bows out. <span class="gold">+${gold} gold</span> · HP ${run.hp}/${run.maxHp} · Score ${run.score}.
    Choose <b>one card</b> for your deck, or take a rest instead:</p>
    <div class="reward-row">${choices.map((c, i) => cardHtml(mkCard(c.id), { reward: i })).join('')}</div>
    <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:10px">
      <button class="btn ghost small" data-reward="heal">Rest 休整 · heal 14</button>
      <button class="btn ghost small" data-reward="upgrade">Fire the kiln · upgrade a random card</button>
      <button class="btn ghost small" data-reward="remove">Thin the deck · remove a random basic</button>
      <button class="btn ghost small" data-reward="skip">Take 20 gold instead</button>
    </div>`;
  if (offerRelic) html += `<h3>A relic glints in the ashes</h3>
    <p><button class="btn small" data-reward="relic:${offerRelic.id}">${offerRelic.icon} ${offerRelic.name} ${offerRelic.zh}</button>
    &nbsp;${offerRelic.text}</p>`;
  if (offerPotion) html += `<p style="margin-top:10px"><button class="btn ghost small" data-reward="potion:${offerPotion.id}">${offerPotion.icon} Take ${offerPotion.name} ${offerPotion.zh}</button>
    &nbsp;${offerPotion.text}</p>`;
  html += mapHtml();
  openSheet(html);
  $$('#sheet [data-reward-card]').forEach(el => el.onclick = () => {
    const c = choices[+el.dataset.rewardCard];
    run.deck.push(mkCard(c.id)); sfx.relic();
    toast('Added ' + c.name + ' to your deck (' + run.deck.length + ' cards).');
    nextFloor();
  });
  $$('#sheet [data-reward]').forEach(el => el.onclick = () => {
    const a = el.dataset.reward;
    if (a === 'heal') { run.hp = Math.min(run.maxHp, run.hp + 14); sfx.heal(); toast('You rest by the kiln. HP ' + run.hp + '/' + run.maxHp + '.'); }
    if (a === 'skip') { gainGold(20); sfx.coin(); toast('+20 gold. Total ' + run.gold + '.'); }
    if (a === 'upgrade') {
      const cand = run.deck.filter(c => !c.up);
      if (cand.length) { const c = pick(cand); c.up = true; toast('Upgraded: ' + cardDef(c).name + '+'); sfx.relic(); }
    }
    if (a === 'remove') {
      const idx = run.deck.findIndex(c => STARTER_DECK.includes(c.id));
      if (idx >= 0 && run.deck.length > 6) { const [gone] = run.deck.splice(idx, 1); toast('Removed ' + cardDef(gone).name + ' from your deck.'); }
      else toast('Nothing to thin.');
    }
    if (a.startsWith('relic:')) {
      const r = RELICS.find(x => x.id === a.slice(6));
      run.relics.push(r.id);
      if (r.id === 'moon_gate_key') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
      if (run.relics.length >= 4) unlock('relics');
      sfx.relic(); toast('Relic claimed: ' + r.name);
      el.disabled = true; return; // relic/potion are bonuses, still pick a card/rest
    }
    if (a.startsWith('potion:')) {
      const p = POTIONS.find(x => x.id === a.slice(7));
      run.potions.push(p.id); sfx.coin(); toast('Potion: ' + p.name);
      el.disabled = true; return;
    }
    nextFloor();
  });
}
function nextFloor() {
  closeSheet();
  if (run.relics.includes('jade_seal')) run.hp = Math.min(run.maxHp, run.hp + 4);
  run.floor++;
  if (run.mode === 'endless' && run.floor + 1 >= 5) unlock('endless5');
  startBattle();
}
function finishRun(won) {
  profile.stats.bestScore = Math.max(profile.stats.bestScore, run.score);
  if (run.mode === 'endless') profile.stats.bestEndless = Math.max(profile.stats.bestEndless, run.floor + 1);
  if (won && run.mode === 'campaign') unlock('campaign');
  saveProfile();
  showEnd(won);
}
function mapHtml() {
  if (run.mode === 'endless' || run.mode === 'quick') return '';
  const nodes = WARDENS.map((w, i) => {
    const cls = i < run.floor + (B && B.over ? 1 : 0) ? 'done' : (i === run.floor + (B && B.over ? 1 : 0) ? 'now' : '');
    return `${i ? '<div class="map-link"></div>' : ''}<div class="map-node ${cls}"><div class="dot">${cls === 'done' ? '✓' : w.zh[0]}</div>
      <div class="t">${w.district}<br>${w.name}</div></div>`;
  }).join('');
  return `<div class="map-row">${nodes}</div>`;
}

// ---------- rendering ----------
function showScreen(name) {
  $$('.screen').forEach(s => s.classList.remove('on'));
  $('#scr-' + name).classList.add('on');
}
const SHOT_MODE = new URLSearchParams(location.search).get('shot');
function banner(text) {
  if (SHOT_MODE) return;
  const b = $('#turn-banner'); b.textContent = text; b.classList.add('show');
  clearTimeout(b._h); b._h = setTimeout(() => b.classList.remove('show'), 950);
}
function statusChips(status) {
  const defs = { block:['🛡','Block'], burn:['🔥','Burn'], chill:['❄','Chill'], mark:['印','Mark'],
    weak:['弱','Weak'], str:['力','Strength'], regen:['♥','Regen'], glaze:['釉','Glaze'], sprout:['芽','Sprout'] };
  return Object.entries(status).filter(([, v]) => v > 0)
    .map(([k, v]) => `<span class="chip" title="${defs[k] ? defs[k][1] : k}">${defs[k] ? defs[k][0] : k} ${v}</span>`).join('');
}
function cardHtml(card, opts = {}) {
  const def = cardDef(card), s = SUITS[def.suit];
  const playable = B && !opts.static && def.cost <= B.energy && !B.over;
  return `<div class="card ${card.up ? 'upgraded' : ''} ${opts.static ? '' : (playable ? '' : 'unplayable')} ${opts.mini ? 'mini' : ''} ${opts.seenNo ? 'seen-no' : ''}"
    style="--suit:${s.color};--deep:${s.deep};${opts.style || ''}"
    ${opts.handIndex != null ? `data-hand="${opts.handIndex}"` : ''}
    ${opts.reward != null ? `data-reward-card="${opts.reward}"` : ''}
    title="${def.name} — ${def.text}">
    <div class="cost">${def.cost}</div><div class="rarity">${def.rarity}</div>
    <div class="art"><img src="${s.art}" alt=""><span class="glyph">${s.glyph}</span></div>
    <div class="nm">${def.name}${card.up ? '+' : ''} <span class="zh">${def.zh}</span></div>
    <div class="meta">${s.name} · ${def.type}</div>
    <div class="tx">${def.text}</div>
    ${opts.key ? `<div class="key">[${opts.key}]</div>` : ''}
  </div>`;
}
function renderBattle(keepEnemyHand) {
  if (!B) return;
  const w = B.warden, e = B.enemy, p = B.player;
  $('#district').textContent = (run.mode === 'endless' ? 'Endless · Floor ' + (run.floor + 1) : w.district) + ' · ' + w.zh;
  $('#turn-chip').textContent = 'Turn ' + B.turn;
  $('#score-chip').textContent = 'Score ' + run.score;
  $('#gold-chip').textContent = '🪙 ' + run.gold;
  $('#relics').innerHTML = run.relics.map(id => {
    const r = RELICS.find(x => x.id === id);
    return `<span class="relic-dot" title="${r.name} ${r.zh} — ${r.text}">${r.icon}</span>`;
  }).join(' ');
  const img = $('#enemy-img');
  img.style.filter = `hue-rotate(${w.hue}deg) saturate(1.05)`;
  $('#enemy-name .n').textContent = w.name;
  $('#enemy-name .z').textContent = w.zh + (w.boss ? ' · BOSS' : '');
  setHp('#enemy-hp', e.hp, e.maxHp, e.block);
  setHp('#player-hp', p.hp, p.maxHp, p.block);
  $('#enemy-status').innerHTML = (e.block ? `<span class="chip">🛡 ${e.block}</span>` : '') + statusChips(e.status);
  $('#player-status').innerHTML = (p.block ? `<span class="chip">🛡 ${p.block}</span>` : '') + statusChips(p.status);
  $('#intent').innerHTML = B.over ? 'The duel is decided.' : intentSummary();
  $('#enemy-passive').textContent = w.passive;
  if (!keepEnemyHand) {
    $('#enemy-hand').innerHTML = e.hand.map(id => {
      const c = ENEMY_CARDS[id];
      const val = c.kind === 'attack' ? c.value + (c.hits > 1 ? `<small>×${c.hits}</small>` : '')
        : c.kind === 'block' ? '🛡' + c.value : c.kind === 'heal' ? '♥' + c.value : '🔥' + c.value;
      return `<div class="ecard"><div class="cost">${c.cost}</div><div class="nm">${c.name}</div>
        <div class="zh">${c.zh}</div><div class="val">${val}</div><div class="tx">${c.text}</div></div>`;
    }).join('');
  }
  // covenant ring
  $('#ring').innerHTML = Object.entries(SUITS).map(([key, s]) =>
    `<div class="ring-dot ${B.suitsThisTurn.has(key) ? 'lit' : ''}" style="color:${B.suitsThisTurn.has(key) ? s.color : ''};border-color:${B.suitsThisTurn.has(key) ? s.color : 'rgba(255,255,255,.25)'}" title="${s.name} ${s.zh}">${s.glyph}</div>`).join('');
  $('#combo-line').innerHTML = B.suitsThisTurn.size === 4
    ? '<span class="gold">✦ COVENANT LIT — all four suits this turn ✦</span>'
    : `${B.playedThisTurn.length} card${B.playedThisTurn.length === 1 ? '' : 's'} played · ${B.suitsThisTurn.size}/4 suits lit`;
  $('#ticker').innerHTML = B.ticker.map((t, i) => `<div class="${i === 0 && B.ticker.length > 1 ? 'old' : ''}">${t}</div>`).join('');
  // energy orbs
  const orbs = Math.max(B.maxEnergy, B.energy);
  $('#energy-row').innerHTML = Array.from({ length: orbs }, (_, i) =>
    `<div class="orb ${i < B.energy ? 'full' : ''}"></div>`).join('') +
    `<span id="energy-txt">Lantern oil ${B.energy}/${B.maxEnergy}</span>`;
  $('#potions').innerHTML = [0, 1, 2].map(i => {
    const id = run.potions[i];
    if (!id) return '<button class="potion" disabled><span class="ic">·</span>empty</button>';
    const pot = POTIONS.find(x => x.id === id);
    return `<button class="potion" data-potion="${i}" title="${pot.name} ${pot.zh} — ${pot.text}"><span class="ic">${pot.icon}</span>${pot.name}</button>`;
  }).join('');
  $$('#potions [data-potion]').forEach(el => el.onclick = () => usePotion(+el.dataset.potion));
  // hand fan
  const n = B.hand.length;
  $('#hand').innerHTML = B.hand.map((c, i) => {
    const mid = (n - 1) / 2, rot = (i - mid) * 4.2, lift = Math.abs(i - mid) * 7;
    return cardHtml(c, { handIndex: i, key: i + 1, style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${10 + i}` });
  }).join('');
  $$('#hand .card').forEach(el => el.onclick = () => playCard(+el.dataset.hand, el));
  $('#draw-count').textContent = B.draw.length;
  $('#discard-count').textContent = B.discard.length;
  $('#end-turn').disabled = B.over;
  $('#status').textContent = `${w.name} ${e.hp}/${e.maxHp} HP. You ${p.hp}/${p.maxHp} HP, ${B.energy} energy, ${n} cards in hand.`;
}
function setHp(sel, hp, max, block) {
  const bar = $(sel);
  bar.querySelector('.fill').style.transform = `scaleX(${clamp(hp / max, 0, 1)})`;
  bar.querySelector('.txt').textContent = `♥ ${hp} / ${max}` + (block ? `   🛡 ${block}` : '');
}

// ---------- effects ----------
function floatNum(sel, text, color, size) {
  const host = $(sel); if (!host) return;
  const r = host.getBoundingClientRect(), st = $('#stage').getBoundingClientRect();
  const scale = st.width / 1280;
  const el = document.createElement('div');
  el.className = 'float-num'; el.textContent = text;
  el.style.cssText = `left:${(r.left - st.left) / scale + 30 + Math.random() * (r.width / scale - 70)}px;
    top:${(r.top - st.top) / scale + 26}px;color:${color};font-size:${size}px`;
  $('#stage').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function shakeEl(el) { if (!el) return; el.style.animation = 'shake .3s'; setTimeout(() => el.style.animation = '', 320); }
async function flyToCenter(el) {
  const st = $('#stage').getBoundingClientRect(), r = el.getBoundingClientRect();
  const scale = st.width / 1280;
  const clone = el.cloneNode(true);
  clone.className = 'card fly-card';
  clone.style.cssText = el.style.cssText + `;left:${(r.left - st.left) / scale}px;top:${(r.top - st.top) / scale}px;
    width:${r.width / scale}px;height:${r.height / scale}px;margin:0;transform:none;z-index:44`;
  $('#stage').appendChild(clone);
  requestAnimationFrame(() => {
    clone.style.left = '566px'; clone.style.top = '196px';
    clone.style.transform = 'scale(1.06) rotate(-2deg)';
  });
  await sleep(430);
  clone.style.opacity = '0'; clone.style.transform = 'scale(.7) translateY(-30px)';
  setTimeout(() => clone.remove(), 300);
}
// particle canvas: drifting lantern motes + bursts
const fxCanvas = $('#fx'), fxCtx = fxCanvas.getContext('2d');
let particles = [], motes = Array.from({ length: 46 }, () => ({
  x: Math.random() * 1280, y: Math.random() * 720, r: 1 + Math.random() * 2.4,
  vx: -0.12 + Math.random() * 0.24, vy: -0.28 + Math.random() * 0.2, a: 0.25 + Math.random() * 0.55 }));
function burst(sel, color, n) {
  if (!profile.settings.particles || SHOT_MODE) return;
  const host = $(sel); if (!host) return;
  const r = host.getBoundingClientRect(), st = $('#stage').getBoundingClientRect();
  const scale = st.width / 1280;
  const cx = (r.left - st.left + r.width / 2) / scale, cy = (r.top - st.top + r.height / 2) / scale;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 4.4;
    particles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2,
      r: 1.6 + Math.random() * 3.4, life: 1, color });
  }
}
function fxLoop() {
  fxCtx.clearRect(0, 0, 1280, 720);
  if (profile.settings.particles) {
    for (const m of motes) {
      m.x += m.vx; m.y += m.vy;
      if (m.y < -6) { m.y = 726; m.x = Math.random() * 1280; }
      if (m.x < -6) m.x = 1286; if (m.x > 1286) m.x = -6;
      fxCtx.beginPath(); fxCtx.arc(m.x, m.y, m.r, 0, 7);
      fxCtx.fillStyle = `rgba(255,214,130,${m.a * (0.7 + 0.3 * Math.sin(Date.now() / 700 + m.x))})`; fxCtx.fill();
    }
  }
  particles = particles.filter(p => p.life > 0);
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.09; p.life -= 0.022;
    fxCtx.beginPath(); fxCtx.arc(p.x, p.y, Math.max(0.1, p.r * p.life), 0, 7);
    fxCtx.globalAlpha = Math.max(0, p.life); fxCtx.fillStyle = p.color; fxCtx.fill(); fxCtx.globalAlpha = 1;
  }
  requestAnimationFrame(fxLoop);
}

// ---------- end screen ----------
function showEnd(won) {
  closeSheet(); showScreen('end');
  const mins = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  const where = run.mode === 'endless' ? 'floor ' + (run.floor + 1) : (WARDENS[Math.min(run.floor, 5)] || {}).district;
  $('#end-wrap').innerHTML = `
    <div class="title-zh">${won ? '月门开启' : '灯火暂熄'}</div>
    <div class="end-title ${won ? '' : 'lose'}">${won ? 'THE MOON GATE OPENS' : 'THE LANTERNS DIM'}</div>
    <p class="end-sub">${won
      ? 'The Mother of the Great Kiln sets down her lantern staff and bows. Every street in the porcelain city lights at once — and somewhere below, a new deck is already being shuffled.'
      : `Your covenant cracks at ${where}. The wardens keep the lanterns tonight — but porcelain can be re-fired, and so can you.`}</p>
    <div class="stat-grid" style="width:760px">
      <div class="stat-box"><div class="v">${run.score}</div><div class="k">Score</div></div>
      <div class="stat-box"><div class="v">${run.battlesWon}</div><div class="k">Wardens beaten</div></div>
      <div class="stat-box"><div class="v">${run.deck.length}</div><div class="k">Cards in deck</div></div>
      <div class="stat-box"><div class="v">${run.gold} 🪙</div><div class="k">Gold</div></div>
      <div class="stat-box"><div class="v">${run.relics.length}</div><div class="k">Relics</div></div>
      <div class="stat-box"><div class="v">${mins}m</div><div class="k">Time</div></div>
      <div class="stat-box"><div class="v">${profile.stats.bestScore}</div><div class="k">Best score</div></div>
      <div class="stat-box"><div class="v">${profile.achievements.length}/${ACHIEVEMENTS.length}</div><div class="k">Achievements</div></div>
    </div>
    <p class="dim" style="font-size:13.5px">Mode: ${run.mode} · Seed: ${run.seed}</p>
    <div style="display:flex;gap:14px;margin-top:18px">
      <button class="btn" id="end-again">Play Again 再来一局</button>
      <button class="btn ghost" id="end-title">Title Screen</button>
    </div>`;
  $('#end-again').onclick = () => { ensureAudio(); sfx.click(); newRun(run.mode, run.mode === 'daily' ? run.seed : String(ri(100000, 999999))); startBattle(); };
  $('#end-title').onclick = () => { sfx.click(); showTitle(); };
  if (won) { sfx.win(); burst('#end-wrap', '#f0c96a', 110); }
}

// ---------- overlays ----------
function openSheet(html) { $('#sheet').innerHTML = html; $('#overlay').classList.add('on'); }
function closeSheet() { $('#overlay').classList.remove('on'); }
function sheetCloseBtn() { return '<div style="text-align:center;margin-top:18px"><button class="btn" onclick="document.querySelector(\'#overlay\').classList.remove(\'on\')">Close 关闭</button></div>'; }

function showHelp() {
  openSheet(`<h2>How to Play 玩法</h2>
  <p>You are the <b>Lantern Keeper</b>. Six kiln wardens hold the porcelain city's lanterns.
  Beat them one district at a time with a deck you build as you go.</p>
  <h3>The duel</h3>
  <ul>
    <li>Each turn you draw 5 cards and get <b>3 lantern oil</b> (energy). Click a card — or press <span class="kbd">1</span>–<span class="kbd">9</span> — to play it. <span class="kbd">Space</span> ends your turn.</li>
    <li>The warden's hand is <b>face-up</b> and their <b>intent</b> is printed under their portrait. Plan your Block around it.</li>
    <li><b>Block</b> absorbs damage, then fades at your next turn — unless you have <b>Glaze</b>.</li>
    <li>After each victory, add a card, rest, upgrade, or thin your deck. Relics and potions turn up in the ashes.</li>
  </ul>
  <h3>The four suits 四象</h3>
  <ul>${Object.values(SUITS).map(s => `<li><b style="color:${s.color}">${s.glyph} ${s.name} ${s.zh}</b> — ${s.blurb}</li>`).join('')}</ul>
  <p>Play all four suits in one turn to light the <b>covenant ring</b> — some cards, like the Fourfold Oath, pay off hugely.</p>
  <h3>Status effects</h3>
  <ul>
    <li><b>🔥 Burn</b> — damage at the start of the owner's turn, then −1.</li>
    <li><b>印 Mark</b> — every hit against them deals +1 per Mark.</li>
    <li><b>❄ Chill / 弱 Weak</b> — their attacks hit softer.</li>
    <li><b>力 Strength</b> — your attacks hit harder. <b>♥ Regen</b> — heal each turn. <b>芽 Sprout</b> — +energy next turn.</li>
  </ul>
  <h3>Modes</h3>
  <p><b>Campaign</b> — six wardens to the Moon Gate. <b>Endless</b> — how deep can the kiln go?
  <b>Daily</b> — same seed for everyone today. <b>Quick Duel</b> — straight to the Mother of the Great Kiln.
  Keys: <span class="kbd">D</span> deck · <span class="kbd">L</span> log · <span class="kbd">Esc</span> pause.</p>
  ${sheetCloseBtn()}`);
}
function showGallery() {
  const bySuit = Object.keys(SUITS).map(key => {
    const cards = CARDS.filter(c => c.suit === key);
    return `<h3 style="color:${SUITS[key].color}">${SUITS[key].glyph} ${SUITS[key].name} ${SUITS[key].zh} — ${SUITS[key].blurb}</h3>
      <div class="grid-cards">${cards.map(c => cardHtml(mkCard(c.id), { static: true, mini: true, seenNo: !profile.seen.includes(c.id) })).join('')}</div>`;
  }).join('');
  openSheet(`<h2>Card Gallery 图鉴</h2><p>${profile.seen.length} / ${CARDS.length} cards discovered. Greyed cards are still sleeping in the kiln.</p>${bySuit}${sheetCloseBtn()}`);
}
function showRecords() {
  const s = profile.stats;
  openSheet(`<h2>Records 记录</h2>
  <div class="stat-grid">
    <div class="stat-box"><div class="v">${s.runs}</div><div class="k">Runs</div></div>
    <div class="stat-box"><div class="v">${s.wins}</div><div class="k">Battles won</div></div>
    <div class="stat-box"><div class="v">${s.bestScore}</div><div class="k">Best score</div></div>
    <div class="stat-box"><div class="v">${s.bestEndless || '—'}</div><div class="k">Best endless floor</div></div>
    <div class="stat-box"><div class="v">${s.cardsPlayed}</div><div class="k">Cards played</div></div>
    <div class="stat-box"><div class="v">${profile.seen.length}/${CARDS.length}</div><div class="k">Cards seen</div></div>
    <div class="stat-box"><div class="v">${profile.achievements.length}/${ACHIEVEMENTS.length}</div><div class="k">Achievements</div></div>
    <div class="stat-box"><div class="v">${s.battles ? Math.round(100 * s.wins / Math.max(1, s.battles)) + '%' : '—'}</div><div class="k">Battle win rate</div></div>
  </div>
  <h3>Achievements 成就</h3>
  <div class="ach-row">${ACHIEVEMENTS.map(a =>
    `<span class="ach ${profile.achievements.includes(a.id) ? 'got' : ''}" title="${a.text}">${profile.achievements.includes(a.id) ? '🏆' : '·'} ${a.name}</span>`).join('')}</div>
  ${sheetCloseBtn()}`);
}
function showSettings() {
  const st = profile.settings;
  openSheet(`<h2>Settings 设置</h2>
  ${[['sfx','Sound effects 音效'],['music','Music 音乐'],['particles','Particles 粒子'],['shake','Screen shake 震屏']]
    .map(([k, label]) => `<div class="toggle-row"><button class="btn ghost small" data-set="${k}">${st[k] ? 'ON 开' : 'OFF 关'}</button> ${label}</div>`).join('')}
  <p style="margin-top:12px">Progress, gallery and achievements are saved in this browser (localStorage). No account, no network.</p>
  ${sheetCloseBtn()}`);
  $$('#sheet [data-set]').forEach(el => el.onclick = () => {
    const k = el.dataset.set;
    profile.settings[k] = !profile.settings[k];
    audioState.sfx = profile.settings.sfx; audioState.music = profile.settings.music;
    saveProfile(); ensureAudio(); sfx.click(); showSettings();
  });
}
function showDeck(title, cards) {
  const sorted = [...cards].sort((a, b) => cardDef(a).suit.localeCompare(cardDef(b).suit) || cardDef(a).cost - cardDef(b).cost);
  openSheet(`<h2>${title} (${cards.length})</h2>
    <div class="grid-cards">${sorted.map(c => cardHtml(c, { static: true, mini: true })).join('') || '<p>Empty.</p>'}</div>
    ${sheetCloseBtn()}`);
}
function showLog() {
  openSheet(`<h2>Battle Log 战录</h2>${(B ? B.log : []).map(l => `<p style="padding:4px 0;border-bottom:1px solid rgba(240,201,106,.15)">${l}</p>`).join('') || '<p>Nothing yet.</p>'}${sheetCloseBtn()}`);
}
function showPause() {
  openSheet(`<h2>Paused 暂停</h2><p>The kiln holds its breath. ${run ? `Mode ${run.mode} · seed ${run.seed} · score ${run.score}` : ''}</p>
  ${run && B ? mapHtml() : ''}
  <div style="display:flex;gap:12px;justify-content:center;margin-top:18px;flex-wrap:wrap">
    <button class="btn" id="pause-resume">Resume 继续</button>
    <button class="btn ghost" id="pause-help">How to Play</button>
    <button class="btn ghost" id="pause-quit">Abandon Run 回标题</button>
  </div>`);
  $('#pause-resume').onclick = () => { sfx.click(); closeSheet(); };
  $('#pause-help').onclick = showHelp;
  $('#pause-quit').onclick = () => { sfx.click(); closeSheet(); showTitle(); };
}

// ---------- title ----------
const MODES = [
  { id: 'campaign', icon: '🏮', name: 'Campaign 战役', text: 'Six wardens, six districts, one Moon Gate. Build your deck as you climb.' },
  { id: 'endless', icon: '♾️', name: 'Endless 无尽', text: 'The kiln never cools. Wardens return stronger — how deep can you go?' },
  { id: 'daily', icon: '📅', name: 'Daily 每日', text: 'One seed for everyone today. Same shuffle, same wardens, your skill.' },
  { id: 'quick', icon: '⚔️', name: 'Quick Duel 速决', text: 'Skip the climb: face the Mother of the Great Kiln right now.' },
];
function showTitle() {
  showScreen('title'); B = null; busy = false;
  const s = profile.stats;
  $('#best-line').innerHTML = s.runs
    ? `Best score <b class="gold">${s.bestScore}</b><br>${profile.seen.length}/${CARDS.length} cards · ${profile.achievements.length}/${ACHIEVEMENTS.length} achievements`
    : 'A first firing awaits.';
  $('#mode-row').innerHTML = MODES.map(m =>
    `<div class="mode-card panel" data-mode="${m.id}" role="button" tabindex="0">
       <div class="ic">${m.icon}</div><h3>${m.name}</h3><p>${m.text}</p></div>`).join('');
  $$('#mode-row [data-mode]').forEach(el => {
    const go = () => {
      ensureAudio(); sfx.click();
      const typed = $('#seed-input').value.trim();
      const today = new Date(); const dailySeed = 'daily-' + today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
      const seed = el.dataset.mode === 'daily' ? dailySeed : (typed || String(Math.floor(Math.random() * 900000 + 100000)));
      newRun(el.dataset.mode, seed);
      startBattle();
    };
    el.onclick = go;
    el.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}

// ---------- input ----------
document.addEventListener('click', e => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (!act) return;
  ensureAudio();
  if (act === 'help') showHelp();
  if (act === 'gallery') showGallery();
  if (act === 'records') showRecords();
  if (act === 'settings') showSettings();
  if (act === 'pause') showPause();
  if (act === 'log') showLog();
  if (act === 'deck') showDeck('Your Deck 牌组', run ? run.deck : []);
  if (act === 'drawpile' && B) showDeck('Draw Pile 抽牌堆', B.draw);
  if (act === 'discardpile' && B) showDeck('Discard Pile 弃牌堆', B.discard);
});
$('#end-turn').onclick = () => endTurn();
$('#overlay').addEventListener('click', e => { if (e.target.id === 'overlay') closeSheet(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if ($('#overlay').classList.contains('on')) closeSheet();
    else if (B) showPause();
    return;
  }
  if ($('#overlay').classList.contains('on')) return;
  if (!B || B.over || busy) return;
  if (e.key >= '1' && e.key <= '9') {
    const i = +e.key - 1;
    if (B.hand[i]) playCard(i, $$('#hand .card')[i]);
  }
  if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endTurn(); }
  if (e.key === 'd' || e.key === 'D') showDeck('Your Deck 牌组', run.deck);
  if (e.key === 'l' || e.key === 'L') showLog();
});
document.addEventListener('pointerdown', () => ensureAudio(), { once: true });

// ---------- stage scaling ----------
function fitStage() {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  $('#stage').style.transform = `translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize', fitStage);

// ---------- deterministic screenshot staging (?shot=title|battle|win|loss) ----------
function stageShot(kind, seed) {
  profile.settings.particles = true;
  if (kind === 'title') { showTitle(); return; }
  newRun('campaign', seed || 'shot-seed');
  if (kind === 'battle') {
    run.floor = 2; run.hp = 54; run.gold = 128; run.score = 1240;
    run.relics = ['brass_lantern', 'ink_stone', 'paper_umbrella'];
    run.deck.push(mkCard('fourfold_oath'), mkCard('kiln_wall', true), mkCard('ink_flood'), mkCard('grove_rush'), mkCard('thousand_cranes'));
    startBattle();
    // stage a rich mid-duel: statuses, block, a lit ring, a full readable hand
    B.turn = 4; B.player.block = 11; B.player.status = { str: 1, regen: 1, glaze: 1 };
    B.enemy.hp = 47; B.enemy.block = 6; B.enemy.status = { mark: 4, burn: 3, chill: 1 };
    B.hand = [mkCard('fourfold_oath'), mkCard('ink_stroke', true), mkCard('kiln_wall'), mkCard('grove_rush'), mkCard('folded_crane'), mkCard('seal_of_ash')];
    B.energy = 4; B.suitsThisTurn = new Set(['porcelain', 'ink']);
    B.playedThisTurn = [mkCard('shard_fan'), mkCard('ink_stroke')];
    log('You play <b>Shard Fan</b> — 10 damage. The covenant ring stirs: 2/4 suits lit.');
    log('Witch of Folded Paper folds a curse into her sleeve…');
    renderBattle();
    return;
  }
  if (kind === 'win' || kind === 'loss') {
    run.floor = kind === 'win' ? 5 : 3;
    run.battlesWon = kind === 'win' ? 6 : 3;
    run.score = kind === 'win' ? 3840 : 1610;
    run.gold = kind === 'win' ? 214 : 63;
    run.relics = ['brass_lantern', 'ink_stone', 'jade_seal', 'moon_gate_key'];
    run.deck.push(mkCard('fourfold_oath'), mkCard('ink_flood'), mkCard('kiln_wall', true), mkCard('thousand_cranes'), mkCard('old_grove'));
    showEnd(kind === 'win');
    return;
  }
  showTitle();
}

// ---------- boot ----------
fitStage();
fxLoop();
const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(params.get('shot'), params.get('seed'));
else showTitle();
