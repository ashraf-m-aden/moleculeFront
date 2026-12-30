import { CHAMPS_PAR_DEFAUT, CHAMPS_PRISE_EN_CHARGE, ChampsOrganisme, Organisme, References } from 'core/types/TiersPayant';
import { VenteInput } from 'core/types/Vente';

export interface PriseEnCharge {
  mode: 'aucune' | 'organisme' | 'gratuit';
  organisme: Organisme | null;
  montant: number | null;
  beneficiaire: string;
  matricule: string;
  numeroPriseEnCharge: string;
  numeroBon: string;
  motif: string;
}

export function priseEnChargeVide(): PriseEnCharge {
  return { mode: 'aucune', organisme: null, montant: null, beneficiaire: '', matricule: '', numeroPriseEnCharge: '', numeroBon: '', motif: '' };
}

/** Références que l'organisme choisi demande. */
export function reglages(p: PriseEnCharge): ChampsOrganisme {
  return p.organisme?.champs ?? CHAMPS_PAR_DEFAUT;
}

/** Ce que le client doit encore payer lui-même. */
export function aPayer(total: number, p: PriseEnCharge): number {
  if (p.mode === 'gratuit') return 0;
  return total - (p.mode === 'organisme' ? (p.montant ?? 0) : 0);
}

/** Même règle que le serveur, pour griser « Valider » plutôt que d'essuyer un refus. */
export function priseEnChargeValide(total: number, p: PriseEnCharge): boolean {
  if (p.mode === 'gratuit') return !!p.motif.trim();
  if (p.mode !== 'organisme') return true;
  const maximum = p.organisme ? Math.round((total * p.organisme.tauxPriseEnCharge) / 100) : 0;
  return Number.isInteger(p.montant) && p.montant! > 0 && p.montant! <= maximum &&
    CHAMPS_PRISE_EN_CHARGE.every((champ) => reglages(p)[champ] !== 'obligatoire' || !!p[champ].trim());
}

export function corpsPriseEnCharge(p: PriseEnCharge): Pick<VenteInput, 'tiersPayant' | 'gratuite'> {
  if (p.mode === 'gratuit') return { gratuite: { motif: p.motif.trim() } };
  if (p.mode !== 'organisme') return {};
  const references: References = {};
  for (const champ of CHAMPS_PRISE_EN_CHARGE) {
    if (reglages(p)[champ] !== 'masque' && p[champ].trim()) references[champ] = p[champ].trim();
  }
  return { tiersPayant: { organisme: p.organisme!._id, montant: p.montant!, ...references } };
}
