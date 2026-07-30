/* ---------- Battle system ---------- */
function pickFromTable(table) {
  let total = 0;
  for (const t of table) total += t.w;
  let r = rand() * total;
  for (const t of table) {
    r -= t.w;
    if (r <= 0) return t;
  }
  return table[0];
}

function startWildEncounter(table) {
  const t = pickFromTable(table);
  const lv = randInt(t.min, t.max);
  const foe = makeMon(t.id, lv);
  beginBattle({ wild: true, foe, trainer: null });
}

function startTrainerBattle(trainerId) {
  const tr = TRAINERS[trainerId];
  if (!tr) return;
  let party = tr.party;
  if (trainerId === 'rival1') {
    // rival takes type advantage vs starter
    const sid = State.player.party[0]?.id;
    let rivalId = 'flamix';
    if (sid === 'flamix') rivalId = 'aquara';
    else if (sid === 'aquara') rivalId = 'verdant';
    else rivalId = 'flamix';
    party = [{ id: rivalId, lv: 7 }, { id: 'gustling', lv: 5 }];
  }
  const foe = makeMon(party[0].id, party[0].lv);
  beginBattle({
    wild: false,
    foe,
    trainer: { id: trainerId, ...tr, remain: party.slice(1).map((p) => makeMon(p.id, p.lv)) },
  });
}

function beginBattle(cfg) {
  if (!State.player.party.length) {
    openDialog([{ speaker: null, text: 'Non hai creature! Parla col Professore.' }]);
    return;
  }
  const mine = State.player.party.find((m) => m.hp > 0) || State.player.party[0];
  State.battle = {
    wild: cfg.wild,
    foe: cfg.foe,
    mine,
    trainer: cfg.trainer,
    phase: 'intro', // intro|menu|fight|anim|win|lose|catch|switch
    menu: 0,
    moveSel: 0,
    msg: cfg.wild ? `Un ${cfg.foe.name} selvatico appare!` : `${cfg.trainer.class} ${cfg.trainer.name} sfida!`,
    t: 0,
    animT: 0,
    result: null,
  };
  State.mode = 'battle';
  State.camera.angle = 5;
  State.camera.tx = 0;
  State.camera.ty = 1.2;
  State.camera.tz = 0.5;
  State.camera.az = -25;
  AudioSys.playMusic(cfg.wild ? 'battle_wild' : 'battle_trainer');
  AudioSys.cry(cfg.foe.id);
  UI.dirty = true;
  if (!BattleArena.vao) buildBattleArena();
}

function endBattle(result) {
  State.battle = null;
  State.mode = 'overworld';
  State.camera.angle = Maps[State.mapId].angle;
  State.camera.az = 0;
  AudioSys.playMusic(Maps[State.mapId].music);
  UI.dirty = true;
  if (result === 'win' && State._pendingTrainer) {
    flag('beat_' + State._pendingTrainer, true);
    const tr = TRAINERS[State._pendingTrainer];
    State.player.money += tr.money;
    if (tr.badge) {
      State.player.badges++;
      flag('badge_rock', true);
      State.objective = 'Continua l\'avventura oltre Città Pietra.';
      openDialog([{ speaker: tr.name, text: tr.lose }, { speaker: null, text: 'Hai ottenuto la Medaglia Roccia!' }]);
    } else {
      openDialog([{ speaker: tr.name, text: tr.lose }]);
    }
    State._pendingTrainer = null;
  }
}

