import { StatutEnveloppe } from 'core/types/TiersPayant';

export const BADGE_ENVELOPPE: Record<StatutEnveloppe, string> = {
  emise: 'badge--info',
  partiellement_reglee: 'badge--warning',
  reglee: 'badge--success',
  annulee: 'badge--muted',
};
