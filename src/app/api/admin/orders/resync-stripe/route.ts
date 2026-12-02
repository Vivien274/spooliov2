import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fetchAllStripeLineItems } from "@/lib/stripeLineItems";

export const dynamic = "force-dynamic";

function decodeHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rdquo;/g, "”")
    .replace(/&ldquo;/g, "“")
    .replace(/&nbsp;/g, " ");
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const token = cookieStore.get("spoolio_admin_session")?.value;
  const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";

  if (!token || !(await verifySession(token, secret))) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const { orderId } = await req.json();
    if (!orderId || typeof orderId !== "string") {
      return NextResponse.json({ error: "orderId manquant" }, { status: 400 });
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY?.trim().replace(/[\s\r\n↵\u2195]/g, "");
    if (!stripeKey) {
      return NextResponse.json({ error: "Clé Stripe manquante" }, { status: 500 });
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    if (!order.stripeSession || !order.stripeSession.startsWith("cs_")) {
      return NextResponse.json(
        { error: "Cette commande n'est pas liée à une session Stripe Checkout" },
        { status: 400 }
      );
    }

    let existingPromoCode: string | undefined;
    let existingDiscountAmount: number | undefined;
    try {
      const existingItems = typeof order.items === "string" ? JSON.parse(order.items) : order.items;
      if (Array.isArray(existingItems) && existingItems[0]) {
        existingPromoCode = existingItems[0].promoCode;
        existingDiscountAmount = existingItems[0].discountAmount;
      }
    } catch {
      // ignore parse error
    }

    const rawLineItems = await fetchAllStripeLineItems(order.stripeSession, stripeKey);
    const purchasedItems = rawLineItems.map((li, idx) => {
      const unitAmount = li.amount_subtotal ?? li.amount_total;
      const unitPriceNum = unitAmount / li.quantity / 100;
      return {
        name: decodeHtml(li.description),
        quantity: li.quantity,
        price: unitPriceNum.toFixed(2),
        ...(idx === 0 && existingPromoCode
          ? {
              promoCode: existingPromoCode,
              ...(existingDiscountAmount !== undefined
                ? { discountAmount: existingDiscountAmount }
                : {}),
            }
          : {}),
      };
    });

    await prisma.order.update({
      where: { id: orderId },
      data: { items: JSON.stringify(purchasedItems) },
    });

    return NextResponse.json({
      success: true,
      items: purchasedItems,
      count: purchasedItems.length,
    });
  } catch (err: unknown) {
    console.error("Resync Stripe order error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur lors de la resynchronisation Stripe" },
      { status: 500 }
    );
  }
}
