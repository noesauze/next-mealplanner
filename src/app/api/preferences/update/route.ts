import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Body = z.object({
  userId: z.string(),
  diet: z.enum(["OMNIVORE", "VEGETARIAN", "VEGAN"]),
  budgetCentsPerPortion: z.number().min(0).optional(),
  excludedIngredients: z.array(z.string()),
  favoriteStores: z.array(z.string())
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, diet, budgetCentsPerPortion, excludedIngredients, favoriteStores } = Body.parse(body);

    const preferences = await prisma.userPreference.upsert({
      where: { userId },
      update: {
        diet,
        budgetCentsPerPortion,
        excludedIngredients,
        favoriteStores
      },
      create: {
        userId,
        diet,
        budgetCentsPerPortion,
        excludedIngredients,
        favoriteStores
      }
    });

    return NextResponse.json({ success: true, preferences });
  } catch (error) {
    console.error('Erreur lors de la mise à jour des préférences:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour des préférences' },
      { status: 500 }
    );
  }
}

