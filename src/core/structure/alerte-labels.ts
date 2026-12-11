// Libellés + badges pour TypeAlerte/CriticiteAlerte/StatutAlerte — même
// pattern que commande-fournisseur-labels.ts (Record qui force une erreur de
// compilation si une valeur est ajoutée sans son libellé), même précédent
// déjà établi : ces libellés-ci restent en français en dur plutôt que via
// i18n, cohérent avec STATUT_COMMANDE_LABELS/STATUT_LOT_LABELS existants.

import { Alerte, TypeAlerte, CriticiteAlerte, StatutAlerte } from 'core/types/Alerte';
import { ModuleName, hasModuleAccess } from 'core/structure/module-access';

export const TYPE_ALERTE_LABELS: Record<TypeAlerte, string> = {
  rupture: 'Rupture de stock',
  sous_seuil: 'Sous le seuil',
  peremption_proche: 'Péremption proche',
  lot_perime: 'Lot périmé en stock',
  lot_rappele: 'Lot rappelé',
  dormant_surstock: 'Produit dormant ou en surstock',
  ecart_inventaire: "Écart d'inventaire",
  ecart_caisse: 'Écart de caisse',
  session_non_fermee: 'Session de caisse non fermée',
  marge_negative: 'Marge négative',
  fiche_incomplete: 'Fiche produit incomplète',
  commande_retard: 'Commande en retard',
  contournement_regle: "Contournement d'une règle",
};

export const CRITICITE_ALERTE_LABELS: Record<CriticiteAlerte, string> = {
  basse: 'Basse',
  moyenne: 'Moyenne',
  haute: 'Haute',
  critique: 'Critique',
};

/**
 * Classe de badge (voir _shared-ui.scss) associée à chaque criticité.
 * `critique` a sa propre classe depuis qu'un rappel de lot existe : elle
 * partageait `badge--danger` avec `haute`, et les deux niveaux les plus
 * graves se ressemblaient exactement sur la même liste.
 */
export const CRITICITE_ALERTE_BADGE: Record<CriticiteAlerte, string> = {
  basse: 'badge--muted',
  moyenne: 'badge--warning',
  haute: 'badge--danger',
  critique: 'badge--critique',
};

export const STATUT_ALERTE_LABELS: Record<StatutAlerte, string> = {
  nouvelle: 'Nouvelle',
  vue: 'Vue',
  traitee: 'Traitée',
  ignoree: 'Ignorée',
  // "Rentrée dans l'ordre" plutôt que "Résolue" : dire au pharmacien ce qui
  // s'est passé (la condition a disparu toute seule) plutôt que de nommer un
  // état de machine, et surtout ne pas laisser croire que quelqu'un a agi.
  resolue: "Rentrée dans l'ordre",
};

export const STATUT_ALERTE_BADGE: Record<StatutAlerte, string> = {
  nouvelle: 'badge--danger',
  vue: 'badge--info',
  traitee: 'badge--success',
  ignoree: 'badge--muted',
  resolue: 'badge--muted',
};

export const TYPE_ALERTE_OPTIONS = (Object.entries(TYPE_ALERTE_LABELS) as [TypeAlerte, string][]).map(([value, label]) => ({
  value,
  label,
}));

export const CRITICITE_ALERTE_OPTIONS = (Object.entries(CRITICITE_ALERTE_LABELS) as [CriticiteAlerte, string][]).map(
  ([value, label]) => ({ value, label }),
);

export const STATUT_ALERTE_OPTIONS = (Object.entries(STATUT_ALERTE_LABELS) as [StatutAlerte, string][]).map(([value, label]) => ({
  value,
  label,
}));

/**
 * Module propriétaire de chaque type de document, pour savoir si
 * l'utilisateur a le droit d'ouvrir la cible avant de lui proposer le lien.
 */
const MODULE_PAR_DOCUMENT: Record<NonNullable<Alerte['documentType']>, ModuleName> = {
  Produit: ModuleName.REFERENTIEL,
  Lot: ModuleName.STOCK_LOTS,
  Inventaire: ModuleName.STOCK_LOTS,
  SessionCaisse: ModuleName.VENTE_CAISSE,
  CommandeFournisseur: ModuleName.APPROVISIONNEMENT,
  Vente: ModuleName.VENTE_CAISSE,
};

const ROUTE_PAR_DOCUMENT: Record<NonNullable<Alerte['documentType']>, string> = {
  Produit: '/referentiel/produits',
  Lot: '/stock-lots/lots',
  Inventaire: '/stock-lots/inventaires',
  SessionCaisse: '/vente-caisse/sessions',
  CommandeFournisseur: '/approvisionnement/commandes',
  Vente: '/vente-caisse/ventes',
};

/**
 * Lien vers le document à l'origine d'une alerte, quand on sait le résoudre
 * ET que l'utilisateur a le droit de l'ouvrir — même pattern que
 * `lienDocument()` de lot-detail.component.ts (couple documentType/
 * documentId), étendu aux 6 types que porte `Alerte`. Partagé entre
 * alerte-list.component.ts et le châssis (cloche de notifications) pour ne
 * pas dupliquer ce switch à deux endroits.
 *
 * `roles` n'est pas optionnel exprès : être destinataire d'une alerte
 * n'implique pas avoir accès au module qui porte son document. Le cas réel
 * est l'alerte "lot rappelé" (§11 #5), dont le destinataire inclut le
 * caissier — qui n'a aucun accès à `stock-lots`. Sans ce contrôle, le lien
 * « Voir » l'enverrait sur une route gardée qui le renvoie au tableau de
 * bord : un cul-de-sac silencieux, pire que pas de lien du tout.
 */
export function lienDocumentAlerte(alerte: Alerte, roles: readonly string[]): string[] | null {
  if (!alerte.documentId || !alerte.documentType) return null;
  const module = MODULE_PAR_DOCUMENT[alerte.documentType];
  if (!module || !hasModuleAccess(roles, module)) return null;
  return [ROUTE_PAR_DOCUMENT[alerte.documentType], alerte.documentId];
}
