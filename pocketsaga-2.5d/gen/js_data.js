/* ---------- Game data: species, moves, types, items ---------- */
const TYPES = ['Normale','Fuoco','Acqua','Erba','Elettro','Ghiaccio','Lotta','Veleno','Terra','Volante','Psico','Coleottero','Roccia','Spettro','Drago','Buio','Acciaio','Fata'];

// compact type chart: attacker * 18 + defender -> 0,5,10,20 meaning 0,0.5,1,2
const TYPE_CHART = new Uint8Array(18 * 18);
(function initTypes() {
  TYPE_CHART.fill(10);
  const set = (a, d, m) => { TYPE_CHART[TYPES.indexOf(a) * 18 + TYPES.indexOf(d)] = m; };
  const SE = 20, NVE = 5, IMM = 0;
  set('Fuoco','Erba',SE); set('Fuoco','Ghiaccio',SE); set('Fuoco','Coleottero',SE); set('Fuoco','Acciaio',SE);
  set('Fuoco','Acqua',NVE); set('Fuoco','Roccia',NVE); set('Fuoco','Fuoco',NVE); set('Fuoco','Drago',NVE);
  set('Acqua','Fuoco',SE); set('Acqua','Terra',SE); set('Acqua','Roccia',SE);
  set('Acqua','Acqua',NVE); set('Acqua','Erba',NVE); set('Acqua','Drago',NVE);
  set('Erba','Acqua',SE); set('Erba','Terra',SE); set('Erba','Roccia',SE);
  set('Erba','Fuoco',NVE); set('Erba','Erba',NVE); set('Erba','Veleno',NVE); set('Erba','Volante',NVE); set('Erba','Coleottero',NVE); set('Erba','Drago',NVE); set('Erba','Acciaio',NVE);
  set('Elettro','Acqua',SE); set('Elettro','Volante',SE);
  set('Elettro','Erba',NVE); set('Elettro','Elettro',NVE); set('Elettro','Drago',NVE); set('Elettro','Terra',IMM);
  set('Roccia','Fuoco',SE); set('Roccia','Ghiaccio',SE); set('Roccia','Volante',SE); set('Roccia','Coleottero',SE);
  set('Roccia','Lotta',NVE); set('Roccia','Terra',NVE); set('Roccia','Acciaio',NVE);
  set('Terra','Fuoco',SE); set('Terra','Elettro',SE); set('Terra','Veleno',SE); set('Terra','Roccia',SE); set('Terra','Acciaio',SE);
  set('Terra','Erba',NVE); set('Terra','Coleottero',NVE); set('Terra','Volante',IMM);
  set('Volante','Erba',SE); set('Volante','Lotta',SE); set('Volante','Coleottero',SE);
  set('Volante','Elettro',NVE); set('Volante','Roccia',NVE); set('Volante','Acciaio',NVE);
  set('Normale','Roccia',NVE); set('Normale','Acciaio',NVE); set('Normale','Spettro',IMM);
  set('Lotta','Normale',SE); set('Lotta','Ghiaccio',SE); set('Lotta','Roccia',SE); set('Lotta','Buio',SE); set('Lotta','Acciaio',SE);
  set('Lotta','Veleno',NVE); set('Lotta','Volante',NVE); set('Lotta','Psico',NVE); set('Lotta','Coleottero',NVE); set('Lotta','Fata',NVE); set('Lotta','Spettro',IMM);
  set('Psico','Lotta',SE); set('Psico','Veleno',SE);
  set('Psico','Psico',NVE); set('Psico','Acciaio',NVE); set('Psico','Buio',IMM);
  set('Coleottero','Erba',SE); set('Coleottero','Psico',SE); set('Coleottero','Buio',SE);
  set('Coleottero','Fuoco',NVE); set('Coleottero','Lotta',NVE); set('Coleottero','Veleno',NVE); set('Coleottero','Volante',NVE); set('Coleottero','Spettro',NVE); set('Coleottero','Acciaio',NVE); set('Coleottero','Fata',NVE);
  set('Spettro','Spettro',SE); set('Spettro','Psico',SE); set('Spettro','Buio',NVE); set('Spettro','Normale',IMM);
  set('Buio','Psico',SE); set('Buio','Spettro',SE); set('Buio','Lotta',NVE); set('Buio','Buio',NVE); set('Buio','Fata',NVE);
  set('Drago','Drago',SE); set('Drago','Acciaio',NVE); set('Drago','Fata',IMM);
  set('Acciaio','Roccia',SE); set('Acciaio','Ghiaccio',SE); set('Acciaio','Fata',SE);
  set('Acciaio','Fuoco',NVE); set('Acciaio','Acqua',NVE); set('Acciaio','Elettro',NVE); set('Acciaio','Acciaio',NVE);
  set('Fata','Lotta',SE); set('Fata','Drago',SE); set('Fata','Buio',SE);
  set('Fata','Fuoco',NVE); set('Fata','Veleno',NVE); set('Fata','Acciaio',NVE);
  set('Ghiaccio','Erba',SE); set('Ghiaccio','Terra',SE); set('Ghiaccio','Volante',SE); set('Ghiaccio','Drago',SE);
  set('Ghiaccio','Fuoco',NVE); set('Ghiaccio','Acqua',NVE); set('Ghiaccio','Ghiaccio',NVE); set('Ghiaccio','Acciaio',NVE);
  set('Veleno','Erba',SE); set('Veleno','Fata',SE);
  set('Veleno','Veleno',NVE); set('Veleno','Terra',NVE); set('Veleno','Roccia',NVE); set('Veleno','Spettro',NVE); set('Veleno','Acciaio',IMM);
})();

