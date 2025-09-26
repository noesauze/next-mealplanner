import { NextRequest, NextResponse } from "next/server";
import { suggestRecipesUsingLeftovers } from "@/lib/compute/suggest";
import { z } from "zod";

const Q = z.object({ userId: z.string() });

export async function POST(req: NextRequest) {
  const { userId, leftovers, diet, budgetCentsPerPortion } = await req.json();
  Q.parse({ userId });
  const res = await suggestRecipesUsingLeftovers(userId, leftovers || [], diet, budgetCentsPerPortion);
  return NextResponse.json({ suggestions: res });
}

