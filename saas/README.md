# Nova SaaS

Portail web de création et de gestion de petites boutiques en ligne, avec prix en FCFA.

## Fonctions présentes

- Inscription et connexion par e-mail avec Supabase Auth.
- Création d'une boutique par compte.
- Ajout et suppression de produits.
- Page publique de catalogue accessible avec un lien de type `boutique.html?store=nom-boutique`.
- Demandes de commande envoyées par les clients.
- Tableau de suivi des demandes pour le commerçant.
- Alertes en direct dans le tableau de bord et notifications du navigateur si le commerçant les autorise.
- Accès aux données limité par les règles RLS de Supabase.

## Configuration

La page charge `../config.js` et utilise la clé publique Supabase (anon/publishable). Ne jamais placer une clé `service_role` dans le navigateur.

Les migrations SQL à appliquer sont dans `supabase/saas_schema.sql` et dans l'historique des migrations Supabase du projet. Les tables utilisées sont `saas_stores`, `saas_products` et `saas_orders`.

## Publication GitHub Pages

Le workflow se trouve dans `.github/workflows/pages.yml`. Le dernier contrôle observé a échoué à l'étape **Setup Pages**, avant le téléversement du site. Le dépôt doit d'abord avoir GitHub Pages activé.

1. Ouvrir les paramètres Pages du dépôt : https://github.com/ntsamemeyemichou-crypto/gabon-market/settings/pages
2. Dans **Build and deployment**, choisir **GitHub Actions** comme source.
3. Enregistrer, puis relancer le workflow **Deploy static site to GitHub Pages** dans l'onglet Actions.

Le connecteur GitHub disponible peut modifier les fichiers, mais ne dispose pas des droits d'administration nécessaires pour activer lui-même Pages dans les paramètres du dépôt.

Après un déploiement réussi, la page sera normalement disponible à l'adresse :
`https://ntsamemeyemichou-crypto.github.io/gabon-market/saas/`

## Limites actuelles

- Les demandes de commande ne sont pas des paiements : aucun paiement Mobile Money ou carte bancaire n'est activé.
- Les alertes du navigateur nécessitent l'autorisation du commerçant et un navigateur compatible. Le tableau de bord reste consultable sans cette autorisation.
- Les abonnements Plus et Pro ne sont pas facturés. Le forfait gratuit est une première base de test.
- La publication publique doit être confirmée après activation de GitHub Pages et réussite du workflow.
- Il faut encore réaliser des essais complets sur téléphone avant d'ouvrir le service à des clients.
