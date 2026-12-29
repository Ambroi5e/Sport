# Checklist web de production

À cocher avant chaque mise en ligne. Un point sauté est justifié sur sa ligne. Dernière vérification : 29 décembre 2026 (v1.0).

| Point | État | Remarque |
| --- | --- | --- |
| Page Confidentialité (RGPD) | fait | `/confidentialite`, publique, liée depuis la connexion et Réglages |
| Conditions d'utilisation | fait | `/conditions`, courtes, publique, liée depuis la connexion et Réglages |
| Aucune API ni secret dans le front | fait | gitleaks en CI ; `service_role` jamais utilisée par l'app, seule la clé publishable part au navigateur |
| HTTPS forcé + HSTS | fait | Vercel force HTTPS ; en-tête `Strict-Transport-Security` dans `next.config.ts` |
| Bandeau cookies | non nécessaire | seulement des cookies de session et de préférence (style, thème), aucune statistique |
| Meta title et description | fait | `app/layout.tsx`, gabarit `%s · Fonte` |
| Image de partage (OG) | non nécessaire | aucune page publique à partager : app privée, robots tout en `disallow` |
| Favicon et icônes PWA | fait | `app/favicon.ico`, `app/icon.svg`, icônes du manifeste |
| sitemap.xml et robots.txt | fait | `app/robots.ts` interdit tout ; pas de sitemap, rien n'est à indexer |
| Textes alternatifs des images | fait | aucune `<img>` sans `alt` ; les icônes décoratives sont `aria-hidden` |
| Compression des images | fait | photos de progrès compressées en WebP sur le téléphone (v0.5) |
| Vitesse de chargement | fait | Lighthouse mobile, build de production : performance 97 à 100 sur les 5 onglets et la connexion |
| Contraste AA | fait | Lighthouse accessibilité 100 sur 4 écrans × 3 styles × 2 thèmes, aucun échec de contraste |
| Responsive 375 à 1440 px | vérifié en CI | `e2e/apercu.spec.ts` : aucun défilement horizontal sur tous les écrans de l'aperçu |
| Page 404 personnalisée | fait | `app/not-found.tsx` ; la séance d'un autre compte répond aussi 404 (test connecté) |
| Liens cassés | vérifié en CI | `e2e-connecte/liens.spec.ts` parcourt 146 pages d'un compte neuf, 0 lien cassé |
| Validation des formulaires | fait | zod côté serveur sur chaque Server Action |
| Anti-spam | fait | inscription sur invitation à usage unique + limites de débit Supabase Auth |
| Statistiques respectueuses | non retenu | rien en v1.0 ; Vercel Web Analytics (sans cookie) possible si Ambroise le veut |
| Un seul CTA principal par écran | fait | vérifié sur les captures à 375 et 1440 px |
| Google Search Console | non nécessaire | app privée sur invitation |
| get_advisors Supabase | fait | sécurité et performance relancés le 29/12/2026, voir `docs/plans/v1.0.md` |
