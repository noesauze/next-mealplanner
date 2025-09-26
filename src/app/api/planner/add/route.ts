import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Body = z.object({
  userId: z.string(),
  date: z.string(),
  meal: z.enum(["BREAKFAST", "LUNCH", "DINNER"]),
  recipeId: z.string(),
  portions: z.number().min(1)
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, date, meal, recipeId, portions } = Body.parse(body);

    const mealPlan = await prisma.mealPlan.create({
      data: {
        userId,
        date: new Date(date),
        meal,
        recipeId,
        portions
      }
    });

    return NextResponse.json({ success: true, mealPlan });
  } catch (error) {
    console.error('Erreur lors de l\'ajout du repas:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'ajout du repas' },
      { status: 500 }
    );
  }
}