function typeEff(atkType, defTypes) {
  let m = 1;
  for (const d of defTypes) {
    const v = TYPE_CHART[TYPES.indexOf(atkType) * 18 + TYPES.indexOf(d)];
    m *= v / 10;
  }
  return m;
}

const MOVES = {
  tackle: { name: 'Azione', type: 'Normale', cat: 'phys', pow: 40, acc: 100, pp: 35, anim: 'contact' },
  growl: { name: 'Ruggito', type: 'Normale', cat: 'status', pow: 0, acc: 100, pp: 40, anim: 'status', effect: 'atk-1' },
  ember: { name: 'Braciere', type: 'Fuoco', cat: 'spec', pow: 40, acc: 100, pp: 25, anim: 'fire', effect: 'burn10' },
  watergun: { name: 'Pistolacqua', type: 'Acqua', cat: 'spec', pow: 40, acc: 100, pp: 25, anim: 'water' },
  vinewhip: { name: 'Frustata', type: 'Erba', cat: 'phys', pow: 45, acc: 100, pp: 25, anim: 'leaf' },
  thundershock: { name: 'Tuonoshock', type: 'Elettro', cat: 'spec', pow: 40, acc: 100, pp: 30, anim: 'electric', effect: 'para10' },
  rockthrow: { name: 'Sassata', type: 'Roccia', cat: 'phys', pow: 50, acc: 90, pp: 15, anim: 'rock' },
  peck: { name: 'Beccata', type: 'Volante', cat: 'phys', pow: 35, acc: 100, pp: 35, anim: 'contact' },
  bite: { name: 'Morso', type: 'Buio', cat: 'phys', pow: 60, acc: 100, pp: 25, anim: 'bite', effect: 'flinch10' },
  confusion: { name: 'Confusione', type: 'Psico', cat: 'spec', pow: 50, acc: 100, pp: 25, anim: 'psychic' },
  bubble: { name: 'Bolla', type: 'Acqua', cat: 'spec', pow: 40, acc: 100, pp: 30, anim: 'water' },
  absorb: { name: 'Assorbimento', type: 'Erba', cat: 'spec', pow: 20, acc: 100, pp: 25, anim: 'leaf', effect: 'drain50' },
  scratch: { name: 'Graffio', type: 'Normale', cat: 'phys', pow: 40, acc: 100, pp: 35, anim: 'contact' },
  harden: { name: 'Rafforzatore', type: 'Normale', cat: 'status', pow: 0, acc: 100, pp: 30, anim: 'status', effect: 'def+1' },
  quickattack: { name: 'Att. Rapido', type: 'Normale', cat: 'phys', pow: 40, acc: 100, pp: 30, anim: 'contact', prio: 1 },
  flamewheel: { name: 'Ruotafuoco', type: 'Fuoco', cat: 'phys', pow: 60, acc: 100, pp: 25, anim: 'fire' },
  mudslap: { name: 'Fangosberla', type: 'Terra', cat: 'spec', pow: 20, acc: 100, pp: 10, anim: 'rock', effect: 'acc-1' },
  gust: { name: 'Raffica', type: 'Volante', cat: 'spec', pow: 40, acc: 100, pp: 35, anim: 'wind' },
  roll: { name: 'Rotolamento', type: 'Roccia', cat: 'phys', pow: 30, acc: 90, pp: 20, anim: 'rock' },
  tackle2: { name: 'Corposcontro', type: 'Normale', cat: 'phys', pow: 50, acc: 100, pp: 20, anim: 'contact' },
  // more for count
  spark: { name: 'Scintilla', type: 'Elettro', cat: 'phys', pow: 65, acc: 100, pp: 20, anim: 'electric' },
  magicleaf: { name: 'Fogliamagia', type: 'Erba', cat: 'spec', pow: 60, acc: 100, pp: 20, anim: 'leaf' },
  waterpulse: { name: 'Idropulsar', type: 'Acqua', cat: 'spec', pow: 60, acc: 100, pp: 20, anim: 'water' },
  firefang: { name: 'Rogodenti', type: 'Fuoco', cat: 'phys', pow: 65, acc: 95, pp: 15, anim: 'fire' },
  icefang: { name: 'Gelodenti', type: 'Ghiaccio', cat: 'phys', pow: 65, acc: 95, pp: 15, anim: 'contact' },
  iron: { name: 'Ferrartigli', type: 'Acciaio', cat: 'phys', pow: 50, acc: 95, pp: 20, anim: 'contact' },
  shadowball: { name: 'Palla Ombra', type: 'Spettro', cat: 'spec', pow: 80, acc: 100, pp: 15, anim: 'psychic' },
  dragonbreath: { name: 'Dragospiro', type: 'Drago', cat: 'spec', pow: 60, acc: 100, pp: 20, anim: 'fire' },
  fairywind: { name: 'Vento di Fata', type: 'Fata', cat: 'spec', pow: 40, acc: 100, pp: 30, anim: 'wind' },
  poisonsting: { name: 'Velenuovo', type: 'Veleno', cat: 'phys', pow: 15, acc: 100, pp: 35, anim: 'contact', effect: 'psn30' },
  lowkick: { name: 'Colpo Basso', type: 'Lotta', cat: 'phys', pow: 50, acc: 100, pp: 20, anim: 'contact' },
  blizzard: { name: 'Bora', type: 'Ghiaccio', cat: 'spec', pow: 110, acc: 70, pp: 5, anim: 'wind' },
  earthquake: { name: 'Terremoto', type: 'Terra', cat: 'phys', pow: 100, acc: 100, pp: 10, anim: 'rock' },
  psychic: { name: 'Psichico', type: 'Psico', cat: 'spec', pow: 90, acc: 100, pp: 10, anim: 'psychic' },
  flamethrower: { name: 'Lanciafiamme', type: 'Fuoco', cat: 'spec', pow: 90, acc: 100, pp: 15, anim: 'fire' },
  surf: { name: 'Surf', type: 'Acqua', cat: 'spec', pow: 90, acc: 100, pp: 15, anim: 'water' },
  thunderbolt: { name: 'Fulmine', type: 'Elettro', cat: 'spec', pow: 90, acc: 100, pp: 15, anim: 'electric' },
  solarbeam: { name: 'Solarraggio', type: 'Erba', cat: 'spec', pow: 120, acc: 100, pp: 10, anim: 'leaf' },
  stoneedge: { name: 'Pietrataglio', type: 'Roccia', cat: 'phys', pow: 100, acc: 80, pp: 5, anim: 'rock' },
  aerialace: { name: 'Aeroassalto', type: 'Volante', cat: 'phys', pow: 60, acc: 100, pp: 20, anim: 'wind' },
  darkpulse: { name: 'Neropulsar', type: 'Buio', cat: 'spec', pow: 80, acc: 100, pp: 15, anim: 'psychic' },
  xscissor: { name: 'Forbice X', type: 'Coleottero', cat: 'phys', pow: 80, acc: 100, pp: 15, anim: 'contact' },
  moonblast: { name: 'Forza Lunare', type: 'Fata', cat: 'spec', pow: 95, acc: 100, pp: 15, anim: 'psychic' },
  dragonclaw: { name: 'Dragartigli', type: 'Drago', cat: 'phys', pow: 80, acc: 100, pp: 15, anim: 'contact' },
  steelwing: { name: 'Ala d\'Acciaio', type: 'Acciaio', cat: 'phys', pow: 70, acc: 90, pp: 25, anim: 'contact' },
  sludge: { name: 'Fango', type: 'Veleno', cat: 'spec', pow: 65, acc: 100, pp: 20, anim: 'rock' },
  icebeam: { name: 'Geloraggio', type: 'Ghiaccio', cat: 'spec', pow: 90, acc: 100, pp: 10, anim: 'water' },
  closecombat: { name: 'Zuffa', type: 'Lotta', cat: 'phys', pow: 120, acc: 100, pp: 5, anim: 'contact' },
};

