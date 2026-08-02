# Garage Perso PWA

Application web installable pour suivre l'entretien de plusieurs véhicules.

## Fonctions incluses
- plusieurs véhicules ;
- kilométrage, marque, modèle et immatriculation ;
- historique des interventions ;
- date, kilométrage, type, garage, coût et notes ;
- calcul du total dépensé ;
- export et import JSON ;
- sauvegarde locale dans le navigateur ;
- installation sur l'écran d'accueil iPhone et Android ;
- mode hors connexion basique.

## Déploiement Vercel
1. Décompresser le projet.
2. Importer le dossier dans un dépôt GitHub, ou utiliser Vercel CLI.
3. Dans Vercel : Add New > Project > sélectionner le dépôt.
4. Framework détecté : Next.js.
5. Cliquer sur Deploy.

## Lancer en local
```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000

## Important
Cette version stocke les données localement sur chaque appareil. Pour une synchronisation multi-appareils, il faudra ajouter une base de données (Supabase, par exemple) et un système de compte utilisateur.

## Mise à jour V1.1

- choix entre voiture et moto ;
- modification des entretiens ;
- mise à jour manuelle du kilométrage ;
- conservation des anciennes données.
