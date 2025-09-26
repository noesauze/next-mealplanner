import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { z } from "zod";

const Body = z.object({
  userId: z.string(),
  name: z.string(),
  unit: z.enum(["g", "ml", "pcs"]),
  onHandQty: z.number().min(0),
  productId: z.string().optional()
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, name, unit, onHandQty, productId } = Body.parse(body);

    const inventoryItem = await prisma.inventoryItem.create({
      data: {
        userId,
        name,
        unit,
        onHandQty,
        productId: productId || null
      }
    });

    return NextResponse.json({ success: true, inventoryItem });
  } catch (error) {
    console.error('Erreur lors de l\'ajout à l\'inventaire:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'ajout à l\'inventaire' },
      { status: 500 }
    );
  }
}

