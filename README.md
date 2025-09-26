# HelloFresh Perso

Une application web pour gérer tes recettes, planifier tes repas et calculer automatiquement tes courses avec arrondi aux formats vendus et gestion des restes.

## 🚀 Fonctionnalités

- **📖 Recettes** : Import automatique depuis des URLs (schema.org/Recipe), CRUD complet
- **📅 Planning** : Planification des repas par date et type de repas, ajustement des portions
- **🛒 Panier intelligent** : Calcul automatique avec arrondi aux packs vendus, estimation des coûts
- **📦 Inventaire** : Gestion du stock d'ingrédients pour optimiser les achats
- **⚙️ Préférences** : Régime alimentaire, budget, ingrédients exclus, magasins favoris
- **🔍 Recherche produits** : Intégration Open Food Facts (gratuit) + GS1 (optionnel)

## 🛠️ Stack technique

- **Frontend** : Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend** : API Routes Next.js, Prisma ORM
- **Base de données** : PostgreSQL (via Supabase)
- **Authentification** : Supabase Auth
- **Validation** : Zod
- **Parsing HTML** : Cheerio

## 📋 Prérequis

- Node.js 18+ et pnpm
- Base de données PostgreSQL (Supabase recommandé)
- Compte Supabase 

## 🚀 Installation

1. **Cloner le projet**
   ```bash
   git clone <repository-url>
   cd hellofresh-perso
   pnpm install
   ```

2. **Configuration de l'environnement**
   ```bash
   # Copier le fichier d'exemple
   cp .env.example .env.local
   
   # Éditer .env.local avec tes valeurs
   # Voir SETUP.md pour les détails
   ```

3. **Configuration de la base de données**
   ```bash
   # Créer et appliquer les migrations
   pnpm prisma migrate dev
   
   # Seeder avec des données de démonstration
   pnpm db:seed
   ```

4. **Démarrer l'application**
   ```bash
   pnpm dev
   ```

L'application sera accessible sur http://localhost:3000

## 📚 Utilisation

### Première utilisation

1. **Configurer les préférences** : Régime alimentaire, budget, magasins favoris
2. **Importer une recette** : Colle l'URL d'une recette en ligne
3. **Planifier des repas** : Ajoute des repas au planning avec portions
4. **Calculer le panier** : Génère automatiquement la liste de courses

### Import de recettes

L'application supporte l'import automatique depuis des sites web utilisant le format schema.org/Recipe (JSON-LD). Elle peut aussi parser le HTML pour extraire les informations de base.

### Calcul du panier

Le système calcule automatiquement :
- Les besoins totaux par ingrédient
- La déduction du stock existant
- L'arrondi aux formats vendus (packs)
- L'estimation des coûts
- Les restes après utilisation

## 🔧 Configuration avancée

### Providers de produits

- **Open Food Facts** : Gratuit, pas de clé requise
- **GS1** : Nécessite un contrat commercial

### Multi-magasins

Configure tes magasins favoris dans l'ordre de préférence. Le premier sera utilisé par défaut pour le calcul du panier.

## 📖 Documentation

- [SETUP.md](./SETUP.md) - Configuration détaillée
- [Architecture](./hello_fresh_perso_next_js_supabase_app_mvp.md) - Blueprint complet du projet

## 🤝 Contribution

Ce projet est un MVP. Les améliorations futures incluent :
- Interface utilisateur plus riche (shadcn/ui)
- Gestion des unités de mesure avancées
- Suggestions de recettes basées sur les restes
- Intégration multi-magasins avancée
- Export vers d'autres formats

## 📄 Licence

Projet personnel - utilisation libre
