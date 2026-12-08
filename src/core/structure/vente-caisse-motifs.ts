// Liste fermée du motif de levée d'un contrôle ordonnance au comptoir
// (écran vente-comptoir, raccourci F9) — §8.2 et docs/maquettes-vente.md
// imposent une liste fermée, jamais du texte libre : un motif se relit six
// mois plus tard quand une inspection demande pourquoi une boîte est sortie
// sans ordonnance, un champ texte libre ne tient pas cette promesse.
//
// Proposition reprise de la maquette "scan d'abord" (état 3) — PAS encore
// validée par un pharmacien titulaire, voir metier-officine.md §17 entrée 21.

export interface MotifOrdonnance {
  value: string;
  label: string;
}

export const MOTIFS_LEVEE_ORDONNANCE: readonly MotifOrdonnance[] = [
  { value: 'RENOUVELLEMENT_CHRONIQUE', label: "Renouvellement d'un traitement chronique connu" },
  { value: 'ORDONNANCE_NON_SAISIE', label: 'Ordonnance présentée mais non saisie' },
  { value: 'URGENCE', label: 'Urgence' },
  { value: 'ACCORD_PRESCRIPTEUR_TELEPHONE', label: 'Accord du prescripteur par téléphone' },
];
