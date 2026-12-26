import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import fs from "fs";
import path from "path";
import { verifySession } from "@/lib/auth";
import {
  getHeroCouleursConfigAsync,
  saveHeroCouleursConfigAsync,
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
  const { images, bgColors, storage } = await getHeroCouleursConfigAsync();
  return NextResponse.json({
    success: true,
    storage,
    images,
    bgColors,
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

    // Upload vers Supabase Storage en prod (fallback disque local si non configuré)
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

      const fileName = `hero-${baseName}-${Date.now()}${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (supabaseUrl && supabaseKey) {
        const { createClient } = await import("@supabase/supabase-js");
        const supabase = createClient(supabaseUrl, supabaseKey);
        const storagePath = `hero/${fileName}`;
        const mimeByExt: Record<string, string> = {
          ".png": "image/png",
          ".webp": "image/webp",
          ".jpg": "image/jpeg",
          ".jpeg": "image/jpeg",
          ".avif": "image/avif",
        };
        const contentTypeHeader = file.type || mimeByExt[ext] || "image/webp";

        const { error: uploadError } = await supabase.storage
          .from("spoolio-uploads")
          .upload(storagePath, buffer, {
            contentType: contentTypeHeader,
            upsert: true,
          });

        if (uploadError) {
          throw new Error(`Échec de l'envoi vers le stockage : ${uploadError.message}`);
        }

        const { data: pubData } = supabase.storage
          .from("spoolio-uploads")
          .getPublicUrl(storagePath);

        return NextResponse.json({
          success: true,
          storage: "supabase",
          url: pubData.publicUrl,
        });
      }

      // Fallback local uniquement si Supabase Storage n'est pas configuré
      const targetDir = path.join(process.cwd(), "public", "images", "hero");
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      fs.writeFileSync(path.join(targetDir, fileName), buffer);

      return NextResponse.json({
        success: true,
        storage: "local-fs",
        url: `/images/hero/${fileName}`,
      });
    }

    // Sauvegarde de la liste dans la table Page (fallback JSON local)
    const body = await request.json();
    if (!Array.isArray(body?.images)) {
      return NextResponse.json(
        { error: "Format invalide : le champ 'images' doit être une liste." },
        { status: 400 }
      );
    }

    const { images: saved, bgColors: savedBgColors, storage } =
      await saveHeroCouleursConfigAsync({
        images: body.images,
        bgColors: body.bgColors,
      });

    try {
      revalidatePath("/");
    } catch {
      // Non bloquant
    }

    return NextResponse.json({
      success: true,
      storage,
      images: saved,
      bgColors: savedBgColors,
      message:
        storage === "database"
          ? "Configuration du hero enregistrée."
          : "Configuration du hero enregistrée en local.",
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Erreur lors de l'enregistrement.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
