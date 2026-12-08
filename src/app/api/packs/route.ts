import { NextResponse } from "next/server";
import { getAllPacks, getPackBySlug, getPacksForProduct } from "@/lib/serverPacks";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("slug");
    const productIdParam = searchParams.get("productId");

    if (slug) {
      const pack = await getPackBySlug(slug);
      if (!pack || pack.status !== "active") {
        return NextResponse.json({ error: "Pack introuvable" }, { status: 404 });
      }
      return NextResponse.json({ success: true, pack });
    }

    if (productIdParam) {
      const productId = parseInt(productIdParam, 10);
      if (isNaN(productId) || productId <= 0) {
        return NextResponse.json({ error: "Identifiant produit invalide" }, { status: 400 });
      }
      const packs = await getPacksForProduct(productId);
      return NextResponse.json({ success: true, packs });
    }

    const packs = await getAllPacks(false);
    return NextResponse.json({ success: true, packs });
  } catch (e: unknown) {
    const errMessage = e instanceof Error ? e.message : "Erreur serveur";
    console.error("[API Packs GET Error]:", errMessage);
    return NextResponse.json({ error: errMessage }, { status: 500 });
  }
}
