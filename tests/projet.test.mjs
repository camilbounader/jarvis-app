import assert from 'node:assert/strict'; import test from 'node:test';
import { adresseSure, ajouterAuProjet, bilan, duree, lireProjet, memoire, planifier } from '../lib/projet.js';
let n = 0; const uid = () => `i${++n}`;
test('un lien absent du texte collé est écarté, comme une adresse douteuse', () => {
  const src = 'Bâche https://magasin.fr/bache et vis'; const j = { nom:'Abri', achats:[{ nom:'Bâche', prix:30, lien:'https://magasin.fr/bache' }, { nom:'Vis', prix:'5', lien:'https://invente.fr/vis' }, { nom:'' }] };
  const l = lireProjet(j, src); assert.equal(l.achats.length, 2); assert.equal(l.achats[0].lien, 'https://magasin.fr/bache'); assert.equal(l.achats[1].lien, null); assert.equal(l.achats[1].prix, null);
  assert.equal(lireProjet(j, null).achats[1].aVerifier, true); assert.equal(adresseSure('javascript:alert(1)'), null); assert.equal(adresseSure('http://a.fr'), null);
});
test('une réponse vide ou bizarre ne casse rien', () => { for (const j of [null, {}, { etapes:'x', achats:{}, questions:[3] }]) assert.deepEqual(lireProjet(j, ''), { nom:'', resume:'', etapes:[], achats:[], questions:[] }); });
test('reprendre deux fois ne double rien et garde les cases cochées', () => {
  const p = { materials:[{ id:'m', name:'bache', bought:true }] }, lu = lireProjet({ etapes:[{ titre:'Mesurer', minutes:30 }, { titre:'Poser' }], achats:[{ nom:'Bâche', prix:30 }, { nom:'Vis', prix:5.5 }, { nom:'Colle' }] }, '');
  ajouterAuProjet(p, lu, uid); ajouterAuProjet(p, lu, uid); assert.equal(p.steps.length, 2); assert.equal(p.materials.length, 3); assert.equal(p.materials[0].bought, true); assert.equal(p.steps[1].estimated, true);
  assert.deepEqual(bilan(p), { total:35.5, achete:30, sansPrix:1, minutes:90, minutesRestantes:90 });
});
test('planning : samedis, week-ends, étape de plusieurs jours, étape faite ignorée', () => {
  const s = () => [{ minutes:120 }, { minutes:180 }, { minutes:60, done:true, date:'x' }, { minutes:600 }, { minutes:60 }];
  let l = s(); planifier(l, { debut:'2026-12-31', jours:'samedi', heures:4 }); assert.deepEqual(l.map(x=>x.date), ['2027-01-02', '2027-01-09', 'x', '2027-01-16', '2027-01-30']);
  l = s(); planifier(l, { debut:'2026-12-31', jours:'weekend', heures:4 }); assert.deepEqual(l.map(x=>x.date), ['2027-01-02', '2027-01-03', 'x', '2027-01-09', '2027-01-16']);
  l = s(); planifier(l, { debut:'2026-12-31', jours:'tous', heures:10 }); assert.deepEqual(l.map(x=>x.date), ['2026-12-31', '2026-12-31', 'x', '2027-01-01', '2027-01-02']);
});
test('durées et mémoire', () => { assert.equal(duree(45), '45 min'); assert.equal(duree(125), '2 h 05'); assert.equal(duree(120), '2 h');
  const c = [{ role:'assistant', text:'Bonjour' }, { role:'user', text:'La terrasse ?' }, { role:'assistant', text:'x', isError:true }, { role:'assistant', text:'Oui' }, { role:'user', text:'Et là ?' }]; assert.deepEqual(memoire(c).map(m=>m.content), ['La terrasse ?', 'Oui', 'Et là ?']); assert.deepEqual(memoire(c, 2).map(m=>m.role), ['user']); });
