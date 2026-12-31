import assert from 'node:assert/strict'; import test from 'node:test';
import { aRevoir, appliquerTri, remettre, creerProjetPergola, pergolaAFaire, NOTE_PERGOLA } from '../lib/tri.js';
const J = '2026-12-31';
const etat = () => ({ triFini:'2026-12-30',
  zones:[{ id:'zp', name:'Potager', parentZoneId:'zj' }, { id:'zj', name:'Jardin', parentZoneId:null }],
  plants:[{ id:'t', name:'Plants de tomates', zoneId:'zc' }, { id:'b', name:'Bac en bois', zoneId:'zp' }, { id:'l', name:'Lavande', zoneId:'zj' }, { id:'p', name:'Pergola', zoneId:'zj', notes:'' }],
  tasks:[{ id:'v', title:'Tonte', dueDate:'2026-08-01' }, { id:'n', title:'Poubelles', dueDate:J }, { id:'c', title:'Réparer la canisse de la pergola', dueDate:J }],
  recurringTasks:[{ id:'r', title:'Arroser les tomates' }], events:[{ id:'e', title:'Déchetterie', start:'2026-08-02' }],
  polls:[{ id:'s', question:'Qui arrose jeudi ?', deadline:'2026-08-01' }],
  unavailabilities:[{ id:'g', label:'Google', end:'2026-08-01', fromGoogle:true }, { id:'f', label:'Vacances', end:'2027-01-02' }],
  news:[{ id:'i', text:'Anniversaire', date:'2026-08-01' }], observations:[], projects:[], documents:[{ id:'d', name:'Bail', file:null }],
});
const cles = (s) => Object.fromEntries(aRevoir(s, J).map(x=>[x.cle, x.retirer]));
test('repère le potager, le passé et les doutes, laisse le reste', () => {
  assert.deepEqual(cles(etat()), { 'objet:t':true, 'objet:b':true, 'tache:v':false, 'tache:c':true, 'recurrente:r':true, 'rdv:e':true, 'sondage:s':true, 'info:i':true, 'zone:zp':true, 'document:d':false });
});
test('un lieu qui en contient d\'autres n\'est jamais proposé', () => { const s = etat(); s.zones.push({ id:'x', name:'Serre', parentZoneId:'zp' }); assert.equal(cles(s)['zone:zp'], undefined); });
test('retirer archive, garder ne repropose pas, remettre rend tout', () => {
  const s = etat(), avant = structuredClone(s.plants[0]); appliquerTri(s, { 'objet:t':true, 'zone:zp':true, 'objet:b':false, 'objet:absent':true }, J);
  assert.equal(s.plants.some(p=>p.id==='t'), false); assert.equal(s.plants.find(p=>p.id==='b').zoneId, 'zj'); assert.equal(s.archive.length, 2); assert.equal(cles(s)['objet:b'], undefined);
  remettre(s, 'objet:t'); assert.deepEqual(s.plants.find(p=>p.id==='t'), avant); assert.equal(s.archive.length, 1); assert.equal(cles(s)['objet:t'], undefined);
});
test('le projet pergola se crée une seule fois', () => { const s = etat(); creerProjetPergola(s, 'a', J); creerProjetPergola(s, 'b', J); assert.equal(s.projects.length, 1); assert.equal(pergolaAFaire(s), false); assert.equal(s.plants.find(p=>p.id==='p').notes, NOTE_PERGOLA); assert.equal(cles(s)['projet:a'], undefined); });
test('premier tri : toutes les tâches passent en revue, une seule fois', () => {
  const s = { ...etat(), triFini:undefined }; s.recurringTasks.push({ id:'m', title:'Ménage' }); const c = cles(s); assert.equal(c['tache:n'], false); assert.equal(c['recurrente:m'], false);
  appliquerTri(s, c, J); assert.equal(s.triFini, J); s.tasks.push({ id:'neuve', title:'Vitres', dueDate:J }); assert.deepEqual(aRevoir(s, J), []);
});
