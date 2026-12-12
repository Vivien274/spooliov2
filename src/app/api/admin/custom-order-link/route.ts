import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { signCustomOrderToken } from "@/lib/customOrderToken";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("spoolio_admin_session")?.value;
    const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";

    if (!token || !(await verifySession(token, secret))) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const priceNum = parseFloat(String(body.price || "").replace(",", "."));
    const qtyNum = Math.max(1, Math.min(99, parseInt(String(body.quantity || 1), 10) || 1));
    const note = String(body.note || "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "Veuillez saisir le nom de l'article sur-mesure." },
        { status: 400 }
      );
    }

    if (isNaN(priceNum) || priceNum <= 0 || priceNum > 5000) {
      return NextResponse.json(
        { error: "Veuillez saisir un prix valide supérieur à 0 €." },
        { status: 400 }
      );
    }

    const signedToken = signCustomOrderToken({
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      price: Math.round(priceNum * 100) / 100,
      qty: qtyNum,
      ...(note ? { note } : {}),
      iat: Date.now(),
    });

    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      new URL(request.url).origin;

    return NextResponse.json({
      success: true,
      token: signedToken,
      url: `${origin}/commande-sur-mesure?t=${encodeURIComponent(signedToken)}`,
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Erreur lors de la génération du lien." },
      { status: 500 }
    );
  }
}