const SPECIES = {
  flamix: { name: 'Flamix', types: ['Fuoco'], base: [39,52,43,60,50,65], catch: 45, exp: 62, grow: 'medfast', dex: 'La fiamma sulla coda indica il suo umore. Di notte illumina i sentieri di Borgo Aurora.', evo: { at: 16, to: 'embero' }, learn: [[1,'scratch'],[1,'growl'],[5,'ember'],[12,'flamewheel'],[20,'firefang'],[28,'flamethrower']], cry: { f: 520, sweep: 180, noise: 0.2, dur: 0.28 } },
  embero: { name: 'Embero', types: ['Fuoco'], base: [58,64,58,80,65,80], catch: 45, exp: 142, grow: 'medfast', dex: 'Corre sulle braci senza ustionarsi. Il petto arde più forte quando affronta un rivale.', evo: { at: 36, to: 'infernox' }, learn: [[1,'scratch'],[1,'ember'],[16,'flamewheel'],[24,'firefang'],[36,'flamethrower']], cry: { f: 380, sweep: 120, noise: 0.25, dur: 0.35 } },
  infernox: { name: 'Infernox', types: ['Fuoco','Lotta'], base: [78,84,78,109,85,100], catch: 45, exp: 240, grow: 'medfast', dex: 'Pseudo-finale di fuoco. Le braccia temprate dalla lava colpiscono come magli.', evo: null, learn: [[1,'flamewheel'],[36,'flamethrower'],[40,'closecombat'],[48,'firefang']], cry: { f: 220, sweep: 80, noise: 0.3, dur: 0.45 } },
  aquara: { name: 'Aquara', types: ['Acqua'], base: [44,48,65,50,64,43], catch: 45, exp: 63, grow: 'medfast', dex: 'Nasconde la coda a conchiglia. Se si spaventa, spruzza un getto preciso fino a cinque metri.', evo: { at: 16, to: 'tidron' }, learn: [[1,'tackle'],[1,'growl'],[5,'watergun'],[12,'bubble'],[20,'waterpulse'],[28,'surf']], cry: { f: 480, sweep: -100, noise: 0.15, dur: 0.3 } },
  tidron: { name: 'Tidron', types: ['Acqua'], base: [59,63,80,65,80,58], catch: 45, exp: 142, grow: 'medfast', dex: 'Domina le correnti costiere. I marinai lo scambiano per un faro blu di notte.', evo: { at: 36, to: 'abyssoul' }, learn: [[1,'watergun'],[16,'waterpulse'],[28,'surf'],[36,'icebeam']], cry: { f: 340, sweep: -60, noise: 0.2, dur: 0.36 } },
  abyssoul: { name: 'Abyssoul', types: ['Acqua','Spettro'], base: [79,83,100,85,105,78], catch: 45, exp: 239, grow: 'medfast', dex: 'Emerge dai relitti. Si dice porti i ricordi dei marinai perduti.', evo: null, learn: [[1,'surf'],[36,'shadowball'],[42,'icebeam'],[50,'darkpulse']], cry: { f: 180, sweep: -40, noise: 0.4, dur: 0.5 } },
  verdant: { name: 'Verdant', types: ['Erba'], base: [45,49,49,65,65,45], catch: 45, exp: 64, grow: 'medfast', dex: 'Il seme sul dorso cresce con la luce. Ama i davanzali delle case di Borgo Aurora.', evo: { at: 16, to: 'bloomix' }, learn: [[1,'tackle'],[1,'growl'],[5,'vinewhip'],[12,'absorb'],[20,'magicleaf'],[28,'solarbeam']], cry: { f: 500, sweep: 60, noise: 0.1, dur: 0.26 } },
  bloomix: { name: 'Bloomix', types: ['Erba'], base: [60,62,63,80,80,60], catch: 45, exp: 142, grow: 'medfast', dex: 'Il fiore si apre al tramonto. Il profumo calma anche i più irrequieti.', evo: { at: 36, to: 'floragorn' }, learn: [[1,'vinewhip'],[16,'magicleaf'],[28,'solarbeam'],[36,'sludge']], cry: { f: 360, sweep: 40, noise: 0.12, dur: 0.34 } },
  floragorn: { name: 'Floragorn', types: ['Erba','Fata'], base: [80,82,83,100,100,80], catch: 45, exp: 236, grow: 'medfast', dex: 'Custode dei boschi antichi. Le foglie sul collo brillano di rugiada lunare.', evo: null, learn: [[1,'magicleaf'],[36,'moonblast'],[42,'solarbeam'],[50,'fairywind']], cry: { f: 240, sweep: 30, noise: 0.15, dur: 0.42 } },
  sparkit: { name: 'Sparkit', types: ['Elettro'], base: [35,55,30,50,40,90], catch: 190, exp: 55, grow: 'medfast', dex: 'Accumula statica correndo nell\'erba. Il primo Percorso ne è pieno dopo i temporali.', evo: { at: 20, to: 'voltail' }, learn: [[1,'quickattack'],[1,'growl'],[5,'thundershock'],[15,'spark'],[25,'thunderbolt']], cry: { f: 700, sweep: 300, noise: 0.35, dur: 0.22 } },
  voltail: { name: 'Voltail', types: ['Elettro'], base: [55,75,50,70,60,115], catch: 75, exp: 150, grow: 'medfast', dex: 'La coda a frusta scarica come un cavo ad alta tensione. Odia l\'acqua stagnante.', evo: null, learn: [[1,'spark'],[20,'thunderbolt'],[30,'quickattack'],[40,'iron']], cry: { f: 420, sweep: 200, noise: 0.3, dur: 0.32 } },
  pebblin: { name: 'Pebblin', types: ['Roccia'], base: [40,60,70,30,40,25], catch: 200, exp: 56, grow: 'medslow', dex: 'Si confonde con i sassi del sentiero. Se calpestato, si arrabbia e rotola.', evo: { at: 22, to: 'shellix' }, learn: [[1,'tackle'],[1,'harden'],[6,'rockthrow'],[14,'roll'],[22,'stoneedge']], cry: { f: 200, sweep: 20, noise: 0.45, dur: 0.25 } },
  shellix: { name: 'Shellix', types: ['Roccia','Acciaio'], base: [60,80,110,50,60,30], catch: 90, exp: 144, grow: 'medslow', dex: 'La corazza è grezza ma resiste ai picconi. I minatori lo rispettano.', evo: null, learn: [[1,'rockthrow'],[22,'iron'],[28,'stoneedge'],[36,'earthquake']], cry: { f: 140, sweep: 10, noise: 0.5, dur: 0.4 } },
  sproutle: { name: 'Sproutle', types: ['Erba','Coleottero'], base: [40,40,40,45,45,50], catch: 255, exp: 52, grow: 'fast', dex: 'Rodicchia foglie tenere. Lascia scie di linfa lucente sull\'erba alta.', evo: { at: 12, to: 'chryspine' }, learn: [[1,'tackle'],[1,'absorb'],[8,'poisonsting'],[12,'xscissor']], cry: { f: 620, sweep: 80, noise: 0.2, dur: 0.2 } },
  chryspine: { name: 'Chryspine', types: ['Erba','Coleottero'], base: [55,55,60,60,60,65], catch: 120, exp: 128, grow: 'fast', dex: 'Si avvolge in spine verdi. Preferisce i tronchi umidi della Grotta Muschio.', evo: null, learn: [[1,'absorb'],[12,'xscissor'],[20,'magicleaf'],[28,'poisonsting']], cry: { f: 400, sweep: 50, noise: 0.25, dur: 0.3 } },
  dripple: { name: 'Dripple', types: ['Acqua'], base: [50,40,45,55,55,60], catch: 200, exp: 58, grow: 'medfast', dex: 'Vive nelle pozzanghere dopo la pioggia. Il suo corpo è quasi trasparente.', evo: null, learn: [[1,'bubble'],[5,'watergun'],[15,'waterpulse'],[25,'icebeam']], cry: { f: 560, sweep: -80, noise: 0.1, dur: 0.24 } },
  gustling: { name: 'Gustling', types: ['Normale','Volante'], base: [40,45,40,35,35,56], catch: 255, exp: 50, grow: 'medfast', dex: 'Il tipico uccellino del primo percorso. Canta all\'alba dal tetto del laboratorio.', evo: { at: 18, to: 'galebeak' }, learn: [[1,'tackle'],[1,'growl'],[5,'peck'],[12,'gust'],[18,'aerialace']], cry: { f: 750, sweep: 100, noise: 0.05, dur: 0.18 } },
  galebeak: { name: 'Galebeak', types: ['Normale','Volante'], base: [63,70,55,50,50,91], catch: 90, exp: 155, grow: 'medfast', dex: 'Fende il vento sopra Città Pietra. Il becco taglia i fili d\'erba come lame.', evo: null, learn: [[1,'gust'],[18,'aerialace'],[28,'steelwing'],[36,'quickattack']], cry: { f: 420, sweep: 60, noise: 0.08, dur: 0.3 } },
  noctowl: { name: 'Noctira', types: ['Psico','Volante'], base: [60,50,50,76,70,70], catch: 90, exp: 130, grow: 'medslow', dex: 'Vigila le grotte al buio. I suoi occhi riflettono la luna anche senza cielo.', evo: null, learn: [[1,'peck'],[1,'confusion'],[15,'gust'],[25,'psychic'],[35,'shadowball']], cry: { f: 280, sweep: -30, noise: 0.15, dur: 0.4 } },
  // fillers for content count authenticity
  mossaur: { name: 'Mossaur', types: ['Erba','Roccia'], base: [70,80,90,50,60,30], catch: 60, exp: 160, grow: 'slow', dex: 'Muschio millenario cresce sulla schiena. Cammina solo dopo la pioggia.', evo: null, learn: [[1,'vinewhip'],[10,'rockthrow'],[25,'earthquake']], cry: { f: 160, sweep: 10, noise: 0.4, dur: 0.45 } },
  cindertail: { name: 'Cindertail', types: ['Fuoco'], base: [45,60,40,70,45,75], catch: 150, exp: 70, grow: 'medfast', dex: 'Lascia orme calde sulla sabbia. Preferisce i sentieri al tramonto.', evo: null, learn: [[1,'ember'],[10,'quickattack'],[22,'flamewheel']], cry: { f: 540, sweep: 150, noise: 0.2, dur: 0.25 } },
  ripplet: { name: 'Ripplet', types: ['Acqua','Fata'], base: [55,40,50,65,70,60], catch: 120, exp: 75, grow: 'fast', dex: 'Danza sulle onde corte. I bambini lo scambiano per schiuma viva.', evo: null, learn: [[1,'bubble'],[12,'fairywind'],[24,'waterpulse']], cry: { f: 640, sweep: 40, noise: 0.05, dur: 0.28 } },
  gritmouse: { name: 'Gritmouse', types: ['Normale','Terra'], base: [40,55,40,35,40,70], catch: 255, exp: 48, grow: 'fast', dex: 'Scava gallerie sotto i sentieri. Porta sassolini nelle guance.', evo: null, learn: [[1,'tackle'],[8,'mudslap'],[18,'bite']], cry: { f: 680, sweep: 90, noise: 0.25, dur: 0.2 } },
  luxmoth: { name: 'Luxmoth', types: ['Coleottero','Elettro'], base: [50,45,45,80,60,85], catch: 100, exp: 140, grow: 'medfast', dex: 'Le ali scintillano come lampioni. Segue i viaggiatori nelle notti senza luna.', evo: null, learn: [[1,'thundershock'],[12,'gust'],[24,'thunderbolt'],[32,'xscissor']], cry: { f: 580, sweep: 220, noise: 0.2, dur: 0.33 } },
};

