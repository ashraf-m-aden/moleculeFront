// Build servi en conteneur : l'API est à la même adresse, sous /api.
export const environment = {
  production: true,
  apiUrl: window.location.origin + '/api',
};
