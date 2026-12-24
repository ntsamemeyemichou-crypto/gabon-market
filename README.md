# Marché du Gabon 🇬🇦

Une marketplace en ligne pour découvrir et publier des annonces partout au Gabon.

## Fonctionnalités connectées
- Catalogue partagé : les annonces actives sont chargées depuis Supabase.
- Création de compte et connexion par e-mail.
- Publication d'annonces par les vendeurs connectés.
- Recherche et filtres par catégorie.
- Panier conservé localement sur l'appareil.
- Contact des vendeurs par WhatsApp à partir du numéro fourni avec l'annonce.
- Interface adaptée aux téléphones et ordinateurs.

## Base de données
Le projet Supabase est configuré. Le schéma et les règles de sécurité sont dans `supabase/schema.sql`. Les tables utilisent Row Level Security. Les visiteurs peuvent voir les annonces actives; les vendeurs connectés peuvent gérer leurs propres annonces.

La configuration publique du site est dans `config.js`. Elle contient seulement l'URL du projet et la clé publishable, qui est prévue pour le navigateur et protégée par les règles RLS. Ne jamais mettre une clé secrète ou service_role dans les fichiers du site.

## Limites actuelles
- Le panier reste local à chaque appareil.
- Aucun paiement en ligne n'est activé.
- La livraison est organisée directement entre acheteur et vendeur.
- Les numéros WhatsApp fournis par les vendeurs sont visibles sur les annonces publiées.

## Publication du site
Le workflow `.github/workflows/pages.yml` publie le site avec GitHub Pages. Dans GitHub, ouvrir **Settings → Pages** et vérifier que la source est **GitHub Actions**. Après activation, les nouveaux commits sur `main` déclenchent la publication.
