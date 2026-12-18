// Kilnlight Covenant — game data: four suits, 40 cards, six kiln wardens,
// relics, potions and achievements. Pure data; the engine lives in main.js.

export const SUITS = {
  porcelain: { name: 'Porcelain', zh: '青花', glyph: '瓷', color: '#3f7fd6', deep: '#173a6e', art: 'art/art-porcelain.jpg',
    blurb: 'Glaze and guard. Block that cracks back.' },
  paper: { name: 'Paper', zh: '宣纸', glyph: '纸', color: '#e8c97a', deep: '#7a5a1e', art: 'art/art-paper.jpg',
    blurb: 'Fold and flow. Draw, retain, out-cycle them.' },
  bamboo: { name: 'Bamboo', zh: '竹', glyph: '竹', color: '#4fbf7a', deep: '#175c33', art: 'art/art-bamboo.jpg',
    blurb: 'Sprout and surge. Energy that grows back.' },
  ink: { name: 'Ink', zh: '墨', glyph: '墨', color: '#b07fe8', deep: '#45206e', art: 'art/art-ink.jpg',
    blurb: 'Stroke and mark. Every line makes the next cut deeper.' },
};

// fx keys: dmg, hits, block, draw, energy, heal, burn, chill, mark, weak, str,
// regen, glaze, sprout, gold, exhaustSelf, retain, allSuits (combo bonus), pierce
export const CARDS = [
  // ---- Porcelain: block, glaze, thorns of fired clay ----
  { id:'glaze_guard', suit:'porcelain', cost:1, rarity:'common', name:'Glaze Guard', zh:'釉盾', type:'Skill',
    text:'Gain 9 Block.', fx:{block:9}, up:{block:13} },
  { id:'shard_fan', suit:'porcelain', cost:1, rarity:'common', name:'Shard Fan', zh:'瓷扇', type:'Attack',
    text:'Deal 7 damage. Gain 5 Block.', fx:{dmg:7,block:5}, up:{dmg:10,block:7} },
  { id:'kiln_wall', suit:'porcelain', cost:2, rarity:'uncommon', name:'Kiln Wall', zh:'窑墙', type:'Skill',
    text:'Gain 14 Block. Gain 1 Glaze (Block no longer fades).', fx:{block:14,glaze:1}, up:{block:19,glaze:1} },
  { id:'crackle', suit:'porcelain', cost:1, rarity:'uncommon', name:'Crackle', zh:'开片', type:'Attack',
    text:'Deal damage equal to your Block (max 24).', fx:{dmgFromBlock:24}, up:{dmgFromBlock:34} },
  { id:'vase_heart', suit:'porcelain', cost:2, rarity:'rare', name:'Vase Heart', zh:'瓶心', type:'Power',
    text:'Gain 2 Regen and 10 Block. Exhaust.', fx:{regen:2,block:10,exhaustSelf:1}, up:{regen:3,block:14,exhaustSelf:1} },
  { id:'cobalt_wave', suit:'porcelain', cost:2, rarity:'uncommon', name:'Cobalt Wave', zh:'钴蓝浪', type:'Attack',
    text:'Deal 11 damage. Apply 2 Chill (their attacks weaken).', fx:{dmg:11,chill:2}, up:{dmg:15,chill:3} },
  { id:'heirloom', suit:'porcelain', cost:0, rarity:'rare', name:'Heirloom', zh:'传家瓷', type:'Skill',
    text:'Retain. Gain 6 Block and 1 Energy. Exhaust.', fx:{block:6,energy:1,retain:1,exhaustSelf:1}, up:{block:9,energy:1,retain:1,exhaustSelf:1} },
  { id:'thousand_shards', suit:'porcelain', cost:3, rarity:'rare', name:'Thousand Shards', zh:'千片', type:'Attack',
    text:'Deal 4 damage 4 times. Gain 8 Block.', fx:{dmg:4,hits:4,block:8}, up:{dmg:5,hits:4,block:11} },
  // ---- Paper: draw, retain, cycle ----
  { id:'paper_cut', suit:'paper', cost:1, rarity:'common', name:'Paper Cut', zh:'剪纸', type:'Attack',
    text:'Deal 8 damage. Draw 1 card.', fx:{dmg:8,draw:1}, up:{dmg:11,draw:1} },
  { id:'folded_crane', suit:'paper', cost:1, rarity:'common', name:'Folded Crane', zh:'纸鹤', type:'Skill',
    text:'Draw 2 cards. Gain 3 Block.', fx:{draw:2,block:3}, up:{draw:3,block:3} },
  { id:'lantern_letter', suit:'paper', cost:0, rarity:'uncommon', name:'Lantern Letter', zh:'灯信', type:'Skill',
    text:'Draw 1 card. Gain 1 Energy. Exhaust.', fx:{draw:1,energy:1,exhaustSelf:1}, up:{draw:2,energy:1,exhaustSelf:1} },
  { id:'origami_ward', suit:'paper', cost:1, rarity:'uncommon', name:'Origami Ward', zh:'折纸护', type:'Skill',
    text:'Retain. Gain 9 Block. Draw 1 card.', fx:{block:9,draw:1,retain:1}, up:{block:13,draw:1,retain:1} },
  { id:'storm_of_pages', suit:'paper', cost:2, rarity:'rare', name:'Storm of Pages', zh:'纸页风暴', type:'Attack',
    text:'Deal 3 damage for each card in your hand, then draw 2.', fx:{dmgPerHand:3,draw:2}, up:{dmgPerHand:4,draw:2} },
  { id:'kite_string', suit:'paper', cost:1, rarity:'common', name:'Kite String', zh:'风筝线', type:'Attack',
    text:'Deal 5 damage twice if you played a Paper card this turn, else once.', fx:{dmg:5,hits:1,paperEcho:1}, up:{dmg:7,hits:1,paperEcho:1} },
  { id:'blank_scroll', suit:'paper', cost:1, rarity:'uncommon', name:'Blank Scroll', zh:'素卷', type:'Skill',
    text:'Gain 1 Strength. Draw 1 card.', fx:{str:1,draw:1}, up:{str:2,draw:1} },
  { id:'thousand_cranes', suit:'paper', cost:3, rarity:'rare', name:'Thousand Cranes', zh:'千纸鹤', type:'Power',
    text:'Draw 3 cards. Gain 2 Energy. Exhaust.', fx:{draw:3,energy:2,exhaustSelf:1}, up:{draw:4,energy:2,exhaustSelf:1} },
  // ---- Bamboo: energy, growth, multi-hit ----
  { id:'bamboo_strike', suit:'bamboo', cost:1, rarity:'common', name:'Bamboo Strike', zh:'竹击', type:'Attack',
    text:'Deal 9 damage.', fx:{dmg:9}, up:{dmg:13} },
  { id:'sprout', suit:'bamboo', cost:0, rarity:'common', name:'Sprout', zh:'新芽', type:'Skill',
    text:'Gain 1 Sprout: +1 Energy next turn. Exhaust.', fx:{sprout:1,exhaustSelf:1}, up:{sprout:2,exhaustSelf:1} },
  { id:'grove_rush', suit:'bamboo', cost:2, rarity:'uncommon', name:'Grove Rush', zh:'竹林疾风', type:'Attack',
    text:'Deal 5 damage 3 times.', fx:{dmg:5,hits:3}, up:{dmg:6,hits:3} },
  { id:'rooted_stance', suit:'bamboo', cost:1, rarity:'uncommon', name:'Rooted Stance', zh:'扎根', type:'Skill',
    text:'Gain 7 Block and 1 Sprout.', fx:{block:7,sprout:1}, up:{block:10,sprout:1} },
  { id:'spring_rain', suit:'bamboo', cost:2, rarity:'rare', name:'Spring Rain', zh:'春雨', type:'Skill',
    text:'Heal 10. Gain 2 Regen. Exhaust.', fx:{heal:10,regen:2,exhaustSelf:1}, up:{heal:15,regen:3,exhaustSelf:1} },
  { id:'hollow_heart', suit:'bamboo', cost:1, rarity:'uncommon', name:'Hollow Heart', zh:'空心竹', type:'Skill',
    text:'Gain 2 Energy. Take 2 damage (Block can prevent it).', fx:{energy:2,selfDmg:2}, up:{energy:2,selfDmg:0,draw:1} },
  { id:'old_grove', suit:'bamboo', cost:2, rarity:'rare', name:'Old Grove', zh:'老竹林', type:'Power',
    text:'Gain 2 Strength and 1 Sprout. Exhaust.', fx:{str:2,sprout:1,exhaustSelf:1}, up:{str:3,sprout:1,exhaustSelf:1} },
  { id:'rain_of_spears', suit:'bamboo', cost:3, rarity:'rare', name:'Rain of Spears', zh:'竹矛雨', type:'Attack',
    text:'Deal 16 damage. Apply 2 Burn.', fx:{dmg:16,burn:2}, up:{dmg:21,burn:3} },
  // ---- Ink: mark, burn, combo strokes ----
  { id:'ink_stroke', suit:'ink', cost:1, rarity:'common', name:'Ink Stroke', zh:'墨痕', type:'Attack',
    text:'Deal 7 damage. Apply 2 Mark (they take +1 per Mark).', fx:{dmg:7,mark:2}, up:{dmg:9,mark:3} },
  { id:'seal_of_ash', suit:'ink', cost:1, rarity:'common', name:'Seal of Ash', zh:'灰印', type:'Attack',
    text:'Deal 6 damage. Apply 3 Burn.', fx:{dmg:6,burn:3}, up:{dmg:8,burn:4} },
  { id:'calligrapher', suit:'ink', cost:1, rarity:'uncommon', name:'Calligrapher', zh:'书家', type:'Skill',
    text:'Apply 3 Mark. Draw 1 card.', fx:{mark:3,draw:1}, up:{mark:5,draw:1} },
  { id:'final_stroke', suit:'ink', cost:2, rarity:'uncommon', name:'Final Stroke', zh:'收笔', type:'Attack',
    text:'Deal 9 damage, +3 for each other card played this turn.', fx:{dmg:9,dmgPerPlayed:3}, up:{dmg:12,dmgPerPlayed:4} },
  { id:'ink_flood', suit:'ink', cost:2, rarity:'rare', name:'Ink Flood', zh:'墨洪', type:'Attack',
    text:'Deal 12 damage. Double their Burn and Mark.', fx:{dmg:12,doubleStatus:1}, up:{dmg:16,doubleStatus:1} },
  { id:'ghost_script', suit:'ink', cost:0, rarity:'uncommon', name:'Ghost Script', zh:'鬼书', type:'Skill',
    text:'Retain. Apply 2 Mark and 2 Weak. Exhaust.', fx:{mark:2,weak:2,retain:1,exhaustSelf:1}, up:{mark:3,weak:3,retain:1,exhaustSelf:1} },
  { id:'night_paragraph', suit:'ink', cost:2, rarity:'rare', name:'Night Paragraph', zh:'夜段', type:'Power',
    text:'Gain 1 Strength. Apply 4 Burn. Exhaust.', fx:{str:1,burn:4,exhaustSelf:1}, up:{str:2,burn:6,exhaustSelf:1} },
  { id:'unwritten_name', suit:'ink', cost:3, rarity:'rare', name:'The Unwritten Name', zh:'未写之名', type:'Attack',
    text:'Deal 10 damage. If they have 6+ Mark, deal 20 more. Exhaust.', fx:{dmg:10,markBurst:20,exhaustSelf:1}, up:{dmg:14,markBurst:26,exhaustSelf:1} },
  // ---- Covenant cards: reward playing all four suits ----
  { id:'fourfold_oath', suit:'paper', cost:2, rarity:'rare', name:'Fourfold Oath', zh:'四象誓', type:'Attack',
    text:'Deal 8 damage. If you played all 4 suits this turn, deal 16 more and heal 8.', fx:{dmg:8,fourfold:1}, up:{dmg:11,fourfold:1} },
  { id:'kilnlight', suit:'porcelain', cost:1, rarity:'rare', name:'Kilnlight', zh:'窑光', type:'Skill',
    text:'Gain 5 Block. +2 Block for each different suit played this turn.', fx:{block:5,blockPerSuit:2}, up:{block:7,blockPerSuit:3} },
  { id:'covenant_seal', suit:'ink', cost:2, rarity:'rare', name:'Covenant Seal', zh:'契印', type:'Skill',
    text:'Gain 12 Block. Apply 3 Mark. Draw 1 card.', fx:{block:12,mark:3,draw:1}, up:{block:16,mark:4,draw:1} },
  { id:'festival_lantern', suit:'bamboo', cost:1, rarity:'uncommon', name:'Festival Lantern', zh:'节灯', type:'Skill',
    text:'Gain 1 Energy and 6 gold. Draw 1 card. Exhaust.', fx:{energy:1,gold:6,draw:1,exhaustSelf:1}, up:{energy:1,gold:10,draw:2,exhaustSelf:1} },
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

export const STARTER_DECK = [
  'bamboo_strike','bamboo_strike','paper_cut','ink_stroke','shard_fan',
  'glaze_guard','glaze_guard','folded_crane','sprout','seal_of_ash',
];

export const WARDENS = [
  { id:'apprentice', name:'Apprentice of the First Kiln', zh:'初窑学徒', district:'Lantern Row', hp:46, hue:0,
    passive:'Still learning: no passive.', deck:[['strike',6],['guard',4],['ember',2]] },
  { id:'glazier', name:'The Glazier', zh:'施釉师', district:'Cobalt Steps', hp:56, hue:38,
    passive:'Glazed skin: gains 4 Block each turn.', deck:[['strike',5],['guard',5],['shard',3],['mend',1]] },
  { id:'paper_witch', name:'Witch of Folded Paper', zh:'折纸巫', district:'Paper Market', hp:74, hue:110,
    passive:'Paper storm: draws an extra card each turn.', deck:[['cut',5],['guard',3],['curse',3],['flurry',2]] },
  { id:'grove_keeper', name:'Keeper of the Old Grove', zh:'老竹林守', district:'Bamboo Bridges', hp:88, hue:150,
    passive:'Roots: heals 3 each turn.', deck:[['strike',5],['spear',3],['guard',4],['mend',2]] },
  { id:'ink_judge', name:'The Ink Judge', zh:'墨判官', district:'Ink Courts', hp:104, hue:265,
    passive:'Verdict: applies 1 Mark to you each turn.', deck:[['verdict',4],['strike',4],['curse',3],['guard',3]] },
  { id:'kiln_mother', name:'Mother of the Great Kiln', zh:'大窑之母', district:'The Moon Gate', hp:132, hue:320, boss:true,
    passive:'Kiln heart: below half health, her attacks gain +3.', deck:[['verdict',3],['spear',3],['flurry',3],['guard',3],['mend',2],['curse',2]] },
];

export const ENEMY_CARDS = {
  strike:  { name:'Kiln Strike', zh:'窑击', cost:1, kind:'attack', value:6, text:'Deal 6 damage.' },
  cut:     { name:'Paper Cut', zh:'纸刃', cost:1, kind:'attack', value:6, text:'Deal 6 damage.' },
  shard:   { name:'Shard Throw', zh:'掷瓷片', cost:1, kind:'attack', value:4, hits:2, text:'Deal 4 damage twice.' },
  spear:   { name:'Bamboo Spear', zh:'竹矛', cost:2, kind:'attack', value:11, text:'Deal 11 damage.' },
  flurry:  { name:'Lantern Flurry', zh:'灯火乱舞', cost:2, kind:'attack', value:3, hits:3, text:'Deal 3 damage 3 times.' },
  verdict: { name:'Ink Verdict', zh:'墨判', cost:2, kind:'attack', value:9, mark:2, text:'Deal 9 damage, apply 2 Mark.' },
  guard:   { name:'Glaze Guard', zh:'釉护', cost:1, kind:'block', value:9, text:'Gain 9 Block.' },
  mend:    { name:'Kiln Mend', zh:'窑修', cost:1, kind:'heal', value:8, text:'Heal 8.' },
  curse:   { name:'Ash Curse', zh:'灰咒', cost:1, kind:'debuff', value:2, text:'Apply 2 Burn and 1 Weak to you.' },
  ember:   { name:'Ember Toss', zh:'抛烬', cost:1, kind:'debuff', value:2, text:'Apply 2 Burn to you.' },
};

export const RELICS = [
  { id:'brass_lantern', name:'Brass Lantern', zh:'黄铜灯', icon:'灯', text:'Start each battle with 1 extra Energy.' },
  { id:'cracked_cup', name:'Cracked Cup', zh:'裂杯', icon:'杯', text:'Your first attack each battle deals +6.' },
  { id:'paper_umbrella', name:'Paper Umbrella', zh:'纸伞', icon:'伞', text:'Start each battle with 8 Block.' },
  { id:'bamboo_flute', name:'Bamboo Flute', zh:'竹笛', icon:'笛', text:'Draw 1 extra card on turn 1.' },
  { id:'ink_stone', name:'Ink Stone', zh:'砚台', icon:'砚', text:'Enemies start each battle with 3 Mark.' },
  { id:'golden_kiln', name:'Golden Kiln', zh:'金窑', icon:'金', text:'Gain 25% more gold.' },
  { id:'jade_seal', name:'Jade Seal', zh:'玉印', icon:'印', text:'Heal 4 after each victory.' },
  { id:'moon_gate_key', name:'Moon Gate Key', zh:'月门钥', icon:'钥', text:'+10 Max HP. Heal 10 now.' },
];

export const POTIONS = [
  { id:'ember_tea', name:'Ember Tea', zh:'烬茶', icon:'茶', text:'Gain 2 Energy.' },
  { id:'glaze_balm', name:'Glaze Balm', zh:'釉膏', icon:'膏', text:'Gain 16 Block.' },
  { id:'crane_wine', name:'Crane Wine', zh:'鹤酒', icon:'酒', text:'Draw 3 cards.' },
  { id:'ash_bomb', name:'Ash Bomb', zh:'灰弹', icon:'弹', text:'Deal 18 damage.' },
  { id:'spring_water', name:'Spring Water', zh:'泉水', icon:'泉', text:'Heal 14.' },
];

export const ACHIEVEMENTS = [
  { id:'first_win', name:'First Firing', text:'Win a battle.' },
  { id:'campaign', name:'Moon Gate Open', text:'Clear the campaign.' },
  { id:'fourfold', name:'Fourfold Oath', text:'Trigger a Fourfold Oath.' },
  { id:'big_hit', name:'Shattering', text:'Deal 30+ damage with one card.' },
  { id:'collector', name:'Collector', text:'See 25 different cards.' },
  { id:'rich', name:'Kiln Merchant', text:'Hold 200 gold.' },
  { id:'untouched', name:'Uncracked', text:'Win a battle at full HP.' },
  { id:'endless5', name:'Endless Kiln', text:'Reach endless floor 5.' },
  { id:'daily', name:'Daily Firing', text:'Play a Daily run.' },
  { id:'burn', name:'Ashes', text:'Have 10+ Burn on an enemy.' },
  { id:'combo', name:'Calligrapher', text:'Play 6 cards in one turn.' },
  { id:'relics', name:'Relic Keeper', text:'Hold 4 relics.' },
];

export const TIPS = [
  'Mark makes every hit land harder — stack it before your big attacks.',
  'Glaze keeps your Block between turns. Porcelain loves a long fight.',
  'Sprout now, surge next turn. Bamboo rewards patience.',
  'Playing all four suits in one turn lights the covenant ring.',
  'Watch the warden\u2019s hand: their whole plan is face-up.',
  'Retain cards wait in hand for the perfect turn.',
  'Chill and Weak blunt the warden\u2019s biggest turns.',
  'Burn ticks at the start of their turn, before they act.',
];
