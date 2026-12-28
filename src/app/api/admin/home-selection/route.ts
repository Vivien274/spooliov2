import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { invalidateServerProductsCache } from "@/lib/serverProducts";
import { invalidateProductsCache } from "@/app/api/products/route";
import {
  getHomeSelectionConfigAsync,
  saveHomeSelectionConfigAsync,
} from "@/lib/homeSelectionConfig";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get("spoolio_admin_session")?.value;
  const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";
  if (!token || !(await verifySession(token, secret))) {
    return false;
  }
  return true;
}

export async function GET() {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 401 });
    }

    const dbProducts = await prisma.product.findMany({
      where: { status: "publish" },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        stock: true,
        attributes: true,
        dateCreated: true,
      },
      orderBy: { dateCreated: "desc" },
    });

    const firstImages = dbProducts.length > 0
      ? await prisma.$queryRaw<{ productId: number; src: string }[]>`
          SELECT DISTINCT ON ("productId")
            "productId",
            CASE
              WHEN src LIKE 'data:image/%' THEN '/api/product-image/' || id || '?v=' || length(src)
              ELSE src
            END AS src
          FROM "ProductImage"
          WHERE "productId" = ANY(${dbProducts.map((p) => p.id)}::int[])
          ORDER BY "productId", id ASC
        `
      : [];
    const firstImageMap = new Map(firstImages.map((r) => [r.productId, r.src]));

    const products = dbProducts.map((p) => {
      let showOnHome = false;
      let homeOrder: number | null = null;
      if (p.attributes) {
        try {
          const parsed = typeof p.attributes === "string" ? JSON.parse(p.attributes) : p.attributes;
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            showOnHome = Boolean(parsed.showOnHome);
            homeOrder = typeof parsed.homeOrder === "number" ? parsed.homeOrder : null;
          }
        } catch {}
      }

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        stock: p.stock,
        image: firstImageMap.get(p.id) || "/images/figma_keychains.jpg",
        showOnHome,
        homeOrder,
      };
    });

    const config = await getHomeSelectionConfigAsync();
    return NextResponse.json({ success: true, products, config });
  } catch (err: unknown) {
    console.error("GET /api/admin/home-selection error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 401 });
    }

    const body = await req.json();
    const productId = Number(body.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "productId invalide" }, { status: 400 });
    }

    const existing = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, attributes: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
    }

    let attributesObj: Record<string, any> = { attributes: [], variationPrices: [] };
    if (existing.attributes) {
      try {
        const parsed = typeof existing.attributes === "string"
          ? JSON.parse(existing.attributes)
          : existing.attributes;
        if (Array.isArray(parsed)) {
          attributesObj = { attributes: parsed, variationPrices: [] };
        } else if (parsed && typeof parsed === "object") {
          attributesObj = { ...parsed };
        }
      } catch {}
    }

    if (body.showOnHome !== undefined) {
      attributesObj.showOnHome = Boolean(body.showOnHome);
    }
    if (body.homeOrder !== undefined) {
      const parsedOrder =
        body.homeOrder === "" || body.homeOrder === null ? null : Number(body.homeOrder);
      attributesObj.homeOrder =
        parsedOrder !== null && !isNaN(parsedOrder) ? parsedOrder : null;
    }

    await prisma.product.update({
      where: { id: productId },
      data: { attributes: JSON.stringify(attributesObj) },
    });

    invalidateServerProductsCache();
    invalidateProductsCache();
    try {
      revalidatePath("/");
    } catch {}

    return NextResponse.json({
      success: true,
      productId,
      showOnHome: Boolean(attributesObj.showOnHome),
      homeOrder: typeof attributesObj.homeOrder === "number" ? attributesObj.homeOrder : null,
    });
  } catch (err: unknown) {
    console.error("PATCH /api/admin/home-selection error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    if (!(await requireAdmin())) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 401 });
    }

    const body = await req.json();
    const config = await saveHomeSelectionConfigAsync({
      desktopCount: body?.desktopCount,
      mobileCount: body?.mobileCount,
    });

    try {
      revalidatePath("/");
    } catch {}

    return NextResponse.json({ success: true, config });
  } catch (err: unknown) {
    console.error("PUT /api/admin/home-selection error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
