// Reflet de molecule-plus-back/app/models/journal.js.
export interface EntreeJournal {
  _id: string;
  utilisateur: string;
  nom: string;
  roles: string[];
  module: string;
  action: string;
  objet: string;
  objetId: string;
  detail: string;
  createdAt: string;
}