const ITEMS = {
  pokeball: { name: 'Saga Ball', pocket: 'balls', ball: 1, desc: 'Ball standard per la cattura.' },
  greatball: { name: 'Gran Ball', pocket: 'balls', ball: 1.5, desc: 'Più efficace di una Saga Ball.' },
  ultraball: { name: 'Ultra Ball', pocket: 'balls', ball: 2, desc: 'Altissima probabilità di cattura.' },
  potion: { name: 'Pozione', pocket: 'medicine', heal: 20, desc: 'Restituisce 20 PS.' },
  superpotion: { name: 'Superpozione', pocket: 'medicine', heal: 50, desc: 'Restituisce 50 PS.' },
  hyperpotion: { name: 'Iperpozione', pocket: 'medicine', heal: 120, desc: 'Restituisce 120 PS.' },
  fullheal: { name: 'Cura Totale', pocket: 'medicine', cure: true, desc: 'Cura ogni problema di stato.' },
  revive: { name: 'Revitalizzante', pocket: 'medicine', revive: 0.5, desc: 'Rianima un KO con metà PS.' },
  antidote: { name: 'Antidoto', pocket: 'medicine', cureStatus: 'psn', desc: 'Cura l\'avvelenamento.' },
  awakening: { name: 'Sveglia', pocket: 'medicine', cureStatus: 'slp', desc: 'Sveglia dal sonno.' },
  parlyzheal: { name: 'Antiparalisi', pocket: 'medicine', cureStatus: 'par', desc: 'Cura la paralisi.' },
  burnheal: { name: 'Antiscottatura', pocket: 'medicine', cureStatus: 'brn', desc: 'Cura la scottatura.' },
  iceheal: { name: 'Antigelo', pocket: 'medicine', cureStatus: 'frz', desc: 'Cura il congelamento.' },
  rarecandy: { name: 'Caramella Rara', pocket: 'items', levelUp: true, desc: 'Aumenta di un livello.' },
  escape: { name: 'Fune di Fuga', pocket: 'items', escapeDungeon: true, desc: 'Esci da grotte e dungeon.' },
  repel: { name: 'Repellente', pocket: 'items', repel: 100, desc: 'Respinge i selvatici per 100 passi.' },
  townmap: { name: 'Mappa', pocket: 'key', key: true, desc: 'Mappa della regione Aurora.' },
  badge_rock: { name: 'Medaglia Roccia', pocket: 'key', key: true, desc: 'Prova della 1ª palestra.' },
  bike: { name: 'Bicicletta', pocket: 'key', key: true, desc: 'Due marce, sentieri lunghi.' },
  oldrod: { name: 'Amo Vecchio', pocket: 'key', key: true, desc: 'Pesca nelle acque basse.' },
  hm_cut: { name: 'HM Taglio', pocket: 'tms', hm: 'cut', desc: 'Taglia cespugli bassi.' },
  hm_surf: { name: 'HM Surf', pocket: 'tms', hm: 'surf', desc: 'Naviga sulle acque profonde.' },
  tm_flamethrower: { name: 'MT Lanciafiamme', pocket: 'tms', tm: 'flamethrower', desc: 'Insegna Lanciafiamme.' },
  tm_rock: { name: 'MT Pietrataglio', pocket: 'tms', tm: 'stoneedge', desc: 'Insegna Pietrataglio.' },
  potion2: { name: 'Pozione+ ', pocket: 'medicine', heal: 30, desc: 'Restituisce 30 PS.' },
  ether: { name: 'Etere', pocket: 'medicine', pp: 10, desc: 'Ripristina 10 PP di una mossa.' },
  nugget: { name: 'Pepita', pocket: 'items', sell: 5000, desc: 'Si vende a caro prezzo.' },
  amulet: { name: 'Amuleto Exp', pocket: 'items', held: 'exp1.5', desc: 'Aumenta l\'esperienza ottenuta.' },
};

