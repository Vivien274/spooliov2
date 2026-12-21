/**
 * Configuration de visibilité des sections de la page d'accueil.
 * Aucun composant n'est supprimé : passez une clé à `true` pour réactiver la section.
 */
export const HOME_SECTIONS = {
  // Sections actives (nouvel ordre épuré)
  drop: true,
  selection: true,
  universes: true,
  manifesto: true,
  reviews: true,
  newsletterCompact: false,

  // Sections masquées (code conservé, réactivables en 1 ligne)
  christmasGiftFinder: false,
  tabbedCatalog: false,
  newsletterFull: false,
  plaTimeline: false, // Déplacé sur /a-propos (L'Atelier)
  spotlightMarquee: false,
  blog: false,
} as const;
