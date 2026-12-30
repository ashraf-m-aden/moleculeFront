const UNITES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const DIZAINES = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];

/** `final` : rien ne suit, « quatre-vingts » et « cents » prennent alors leur s. */
function sousCent(n: number, final: boolean): string {
  if (n < 17) return UNITES[n];
  if (n < 20) return `dix-${UNITES[n - 10]}`;
  if (n < 70) {
    const d = DIZAINES[Math.floor(n / 10)];
    const u = n % 10;
    return u === 0 ? d : u === 1 ? `${d} et un` : `${d}-${UNITES[u]}`;
  }
  if (n < 80) return n === 71 ? 'soixante et onze' : `soixante-${sousCent(n - 60, final)}`;
  if (n === 80) return final ? 'quatre-vingts' : 'quatre-vingt';
  return `quatre-vingt-${sousCent(n - 80, final)}`;
}

function sousMille(n: number, final: boolean): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  if (c === 0) return sousCent(r, final);
  const cent = c === 1 ? 'cent' : `${UNITES[c]} cent${r === 0 && final ? 's' : ''}`;
  return r === 0 ? cent : `${cent} ${sousCent(r, final)}`;
}

/** Entier positif écrit en français, pour le montant arrêté d'une facture. */
export function enLettres(n: number): string {
  if (n === 0) return UNITES[0];
  const mots: string[] = [];
  const millions = Math.floor(n / 1_000_000);
  const milliers = Math.floor((n % 1_000_000) / 1000);
  const reste = n % 1000;
  if (millions) mots.push(`${enLettres(millions)} million${millions > 1 ? 's' : ''}`);
  if (milliers) mots.push(milliers === 1 ? 'mille' : `${sousMille(milliers, false)} mille`);
  if (reste) mots.push(sousMille(reste, true));
  return mots.join(' ');
}