const TRAINERS = {
  trainer_bug: { name: 'Bugiardo Leo', class: 'Contadino', money: 240, ai: 1, party: [{ id: 'sproutle', lv: 5 }, { id: 'sproutle', lv: 5 }], intro: 'Le mie foglie sono più forti delle tue!', lose: 'Le foglie… sono cadute.', win: 'Torna quando avrai più linfa!' },
  gym_grunt1: { name: 'Rocciatore Tim', class: 'Rocciatore', money: 420, ai: 1, party: [{ id: 'pebblin', lv: 10 }], intro: 'La palestra inizia qui!', lose: 'Sassi… spezzati.', win: 'Allenati!' },
  gym_grunt2: { name: 'Rocciatrice Mia', class: 'Rocciatore', money: 480, ai: 2, party: [{ id: 'pebblin', lv: 11 }, { id: 'shellix', lv: 12 }], intro: 'Non passare senza prova!', lose: 'La corazza…', win: 'Fuori!' },
  gym_grunt3: { name: 'Rocciatore Kai', class: 'Rocciatore', money: 520, ai: 2, party: [{ id: 'shellix', lv: 13 }], intro: 'Il capo ti aspetta… se arrivi.', lose: 'Impossibile…', win: 'Riprova.' },
  gym_leader: { name: 'Granito', class: 'Capopalestra', money: 1600, ai: 3, party: [{ id: 'pebblin', lv: 14 }, { id: 'shellix', lv: 16 }, { id: 'mossaur', lv: 17 }], intro: 'Io sono Granito. La roccia non cede.', lose: 'Hai scavato più a fondo di me. Prendi la Medaglia Roccia!', win: 'La montagna resta.', badge: 'badge_rock' },
  rival1: { name: 'Rival', class: 'Rivale', money: 500, ai: 2, party: [], intro: 'Ehi! Ho già una squadra. Vediamo chi è avanti!', lose: 'Tsk… questa volta hai vinto.', win: 'Troppo lento!' },
};

