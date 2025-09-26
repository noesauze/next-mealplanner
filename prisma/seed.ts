import { PrismaClient, Unit, Prisma } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const userId = "demo-user"; // = supabase auth user id
  
  console.log("🧹 Nettoyage des données existantes...");
  
  // Nettoyer les données existantes dans l'ordre inverse des dépendances
  await prisma.mealPlan.deleteMany({ where: { userId } });
  await prisma.recipeIngredient.deleteMany({ where: { recipe: { userId } } });
  await prisma.recipe.deleteMany({ where: { userId } });
  await prisma.inventoryItem.deleteMany({ where: { userId } });
  await prisma.userPreference.deleteMany({ where: { userId } });
  await prisma.storeProduct.deleteMany({ where: { storeId: "demo-store" } });
  await prisma.product.deleteMany({ where: { id: { in: ["SPAG500", "TOMC400", "GAR001", "OLIV1L", "ONI1KG"] } } });
  await prisma.store.deleteMany({ where: { id: "demo-store" } });
  await prisma.user.deleteMany({ where: { id: userId } });
  
  console.log("✅ Nettoyage terminé");
  
  // Créer l'utilisateur demo d'abord
  const user = await prisma.user.upsert({ 
    where:{ id: userId }, 
    update:{}, 
    create:{ 
      id: userId,
      createdAt: new Date(),
      updatedAt: new Date()
    } 
  });
  
  console.log("👤 Utilisateur créé:", user.id);
  
  const store = await prisma.store.upsert({ where:{ id:"demo-store" }, update:{}, create:{ id:"demo-store", name:"Carrefour (démo)" } });
  console.log("🏪 Store créé:", store.name);

  const products = await prisma.$transaction([
    prisma.product.upsert({ where:{ id:"SPAG500" }, update:{}, create:{ id:"SPAG500", name:"Spaghetti (sec)", defaultUnit: Unit.g } }),
    prisma.product.upsert({ where:{ id:"TOMC400" }, update:{}, create:{ id:"TOMC400", name:"Tomates concassées", defaultUnit: Unit.g } }),
    prisma.product.upsert({ where:{ id:"GAR001" }, update:{}, create:{ id:"GAR001", name:"Ail", defaultUnit: Unit.pcs } }),
    prisma.product.upsert({ where:{ id:"OLIV1L" }, update:{}, create:{ id:"OLIV1L", name:"Huile d'olive", defaultUnit: Unit.ml } }),
    prisma.product.upsert({ where:{ id:"ONI1KG" }, update:{}, create:{ id:"ONI1KG", name:"Oignon", defaultUnit: Unit.g } }),
  ]);
  console.log("📦 Produits créés:", products.length);

  await prisma.storeProduct.createMany({ data: [
    { id:"SPAG500-CARF", storeId: store.id, productId:"SPAG500", unit:Unit.g, packageSize: new Prisma.Decimal(500), priceCents:120 },
    { id:"TOMC400-CARF", storeId: store.id, productId:"TOMC400", unit:Unit.g, packageSize: new Prisma.Decimal(400), priceCents:90 },
    { id:"GAR001-CARF", storeId: store.id, productId:"GAR001", unit:Unit.pcs, packageSize: new Prisma.Decimal(1), priceCents:50 },
    { id:"OLIV1L-CARF", storeId: store.id, productId:"OLIV1L", unit:Unit.ml, packageSize: new Prisma.Decimal(1000), priceCents:600 },
    { id:"ONI1KG-CARF", storeId: store.id, productId:"ONI1KG", unit:Unit.g, packageSize: new Prisma.Decimal(1000), priceCents:150 },
  ]});
  console.log("🏷️ StoreProducts créés");

  const r = await prisma.recipe.create({ data: {
    userId,
    name:"Pasta al Pomodoro",
    basePortions:2,
    tags:["pasta","quick"],
    ingredients:{ create:[
      { name:"Spaghetti", unit:Unit.g, qtyPerPortion:100, preferredProductId:"SPAG500" },
      { name:"Tomates concassées", unit:Unit.g, qtyPerPortion:150, preferredProductId:"TOMC400" },
      { name:"Ail", unit:Unit.pcs, qtyPerPortion:0.25, preferredProductId:"GAR001" },
      { name:"Huile d'olive", unit:Unit.ml, qtyPerPortion:10, preferredProductId:"OLIV1L" },
      { name:"Oignon", unit:Unit.g, qtyPerPortion:40, preferredProductId:"ONI1KG" },
    ]}
  }});
  console.log("📖 Recette créée:", r.name);

  await prisma.mealPlan.createMany({ data:[
    { userId, date: new Date(), meal:"DINNER", recipeId: r.id, portions:2 },
    { userId, date: new Date(Date.now()+2*864e5), meal:"DINNER", recipeId: r.id, portions:2 },
  ]});
  console.log("📅 MealPlans créés");
}

main().finally(()=>prisma.$disconnect());
