# Marché du Gabon 🇬🇦

Une première version de marketplace pour découvrir et publier des annonces au Gabon.

## Déjà disponible
- Catalogue de démonstration, recherche et catégories.
- Panier local et contact vendeur par WhatsApp.
- Formulaire de publication de démonstration.
- Interface adaptée aux téléphones et ordinateurs.
- Workflow de déploiement GitHub Pages.

## Activer le backend partagé
Le schéma de base de données est préparé dans `supabase/schema.sql`. Suivre les étapes de `supabase/SETUP.md` pour créer le projet Supabase et appliquer les règles de sécurité.

**Important :** le site visible actuellement reste une démonstration locale. Les annonces et le panier ne sont pas encore partagés entre utilisateurs. Les comptes et commandes réels ne sont pas encore connectés à la base de données.

## Paiements
Aucun paiement en ligne n'est activé. L'intégration Mobile Money nécessitera un prestataire qui accepte les commerçants au Gabon et un serveur privé pour vérifier les transactions. Ne jamais publier une clé secrète dans le code du site.

## Publication
Dans GitHub, ouvrir **Settings → Pages** et vérifier que la source est **GitHub Actions**. Le workflow `.github/workflows/pages.yml` publie le contenu du dépôt sur GitHub Pages.
