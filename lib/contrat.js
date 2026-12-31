// Contrats de la maison : ce que tout le monde peut voir. Jamais la part, le
// solde ni le budget de quelqu'un : seuls les champs ci-dessous sont gardés.
export const TYPES = { energie:'Gaz et électricité', electricite:'Électricité', gaz:'Gaz', eau:'Eau', assurance:'Assurance habitation', internet:'Internet', autre:'Autre' };
export const PERIODES = { mensuel:['par mois', 1], trimestriel:['par trimestre', 3], semestriel:['par semestre', 6], annuel:['par an', 12] };

const texte = (x, max)=> String(x ?? '').replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// Renvoie un contrat propre, ou null s'il n'est pas utilisable.
export function lireContrat(x){
  const n = typeof x?.total === 'number' ? x.total : parseFloat(String(x?.total ?? '').replace(/\s/g, '').replace(',', '.'));
  const type = Object.hasOwn(TYPES, x?.type) ? x.type : 'autre', nom = texte(x?.nom, 80);
  if (!nom && type === 'autre') return null;
  return { type, nom:nom || TYPES[type], total:n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : null,
    periodicite:Object.hasOwn(PERIODES, x?.periodicite) ? x.periodicite : 'mensuel',
    echeance:/^\d{4}-\d\d-\d\d$/.test(x?.echeance) && !isNaN(new Date(x.echeance)) ? x.echeance : null, note:texte(x?.note, 200) };
}

export const parMois = (c)=> (c.total || 0) / PERIODES[c.periodicite][1];
