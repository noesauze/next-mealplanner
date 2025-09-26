import { NextRequest, NextResponse } from "next/server";
import { computeBasket } from "@/lib/compute/basket";
import { z } from "zod";

const Q = z.object({ userId: z.string(), storeId: z.string(), from: z.string(), to: z.string() });

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = Q.parse({
    userId: searchParams.get('userId'),
    storeId: searchParams.get('storeId'),
    from: searchParams.get('from'),
    to: searchParams.get('to'),
  });
  const res = await computeBasket({ userId: parsed.userId, storeId: parsed.storeId, from: new Date(parsed.from), to: new Date(parsed.to) });
  return NextResponse.json(res);
}

