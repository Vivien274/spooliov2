import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const blogJsonPath = path.join(process.cwd(), "src/data/blog.json");

function updateJsonFile(idOrSlug: string | number, updatedData: any, isDelete = false) {
  try {
    if (!fs.existsSync(blogJsonPath)) return;
    let currentJson = JSON.parse(fs.readFileSync(blogJsonPath, "utf8"));

    const numId = Number(idOrSlug);

    if (isDelete) {
      currentJson = currentJson.filter((p: any) => p.id !== numId && p.slug !== String(idOrSlug));
    } else {
      const idx = currentJson.findIndex((p: any) => p.id === numId || p.slug === String(idOrSlug) || p.slug === updatedData.slug);
      if (idx >= 0) {
        currentJson[idx] = {
          ...currentJson[idx],
          title: { rendered: updatedData.title },
          slug: updatedData.slug,
          content: { rendered: updatedData.content },
          excerpt: { rendered: updatedData.excerpt },
          jetpack_featured_media_url: updatedData.featuredImageUrl || "",
          featuredImageUrl: updatedData.featuredImageUrl || "",
          status: updatedData.status,
          metaTitle: updatedData.metaTitle || updatedData.title,
          metaDescription: updatedData.metaDescription || updatedData.excerpt,
          keywords: updatedData.keywords || "",
        };
      }
    }

    fs.writeFileSync(blogJsonPath, JSON.stringify(currentJson, null, 2), "utf8");
  } catch {
    // Silent catch: filesystem may be read-only in production (e.g. Vercel)
  }
}

// PUT: Update an existing article
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, slug, content, excerpt, featuredImageUrl, status, metaTitle, metaDescription, keywords } = body;

    const numId = Number(id);
    const isValidNumId = !isNaN(numId);

    const generatedSlug = slug
      ? slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
      : title ? title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") : "";

    let previousSlug: string | null = null;
    try {
      const existingPost = isValidNumId
        ? await prisma.blogPost.findUnique({ where: { id: numId }, select: { slug: true } })
        : await prisma.blogPost.findUnique({ where: { slug: id }, select: { slug: true } });
      previousSlug = existingPost?.slug ?? null;
    } catch {
      // Ignore lookup failure; update below handles DB fallback
    }

    const updateData = {
      ...(title && { title: title.trim() }),
      ...(generatedSlug && { slug: generatedSlug }),
      ...(content !== undefined && { content }),
      ...(excerpt !== undefined && { excerpt }),
      ...(featuredImageUrl !== undefined && { featuredImageUrl }),
      ...(status && { status }),
      ...(metaTitle !== undefined && {
        metaTitle: typeof metaTitle === "string" && metaTitle.trim() !== "" ? metaTitle.trim() : null,
      }),
      ...(metaDescription !== undefined && {
        metaDescription: typeof metaDescription === "string" && metaDescription.trim() !== "" ? metaDescription.trim() : null,
      }),
      ...(keywords !== undefined && {
        keywords: typeof keywords === "string" && keywords.trim() !== "" ? keywords.trim() : null,
      }),
    };

    let updatedPost: any = null;
    let dbWriteSucceeded = false;

    try {
      if (isValidNumId) {
        updatedPost = await prisma.blogPost.update({
          where: { id: numId },
          data: updateData,
        });
      } else {
        updatedPost = await prisma.blogPost.update({
          where: { slug: id },
          data: updateData,
        });
      }
      dbWriteSucceeded = true;
    } catch (dbErr: any) {
      console.warn("Prisma update failed, updated in JSON only:", dbErr.message);
      updatedPost = {
        id: isValidNumId ? numId : id,
        title,
        slug: generatedSlug || id,
        content,
        excerpt,
        featuredImageUrl,
        status,
        metaTitle: metaTitle !== undefined ? metaTitle : null,
        metaDescription: metaDescription !== undefined ? metaDescription : null,
        keywords: keywords !== undefined ? keywords : null,
      };
    }

    if (dbWriteSucceeded) {
      revalidatePath("/blog");
      if (updatedPost?.slug) {
        revalidatePath(`/blog/${updatedPost.slug}`);
      }
      if (previousSlug && previousSlug !== updatedPost?.slug) {
        revalidatePath(`/blog/${previousSlug}`);
      }
      revalidatePath("/");
    }

    updateJsonFile(id, {
      title: updatedPost.title,
      slug: updatedPost.slug,
      content: updatedPost.content,
      excerpt: updatedPost.excerpt,
      featuredImageUrl: updatedPost.featuredImageUrl,
      status: updatedPost.status,
      metaTitle: updatedPost.metaTitle ?? metaTitle,
      metaDescription: updatedPost.metaDescription ?? metaDescription,
      keywords: updatedPost.keywords ?? keywords,
    });

    return NextResponse.json({
      success: true,
      post: {
        ...updatedPost,
        metaTitle: updatedPost.metaTitle ?? "",
        metaDescription: updatedPost.metaDescription ?? "",
        keywords: updatedPost.keywords ?? "",
      },
    });
  } catch (error: any) {
    console.error("API /api/admin/blog/[id] PUT error:", error);
    return NextResponse.json({ error: error.message || "Erreur lors de la mise à jour" }, { status: 500 });
  }
}

// DELETE: Delete an article
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numId = Number(id);
    const isValidNumId = !isNaN(numId);

    let deletedPost: { slug: string } | null = null;
    let dbWriteSucceeded = false;

    try {
      if (isValidNumId) {
        deletedPost = await prisma.blogPost.delete({ where: { id: numId }, select: { slug: true } });
      } else {
        deletedPost = await prisma.blogPost.delete({ where: { slug: id }, select: { slug: true } });
      }
      dbWriteSucceeded = true;
    } catch (dbErr: any) {
      console.warn("Prisma delete failed, deleting from JSON:", dbErr.message);
    }

    if (dbWriteSucceeded) {
      revalidatePath("/blog");
      if (deletedPost?.slug) {
        revalidatePath(`/blog/${deletedPost.slug}`);
      }
      revalidatePath("/");
    }

    updateJsonFile(id, null, true);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("API /api/admin/blog/[id] DELETE error:", error);
    return NextResponse.json({ error: error.message || "Erreur de suppression" }, { status: 500 });
  }
}
