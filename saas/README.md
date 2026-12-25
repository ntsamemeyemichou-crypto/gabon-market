# Nova SaaS

Première version du portail SaaS de création de boutiques.

## Déploiement
Le dossier `saas/` est servi par le même GitHub Pages que Nova Shop, à l'adresse `/saas/`.

## Configuration
La page utilise `../config.js` et la clé publique Supabase déjà configurée pour Nova Shop. Elle nécessite la migration SQL `supabase/saas_schema.sql` avant la création de boutiques.

## Fonctions incluses
- Inscription et connexion e-mail via Supabase Auth.
- Création d'une boutique par compte.
- Stockage des boutiques dans `public.saas_stores`.
- Règles RLS : chaque commerçant gère uniquement sa boutique.

## À terminer avant une ouverture publique
- Ajouter l'écran de gestion des produits.
- Créer la page publique de chaque boutique.
- Brancher un prestataire de paiement local et vérifier ses conditions et son intégration.
- Ajouter les commandes, notifications, sauvegardes et tests de sécurité.

Les abonnements affichés sont des offres de présentation : aucun prélèvement n'est activé dans cette version.