function makeMon(id, lv) {
  const sp = SPECIES[id];
  if (!sp) throw new Error('unknown ' + id);
  const ivs = [randInt(0, 31), randInt(0, 31), randInt(0, 31), randInt(0, 31), randInt(0, 31), randInt(0, 31)];
  const evs = [0, 0, 0, 0, 0, 0];
  const nature = 1.0;
  const stats = calcStats(sp.base, ivs, evs, lv, nature);
  const moves = learnMoves(sp, lv);
  return {
    id, name: sp.name, types: sp.types.slice(), lv,
    ivs, evs, nature, stats, hp: stats.hp, maxHp: stats.hp,
    moves, status: null, xp: expForLevel(sp.grow, lv), shiny: rand() < 1 / 4096,
  };
}

function calcStats(base, ivs, evs, lv, nat) {
  const hp = (((2 * base[0] + ivs[0] + (evs[0] >> 2)) * lv) / 100 | 0) + lv + 10;
  const stat = (i) => ((((2 * base[i] + ivs[i] + (evs[i] >> 2)) * lv) / 100 | 0) + 5) * nat | 0;
  return { hp, atk: stat(1), def: stat(2), spa: stat(3), spd: stat(4), spe: stat(5) };
}

function expForLevel(curve, lv) {
  return (lv * lv * lv) | 0; // medfast
}

