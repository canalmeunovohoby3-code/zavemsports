import { NextResponse } from "next/server";
import { z } from "zod";
import { onlyDigits } from "@/lib/format";
import {
  calculateShipping,
  ShippingError,
} from "@/lib/shipping-server";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  destinationCep: z.string().trim().min(1).max(9),
  items: z
    .array(
      z.object({
        variantId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .min(1)
    .max(50),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 },
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe o CEP e os itens da sacola para calcular o frete." },
      { status: 400 },
    );
  }

  try {
    const quotes = await calculateShipping({
      destinationCep: onlyDigits(parsed.data.destinationCep),
      items: parsed.data.items,
    });
    return NextResponse.json({ quotes });
  } catch (error) {
    if (error instanceof ShippingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    console.error("Erro ao calcular frete", error);
    return NextResponse.json(
      { error: "Não foi possível calcular o frete agora." },
      { status: 500 },
    );
  }
}
