import { enLettres } from './en-lettres';

describe('enLettres', () => {
  it('écrit les montants en français', () => {
    const attendus: [number, string][] = [
      [0, 'zéro'],
      [21, 'vingt et un'],
      [71, 'soixante et onze'],
      [80, 'quatre-vingts'],
      [95, 'quatre-vingt-quinze'],
      [200, 'deux cents'],
      [280, 'deux cent quatre-vingts'],
      [1000, 'mille'],
      [80_000, 'quatre-vingt mille'],
      [200_300, 'deux cent mille trois cents'],
      [1_002_017, 'un million deux mille dix-sept'],
    ];
    for (const [n, texte] of attendus) expect(enLettres(n)).withContext(String(n)).toBe(texte);
  });
});