function battleUpdate() {
  const b = State.battle;
  if (!b) return;
  b.t += FIXED_DT;
  UI.dirty = true;
  if (b.phase === 'intro') {
    if (b.t > 1.0 || Input.just('a') || Input.bufferA) {
      Input.bufferA = 0;
      b.phase = 'menu';
      b.msg = `Cosa deve fare ${b.mine.name}?`;
    }
    return;
  }
  if (b.phase === 'menu') {
    if (Input.just('left')) b.menu = (b.menu + 3) % 4;
    if (Input.just('right')) b.menu = (b.menu + 1) % 4;
    if (Input.just('up')) b.menu = (b.menu + 2) % 4;
    if (Input.just('down')) b.menu = (b.menu + 2) % 4;
    if (Input.just('a') || Input.bufferA) {
      Input.bufferA = 0;
      if (b.menu === 0) { b.phase = 'fight'; b.moveSel = 0; }
      else if (b.menu === 1) { b.msg = 'Squadra: usa START fuori dalla lotta per ora.'; b.phase = 'msg'; b.t = 0; }
      else if (b.menu === 2) { tryCatch(); }
      else if (b.menu === 3) { tryFlee(); }
    }
    if (Input.just('b')) { /* stay */ }
    return;
  }
  if (b.phase === 'fight') {
    const n = b.mine.moves.length;
    if (Input.just('up')) b.moveSel = (b.moveSel + n - 1) % n;
    if (Input.just('down')) b.moveSel = (b.moveSel + 1) % n;
    if (Input.just('b')) { b.phase = 'menu'; return; }
    if (Input.just('a') || Input.bufferA) {
      Input.bufferA = 0;
      executeTurn(b.mine.moves[b.moveSel].id);
    }
    return;
  }
  if (b.phase === 'msg') {
    if (b.t > 1.1 || Input.just('a')) {
      if (b.result === 'win') endBattle('win');
      else if (b.result === 'lose') { healPartyPartial(); endBattle('lose'); openDialog([{ speaker: null, text: 'Sei corso al Centro Cure…' }]); }
      else if (b.result === 'flee' || b.result === 'catch') endBattle(b.result);
      else { b.phase = 'menu'; b.msg = `Cosa deve fare ${b.mine.name}?`; }
    }
    return;
  }
  if (b.phase === 'anim') {
    b.animT += FIXED_DT;
    // camera punch
    State.camera.shake = Math.max(0, 0.25 - b.animT);
    State.camera.shakeAmp = b._shakeAmp || 1;
    if (b.animT > (State.options.battleAnim === 0 ? 0.25 : State.options.battleAnim === 1 ? 0.45 : 0.75)) {
      finishAnim();
    }
  }
}

function executeTurn(playerMoveId) {
  const b = State.battle;
  const foeMoveId = chooseAIMove(b.foe, b.mine, b.trainer?.ai || 0);
  const pMove = MOVES[playerMoveId];
  const fMove = MOVES[foeMoveId];
  const pPrio = pMove.prio || 0;
  const fPrio = fMove.prio || 0;
  let order;
  if (pPrio !== fPrio) order = pPrio > fPrio ? ['p', 'f'] : ['f', 'p'];
  else if (b.mine.stats.spe !== b.foe.stats.spe) order = b.mine.stats.spe > b.foe.stats.spe ? ['p', 'f'] : ['f', 'p'];
  else order = rand() < 0.5 ? ['p', 'f'] : ['f', 'p'];
  b._queue = [];
  for (const who of order) {
    if (who === 'p') b._queue.push({ who: 'p', move: playerMoveId });
    else b._queue.push({ who: 'f', move: foeMoveId });
  }
  b.phase = 'anim';
  b.animT = 0;
  b._step = null;
  nextAnimStep();
}

function chooseAIMove(foe, mine, ai) {
  const moves = foe.moves;
  if (!moves.length) return 'tackle';
  if (ai <= 0) return moves[randInt(0, moves.length - 1)].id;
  // prefer SE
  let best = moves[0].id, bestScore = -1;
  for (const m of moves) {
    const mv = MOVES[m.id];
    let s = typeEff(mv.type, mine.types) * (mv.pow || 1);
    if (s > bestScore) { bestScore = s; best = m.id; }
  }
  return best;
}

function nextAnimStep() {
  const b = State.battle;
  if (!b._queue.length) {
    // end turn statuses
    applyEndTurn(b.mine);
    applyEndTurn(b.foe);
    if (b.foe.hp <= 0) { onFoeFaint(); return; }
    if (b.mine.hp <= 0) { onMineFaint(); return; }
    b.phase = 'menu';
    b.msg = `Cosa deve fare ${b.mine.name}?`;
    return;
  }
  b._step = b._queue.shift();
  b.animT = 0;
  const atk = b._step.who === 'p' ? b.mine : b.foe;
  const def = b._step.who === 'p' ? b.foe : b.mine;
  if (atk.hp <= 0) { nextAnimStep(); return; }
  const res = calcDamage(atk, def, b._step.move);
  b._pendingHit = { atk, def, res, who: b._step.who };
  const mname = res.move.name;
  b.msg = `${atk.name} usa ${mname}!`;
  AudioSys.sfx('hit');
  b._shakeAmp = Math.max(1, Math.min(4, (res.dmg / def.maxHp) * 8 | 0));
  State.camera.az = b._step.who === 'p' ? -15 : -35;
}

