# Configuration de l'environnement

## Variables d'environnement

Créez un fichier `.env.local` à la racine du projet avec les variables suivantes :

```env
DATABASE_URL="postgresql://postgres:postgres@db.host:5432/postgres?schema=public"
NEXT_PUBLIC_SUPABASE_URL="https://XXXX.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="ey..."
# Provider OFF (pas de clé requise)
OFF_BASE_URL="https://world.openfoodfacts.org"
# Provider GS1 (si contrat)
GS1_BASE_URL="https://api.gs1.org"
GS1_CLIENT_ID=""
GS1_CLIENT_SECRET=""
```

## Configuration de la base de données

1. Configurez votre base de données PostgreSQL (via Supabase ou autre)
2. Mettez à jour `DATABASE_URL` dans `.env.local`
3. Exécutez les migrations Prisma :
   ```bash
   pnpm db:migrate
   ```
4. Seedez la base avec les données de démonstration :
   ```bash
   pnpm db:seed
   ```

## Configuration Supabase

1. Créez un projet Supabase
2. Récupérez l'URL et la clé anonyme
3. Mettez à jour les variables `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Démarrage

```bash
pnpm dev
```

L'application sera accessible sur http://localhost:3000
