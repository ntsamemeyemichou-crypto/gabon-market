# Activer les vrais comptes et annonces

Cette étape prépare la base de données partagée. Elle nécessite un projet Supabase que le propriétaire du site doit créer.

1. Créer un projet sur https://supabase.com (garder les identifiants privés).
2. Ouvrir **SQL Editor** puis **New query**.
3. Copier le contenu de `schema.sql`, exécuter le script.
4. Dans **Authentication → URL Configuration**, ajouter l'adresse GitHub Pages du site comme URL autorisée.
5. Dans **Project Settings → API**, récupérer l'URL du projet et la clé publique `anon` / `publishable`.
6. Ne jamais mettre la clé `service_role` dans le site web, GitHub ou un fichier JavaScript public.

## Paiements
Aucun encaissement n'est activé dans cette version. Avant d'intégrer Airtel Money, Moov Money ou un autre prestataire, il faut confirmer les conditions d'accès pour le Gabon et utiliser un serveur privé pour créer et vérifier chaque transaction. Le navigateur ne doit jamais décider qu'une commande est payée.

## Sécurité et tests avant ouverture
- Tester les inscriptions, connexions et droits d'accès avec deux comptes distincts.
- Vérifier qu'un vendeur ne peut modifier que ses propres annonces.
- Vérifier qu'un acheteur ne peut lire que ses commandes.
- Ajouter la modération des annonces et les règles de livraison/retour.
- Ne jamais demander aux utilisateurs leurs codes PIN, OTP ou mots de passe Mobile Money.