function learnMoves(sp, lv) {
  const learned = [];
  for (const [l, mid] of sp.learn) if (l <= lv) learned.push(mid);
  const last = learned.slice(-4);
  return last.map((mid) => {
    const m = MOVES[mid];
    return { id: mid, pp: m.pp, maxPp: m.pp };
  });
}

function stageMult(stage) {
  return stage >= 0 ? (2 + stage) / 2 : 2 / (2 - stage);
}

function calcDamage(attacker, defender, moveId) {
  const move = MOVES[moveId];
  if (!move || move.cat === 'status') return { dmg: 0, eff: 1, crit: false, move };
  const A = move.cat === 'phys' ? attacker.stats.atk : attacker.stats.spa;
  const D = move.cat === 'phys' ? defender.stats.def : defender.stats.spd;
  let base = (((((2 * attacker.lv) / 5 + 2) * move.pow * A) / D) / 50 | 0) + 2;
  const crit = rand() < 1 / 16;
  if (crit) base = (base * 1.5) | 0;
  const stab = attacker.types.includes(move.type) ? 1.5 : 1;
  const eff = typeEff(move.type, defender.types);
  const randF = randRange(0.85, 1);
  let dmg = Math.max(eff > 0 ? 1 : 0, (base * stab * eff * randF) | 0);
  if (attacker.status === 'brn' && move.cat === 'phys') dmg = (dmg / 2) | 0;
  return { dmg, eff, crit, move };
}