function finishAnim() {
  const b = State.battle;
  const hit = b._pendingHit;
  if (hit) {
    const { def, res, atk } = hit;
    if (res.move.acc < 100 && rand() * 100 > res.move.acc) {
      b.msg = `${atk.name} manca il colpo!`;
      b._pendingHit = null;
      b.phase = 'msg';
      b.t = 0;
      b._afterMiss = true;
      return;
    }
    def.hp = Math.max(0, def.hp - res.dmg);
    let extra = '';
    if (res.crit) extra += ' Colpo critico!';
    if (res.eff > 1) extra += ' È superefficace!';
    if (res.eff > 0 && res.eff < 1) extra += ' Non è molto efficace…';
    if (res.eff === 0) extra += ' Non ha effetto!';
    b.msg = `${def.name} subisce ${res.dmg} danni.${extra}`;
    if (res.move.effect === 'burn10' && rand() < 0.1 && !def.status) def.status = 'brn';
    if (res.move.effect === 'para10' && rand() < 0.1 && !def.status) def.status = 'par';
    if (res.move.effect === 'psn30' && rand() < 0.3 && !def.status) def.status = 'psn';
    if (res.move.effect === 'drain50') atk.hp = Math.min(atk.maxHp, atk.hp + ((res.dmg / 2) | 0));
    b._pendingHit = null;
  }
  if (b.foe.hp <= 0) { onFoeFaint(); return; }
  if (b.mine.hp <= 0) { onMineFaint(); return; }
  if (b._afterMiss) { b._afterMiss = false; }
  b.phase = 'anim';
  b.animT = 0;
  nextAnimStep();
}

function onFoeFaint() {
  const b = State.battle;
  b.msg = `${b.foe.name} è esausto!`;
  gainExp(b.mine, b.foe);
  if (b.trainer && b.trainer.remain.length) {
    b.foe = b.trainer.remain.shift();
    b.msg += ` ${b.trainer.name} manda ${b.foe.name}!`;
    b.phase = 'msg';
    b.t = 0;
    AudioSys.cry(b.foe.id);
    return;
  }
  b.result = 'win';
  b.phase = 'msg';
  b.t = 0;
  AudioSys.sfx('win');
}

function onMineFaint() {
  const b = State.battle;
  b.msg = `${b.mine.name} è esausto!`;
  const next = State.player.party.find((m) => m !== b.mine && m.hp > 0);
  if (next) {
    b.mine = next;
    b.msg += ` Avanti, ${next.name}!`;
    b.phase = 'msg';
    b.t = 0;
    return;
  }
  b.result = 'lose';
  b.phase = 'msg';
  b.t = 0;
}

function gainExp(mine, foe) {
  const sp = SPECIES[foe.id];
  const exp = ((sp.exp * foe.lv) / 7) | 0;
  mine.xp += exp;
  const need = expForLevel(sp.grow, mine.lv + 1);
  while (mine.xp >= expForLevel(SPECIES[mine.id].grow, mine.lv + 1) && mine.lv < 100) {
    mine.lv++;
    const s = calcStats(SPECIES[mine.id].base, mine.ivs, mine.evs, mine.lv, mine.nature);
    const diff = s.hp - mine.maxHp;
    mine.stats = s;
    mine.maxHp = s.hp;
    mine.hp = Math.min(mine.maxHp, mine.hp + diff);
    // learn?
    for (const [l, mid] of SPECIES[mine.id].learn) {
      if (l === mine.lv && !mine.moves.find((m) => m.id === mid)) {
        if (mine.moves.length < 4) mine.moves.push({ id: mid, pp: MOVES[mid].pp, maxPp: MOVES[mid].pp });
        else mine.moves[3] = { id: mid, pp: MOVES[mid].pp, maxPp: MOVES[mid].pp };
      }
    }
    // evo
    const evo = SPECIES[mine.id].evo;
    if (evo && mine.lv >= evo.at) {
      mine.id = evo.to;
      mine.name = SPECIES[evo.to].name;
      mine.types = SPECIES[evo.to].types.slice();
      const s2 = calcStats(SPECIES[mine.id].base, mine.ivs, mine.evs, mine.lv, mine.nature);
      mine.stats = s2;
      mine.maxHp = s2.hp;
      mine.hp = s2.hp;
      AudioSys.sfx('evolve');
    }
  }
}

