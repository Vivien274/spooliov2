import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { verifySession } from "@/lib/auth";
import {
  getHeroCouleursImages,
  saveHeroCouleursImages,
} from "@/lib/heroCouleursImages";

export const dynamic = "force-dynamic";

const ALLOWED_EXTENSIONS = new Set([".png", ".webp", ".jpg", ".jpeg", ".avif"]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 Mo

async function isAdminAuthorized(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get("spoolio_admin_session")?.value;
  const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";
  if (!token) return false;
  return Boolean(await verifySession(token, secret));
}

export async function GET() {
  const images = getHeroCouleursImages();
  return NextResponse.json({
    success: true,
    storage: "local-json",
    images,
  });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthorized())) {
    return NextResponse.json(
      { error: "Accès refusé. Veuillez vous connecter." },
      { status: 401 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";

    // Upload local dans public/images/hero/ (aucun upload vers la prod / Supabase)
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!file || !(file instanceof File)) {
        return NextResponse.json(
          { error: "Aucun fichier image reçu." },
          { status: 400 }
        );
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Image trop lourde (maximum 10 Mo)." },
          { status: 400 }
        );
      }

      const rawExt = path.extname(file.name).toLowerCase();
      const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : ".webp";
      const baseName = path
        .basename(file.name, rawExt)
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40) || "objet";

      const fileName = `hero-local-${baseName}-${Date.now()}${ext}`;
      const targetDir = path.join(process.cwd(), "public", "images", "hero");
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(path.join(targetDir, fileName), buffer);

      return NextResponse.json({
        success: true,
        url: `/images/hero/${fileName}`,
      });
    }

    // Sauvegarde de la liste JSON en local (aucune écriture en base prod)
    const body = await request.json();
    if (!Array.isArray(body?.images)) {
      return NextResponse.json(
        { error: "Format invalide : le champ 'images' doit être une liste." },
        { status: 400 }
      );
    }

    const saved = saveHeroCouleursImages(body.images);

    try {
      revalidatePath("/");
    } catch {
      // Non bloquant en local
    }

    return NextResponse.json({
      success: true,
      storage: "local-json",
      images: saved,
      message: "Liste des images aléatoires enregistrée en local.",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Erreur lors de l'enregistrement local.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
