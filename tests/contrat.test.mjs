import assert from 'node:assert/strict'; import test from 'node:test';
import { lireContrat, parMois } from '../lib/contrat.js'; import { composerResume } from '../lib/resume.js';
test('un contrat ne garde que les champs de la maison', () => {
  assert.deepEqual(lireContrat({ type:'eau', nom:'Régie <b>', total:'1 180,5', periodicite:'annuel', echeance:'2027-03-01', part:60, tricount:-3 }), { type:'eau', nom:'Régie b', total:1180.5, periodicite:'annuel', echeance:'2027-03-01', note:'' });
  assert.equal(lireContrat({ type:'__proto__' }), null); assert.equal(lireContrat(null), null); assert.equal(lireContrat({ type:'gaz', total:-1, echeance:'2027-99-99' }).total, null); assert.equal(lireContrat({ type:'gaz', echeance:'2027-99-99' }).echeance, null); assert.equal(parMois({ total:120, periodicite:'annuel' }), 10);
});
const J = '2026-12-31', B = 'https://j.test', tasks = [{ id:'a', title:'Tonte', assignee:'camil', dueDate:'2026-12-20' }, { id:'b', title:'Luc', assignee:'luc', dueDate:J }, { id:'c', title:'À deux', assignee:'luc', additionalAssignees:['camil'], dueDate:'2027-01-05' }, { id:'d', title:'Loin', assignee:'camil', dueDate:'2027-02-05' }];
test('rien ne sort avant la fin du grand tri', () => { for (const s of [null, { tasks }]) assert.deepEqual(composerResume(s, [{ id:'x', nom:'EDF', echeance:'2027-01-10' }], B, J), { total:0, elements:[] }); });
test('ensuite, seulement les tâches de Camil et les contrats proches', () => { const r = composerResume({ triFini:J, tasks }, [{ id:'x', nom:'EDF', echeance:'2027-01-10' }, { id:'y', nom:'Vieux', echeance:'2026-01-10' }], B, J); assert.deepEqual(r.elements.map(e=>[e.titre, e.niveau]), [['Tonte', 'retard'], ['À deux', 'bientot'], ['Contrat à revoir : EDF', 'bientot']]); assert.equal(r.total, 3); });