function applyEndTurn(mon) {
  if (mon.status === 'psn') mon.hp = Math.max(0, mon.hp - Math.max(1, (mon.maxHp / 8) | 0));
  if (mon.status === 'brn') mon.hp = Math.max(0, mon.hp - Math.max(1, (mon.maxHp / 16) | 0));
}

function tryFlee() {
  const b = State.battle;
  if (!b.wild) {
    b.msg = 'Non puoi fuggire da un allenatore!';
    b.phase = 'msg';
    b.t = 0;
    return;
  }
  const chance = clamp(0.3 + (b.mine.stats.spe - b.foe.stats.spe) / 200, 0.2, 0.95);
  if (rand() < chance) {
    b.msg = 'Scampato pericolo!';
    b.result = 'flee';
  } else {
    b.msg = 'Non si può fuggire!';
    // foe attacks
    b._queue = [{ who: 'f', move: chooseAIMove(b.foe, b.mine, 0) }];
    b.phase = 'anim';
    b.animT = 0;
    nextAnimStep();
    return;
  }
  b.phase = 'msg';
  b.t = 0;
}

function tryCatch() {
  const b = State.battle;
  if (!b.wild) {
    b.msg = 'Il allenatore ha bloccato la Ball!';
    b.phase = 'msg';
    b.t = 0;
    return;
  }
  const ball = State.player.bag.balls.find((x) => x.n > 0);
  if (!ball) {
    b.msg = 'Non hai Ball!';
    b.phase = 'msg';
    b.t = 0;
    return;
  }
  ball.n--;
  const rate = SPECIES[b.foe.id].catch;
  const ballM = ITEMS[ball.id].ball || 1;
  const statusM = b.foe.status === 'slp' || b.foe.status === 'frz' ? 2 : b.foe.status ? 1.5 : 1;
  const a = ((((3 * b.foe.maxHp - 2 * b.foe.hp) * rate * ballM * statusM) / (3 * b.foe.maxHp)) | 0);
  let caught = a >= 255;
  let shakes = 4;
  if (!caught) {
    const bb = (1048560 / Math.sqrt(Math.sqrt(16711680 / Math.max(1, a)))) | 0;
    shakes = 0;
    for (let i = 0; i < 4; i++) {
      if ((rand() * 65536) | 0 < bb) shakes++;
      else break;
    }
    caught = shakes === 4;
  }
  AudioSys.sfx('ball');
  if (caught) {
    b.msg = `Preso! ${b.foe.name} è stato catturato!`;
    if (State.player.party.length < 6) State.player.party.push(b.foe);
    flag('caught_' + b.foe.id, true);
    b.result = 'catch';
    if (navigator.vibrate && State.options.haptics) navigator.vibrate([14, 40, 14, 40, 28]);
  } else {
    b.msg = `La Ball si è aperta dopo ${shakes} scuotiment${shakes === 1 ? 'o' : 'i'}!`;
    b._queue = [{ who: 'f', move: chooseAIMove(b.foe, b.mine, 0) }];
    b.phase = 'anim';
    b.animT = 0;
    nextAnimStep();
    return;
  }
  b.phase = 'msg';
  b.t = 0;
}

function healPartyPartial() {
  for (const m of State.player.party) {
    m.hp = m.maxHp;
    m.status = null;
    for (const mv of m.moves) mv.pp = mv.maxPp;
  }
}

function healParty() {
  healPartyPartial();
  AudioSys.sfx('heal');
}
