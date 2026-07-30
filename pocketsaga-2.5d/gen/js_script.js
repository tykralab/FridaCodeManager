/* ---------- Scripts / Dialog ---------- */
const Scripts = {
  mom_home: [
    { speaker: 'Mamma', text: 'Buongiorno, {player}! Il Professor Cedro ti aspetta al laboratorio.' },
    { speaker: 'Mamma', text: 'Esci quando sei pronto. E ricorda: salva spesso!' },
  ],
  mom_talk: [
    { speaker: 'Mamma', text: 'L\'aria di Borgo Aurora è dolce oggi. Vai, vivi la tua storia.' },
  ],
  kid_talk: [
    { speaker: 'Bimbo', text: 'Ho visto una torre lontanissima, nella nebbia! Un giorno ci arriverò.' },
  ],
  prof_town: [
    { speaker: 'Prof. Cedro', text: '{player}! Vieni in laboratorio. Ho tre creature per te.' },
  ],
  prof_lab: () => {
    if (flag('starter_chosen')) {
      return [{ speaker: 'Prof. Cedro', text: 'Come sta la tua creatura? Il Dex crescerà con te.' }];
    }
    return [
      { speaker: 'Prof. Cedro', text: 'Benvenuto nel laboratorio. Davanti a te: Flamix, Aquara e Verdant.' },
      { speaker: 'Prof. Cedro', text: 'Scegli avvicinandoti a una Ball e premendo A. Non esiste scelta sbagliata… solo la tua.' },
    ];
  },
  choose_flamix: () => chooseStarter('flamix'),
  choose_aquara: () => chooseStarter('aquara'),
  choose_verdant: () => chooseStarter('verdant'),
  sign_route1: [{ speaker: null, text: 'Percorso 1 — Verso Città Pietra. Attenzione all\'erba alta.' }],
  city_guide: [
    { speaker: 'Guida', text: 'Città Pietra. La palestra di Granito è lassù, sul basamento.' },
    { speaker: 'Guida', text: 'Curati al Centro Cure prima di sfidarlo. Ha tre sottoposti… e un enigma a quote.' },
  ],
  nurse: [
    { speaker: 'Infermiera', text: 'Benvenuto al Centro Cure. Vuoi che mi occupi della tua squadra?' },
    { speaker: null, text: 'Le tue creature sono in piena forma!', do: () => healParty() },
  ],
  trainer_bug: () => trainerScript('trainer_bug'),
  gym_grunt1: () => trainerScript('gym_grunt1'),
  gym_grunt2: () => trainerScript('gym_grunt2'),
  gym_grunt3: () => trainerScript('gym_grunt3'),
  gym_leader: () => {
    if (flag('badge_rock')) return [{ speaker: 'Granito', text: 'La medaglia ti sta bene. La montagna ricorda i coraggiosi.' }];
    if (!flag('beat_gym_grunt1') || !flag('beat_gym_grunt2') || !flag('beat_gym_grunt3')) {
      return [{ speaker: 'Granito', text: 'Prima affronta i miei sottoposti. La roccia si scala un gradino alla volta.' }];
    }
    return trainerScript('gym_leader');
  },
  rival1: () => trainerScript('rival1'),
};

function chooseStarter(id) {
  if (flag('starter_chosen')) return [{ speaker: null, text: 'Hai già scelto.' }];
  const names = { flamix: 'Flamix', aquara: 'Aquara', verdant: 'Verdant' };
  return [
    { speaker: 'Prof. Cedro', text: `Vuoi ${names[id]}?` },
    {
      speaker: 'Prof. Cedro',
      text: `Allora ${names[id]} è tuo! Cura questa creatura come un amico.`,
      do: () => {
        State.player.party.push(makeMon(id, 5));
        flag('starter_chosen', true);
        State.objective = 'Esplora il Percorso 1 e raggiungi Città Pietra.';
        AudioSys.cry(id);
        AudioSys.sfx('get');
      },
    },
    { speaker: 'Prof. Cedro', text: 'Il tuo rivale è già partito. Il Percorso 1 è a ovest del paese.' },
  ];
}

function trainerScript(id) {
  if (flag('beat_' + id)) {
    const tr = TRAINERS[id];
    return [{ speaker: tr.name, text: tr.win }];
  }
  const tr = TRAINERS[id];
  return [
    { speaker: tr.name, text: tr.intro },
    {
      speaker: null,
      text: '…',
      do: () => {
        State._pendingTrainer = id;
        startTrainerBattle(id);
      },
    },
  ];
}

function runScript(id) {
  let lines = Scripts[id];
  if (typeof lines === 'function') lines = lines();
  if (!lines) return;
  openDialog(lines.map((l) => ({ ...l })));
}

function openDialog(lines) {
  State.dialog = { lines, i: 0, char: 0, ready: false };
  State.mode = 'dialog';
  UI.dirty = true;
  advanceDialogText();
}

function advanceDialogText() {
  const d = State.dialog;
  if (!d) return;
  const line = d.lines[d.i];
  if (!line) { closeDialog(); return; }
  const text = (line.text || '').replaceAll('{player}', State.player.name);
  const speed = [2, 1, 0.5][State.options.textSpeed] || 1;
  d._full = text;
  d.char = 0;
  d.ready = false;
  d.speaker = line.speaker;
  d._accum = 0;
  d._speed = speed;
  if (line.do) line.do();
}

function closeDialog() {
  State.dialog = null;
  if (State.mode === 'dialog') State.mode = 'overworld';
  UI.dirty = true;
}

function dialogUpdate() {
  const d = State.dialog;
  if (!d) return;
  UI.dirty = true;
  if (!d.ready) {
    d._accum = (d._accum || 0) + FIXED_DT * 55 / (d._speed || 1);
    while (d._accum >= 1 && d.char < d._full.length) {
      d._accum--;
      d.char++;
      if (d.char % 2 === 0) AudioSys.sfx('text');
    }
    if (d.char >= d._full.length) d.ready = true;
    if (Input.just('a') || Input.bufferA) {
      Input.bufferA = 0;
      d.char = d._full.length;
      d.ready = true;
    }
    return;
  }
  if (Input.just('a') || Input.bufferA) {
    Input.bufferA = 0;
    d.i++;
    if (d.i >= d.lines.length) closeDialog();
    else advanceDialogText();
  }
}

/* ---------- Intro ---------- */
function startIntro() {
  State.mode = 'intro';
  State.intro = { step: 0, t: 0 };
  openDialog([
    { speaker: null, text: 'Nel continente di Aurora, le creature e gli umani condividono colline, grotte e mari.' },
    { speaker: 'Prof. Cedro', text: 'Io sono Cedro. Studio queste creature… e oggi inizia la tua storia.' },
    { speaker: 'Prof. Cedro', text: 'Come ti chiami?' },
  ]);
  State._naming = true;
}

/* simplified: name stays Alex unless we add a keyboard; offer A to confirm */
function introUpdate() {
  // dialog handles most; after naming flag
  if (State._naming && !State.dialog) {
    State._naming = false;
    openDialog([
      { speaker: 'Prof. Cedro', text: `Perfetto, ${State.player.name}. Ti aspetta una regione intera.` },
      { speaker: 'Prof. Cedro', text: 'La Torre Luce si vede già dal tuo paese. Un giorno la raggiungerai.' },
      {
        speaker: null,
        text: '…',
        do: () => {
          State.mode = 'overworld';
          loadMap('home_int', 4, 6);
          openDialog([{ speaker: 'Mamma', text: `Sveglia, ${State.player.name}! Il Professore ti cerca.` }]);
        },
      },
    ]);
  }
}
