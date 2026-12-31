// Ce que la nébuleuse de Camil peut afficher : ses tâches de la maison et les
// contrats qui se terminent. Rien tant que le grand tri n'est pas fini.
const PERSONNE = 'camil', MAX = 10;
const plus = (jour, n)=> { const d = new Date(`${jour}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export function composerResume(state, contrats, base, jour){
  if (!state?.triFini) return { total:0, elements:[] };
  const niveau = (d)=> (d < jour ? 'retard' : 'bientot');
  const l = [
    ...(state.tasks || []).filter(t=> (t.assignee === PERSONNE || (t.additionalAssignees || []).includes(PERSONNE)) && t.dueDate && t.dueDate <= plus(jour, 7)).map(t=>({ id:`jarvis-${t.id}`, titre:String(t.title).slice(0, 120), date:t.dueDate, niveau:niveau(t.dueDate), lien:base })),
    ...contrats.filter(c=> c.echeance && c.echeance >= jour && c.echeance <= plus(jour, 30)).map(c=>({ id:`jarvis-contrat-${c.id}`, titre:`Contrat à revoir : ${c.nom}`, date:c.echeance, niveau:'bientot', lien:base })),
  ].sort((a, b)=> a.date.localeCompare(b.date));
  return { total:l.length, elements:l.slice(0, MAX) };
}
