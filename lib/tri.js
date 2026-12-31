// Le grand tri : repère ce qui n'est sans doute plus à jour dans les données de
// la maison. Rien n'est effacé : ce qui est retiré va dans state.archive et
// peut être remis. Fonctions pures, testées dans tests/tri.test.mjs.
const LISTES = { objet:'plants', tache:'tasks', recurrente:'recurringTasks', rdv:'events', sondage:'polls', absence:'unavailabilities', info:'news', constat:'observations', projet:'projects', zone:'zones', document:'documents' };
const NOMS = { objet:'Jardin et matériel', tache:'Tâche', recurrente:'Tâche qui revient', rdv:'Rendez-vous', sondage:'Sondage', absence:'Absence', info:'Actualité', constat:'Remarque de JARVIS', projet:'Projet', zone:'Lieu', document:'Document' };

export const PROJET_PERGOLA = 'Protéger la canisse de la pergola de la pluie';
export const NOTE_PERGOLA = 'Canisse réparée en partie. À protéger de la pluie.';

const simple = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const POTAGER = /\b(potagers?|tomates?|courgettes?|salades?|radis|aubergines?|poivrons?|concombres?|haricots?|fraisiers?)\b/;
const PERGOLA = /\b(pergola|canisses?)\b/;
const REPARATION = /\b(repar\w*|chang\w*|remplac\w*|refaire|abime\w*|dechir\w*)\b/;

const titreDe = (genre, x) => x.name || x.title || x.question || x.label || x.text || NOMS[genre];
const jours = (date, jour) => Math.round((new Date(jour) - new Date(date)) / 86400000);

function raison(genre, x, jour, zonesPotager){
  const nom = simple(titreDe(genre, x));
  if (POTAGER.test(nom) || (genre !== 'zone' && zonesPotager.has(x.zoneId))) return { groupe:'potager', detail:'Le potager est terminé', retirer:true };
  if (PERGOLA.test(nom) && REPARATION.test(nom) && !/pluie/.test(nom) && ['tache','projet','constat'].includes(genre)) return { groupe:'pergola', detail:'La canisse est en partie réparée', retirer:true };
  const vieux = (date, limite) => date && jours(date, jour) > limite;
  if (genre === 'rdv' && vieux(x.start, 7)) return { groupe:'date', detail:'Date passée', date:x.start, retirer:true };
  if (genre === 'sondage' && vieux(x.deadline, 0)) return { groupe:'date', detail:'Sondage terminé', date:x.deadline, retirer:true };
  if (genre === 'absence' && !x.fromGoogle && vieux(x.end, 0)) return { groupe:'date', detail:'Absence passée', date:x.end, retirer:true };
  if (genre === 'info' && vieux(x.date, 14)) return { groupe:'date', detail:'Ancienne actualité', date:x.date, retirer:true };
  if (genre === 'tache' && vieux(x.dueDate, 30)) return { groupe:'doute', detail:'Prévue il y a plus d\'un mois', date:x.dueDate, retirer:false };
  if (genre === 'constat' && vieux(x.date, 60)) return { groupe:'doute', detail:'Remarque de plus de deux mois', date:x.date, retirer:false };
  if (genre === 'projet' && x.status === 'suggested' && vieux(x.createdDate, 60)) return { groupe:'doute', detail:'Idée jamais démarrée', date:x.createdDate, retirer:false };
  if (genre === 'document' && !x.file) return { groupe:'doute', detail:'Aucun fichier joint', date:x.date, retirer:false };
  return null;
}

// Liste de ce qui est à revoir. `gardes` : clés déjà gardées par quelqu'un.
export function aRevoir(state, jour){
  const gardes = new Set(state.triGardes || []);
  const zonesPotager = new Set((state.zones || []).filter(z=> POTAGER.test(simple(z.name))).map(z=>z.id));
  const parents = new Set((state.zones || []).map(z=>z.parentZoneId).filter(Boolean));
  return Object.entries(LISTES).flatMap(([genre, liste])=> (state[liste] || []).flatMap(x=>{
    const cle = `${genre}:${x.id}`;
    if (gardes.has(cle) || (genre === 'zone' && parents.has(x.id))) return [];
    const r = raison(genre, x, jour, zonesPotager)
      // Tant que le premier tri n'est pas fait, chaque tâche passe en revue.
      || (!state.triFini && ['tache','recurrente'].includes(genre) ? { groupe:'taches', detail:x.dueDate ? 'Prévue' : 'Revient régulièrement', date:x.dueDate || null, retirer:false } : null);
    return r ? [{ cle, genre, type:NOMS[genre], titre:titreDe(genre, x), date:null, ...r }] : [];
  }));
}

// Applique les choix : { [cle]: true pour retirer, false pour garder }.
export function appliquerTri(state, choix, jour){
  state.archive = state.archive || [];
  state.triGardes = state.triGardes || [];
  state.triFini = state.triFini || jour;
  for (const [cle, retirer] of Object.entries(choix)){
    if (!retirer){ if (!state.triGardes.includes(cle)) state.triGardes.push(cle); continue; }
    const i = cle.indexOf(':'), genre = cle.slice(0, i), liste = state[LISTES[genre]] || [];
    const n = liste.findIndex(x=> x.id === cle.slice(i + 1));
    if (n < 0) continue;
    const [x] = liste.splice(n, 1);
    state.archive.push({ cle, genre, type:NOMS[genre], titre:titreDe(genre, x), le:jour, contenu:x });
    // Un objet gardé ne doit pas pointer vers un lieu retiré.
    if (genre === 'zone') ['plants','recurringTasks','observations'].forEach(l=> (state[l] || []).forEach(y=>{ if (y.zoneId === x.id) y.zoneId = x.parentZoneId || null; }));
  }
}

// Remet un élément retiré ; il est noté « gardé » pour ne pas être reproposé aussitôt.
export function remettre(state, cle){
  const n = (state.archive || []).findIndex(a=> a.cle === cle);
  if (n < 0) return;
  const [a] = state.archive.splice(n, 1);
  state[LISTES[a.genre]].push(a.contenu);
  state.triGardes = [...new Set([...(state.triGardes || []), cle])];
}

export const pergolaAFaire = (state)=> !(state.projects || []).some(p=> p.name === PROJET_PERGOLA) && !(state.triGardes || []).includes('pergola');

export function creerProjetPergola(state, id, jour){
  if (!pergolaAFaire(state)) return;
  state.projects.push({ id, name:PROJET_PERGOLA, status:'active', chat:[], materials:[], createdDate:jour,
    justification:'La canisse a été réparée en partie. Il faut maintenant l\'abriter de la pluie.' });
  (state.plants || []).filter(p=> PERGOLA.test(simple(p.name))).forEach(p=>{
    if (!String(p.notes || '').includes(NOTE_PERGOLA)) p.notes = [p.notes, NOTE_PERGOLA].filter(Boolean).join(' ');
  });
}
