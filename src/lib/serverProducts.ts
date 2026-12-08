import { prisma } from "@/lib/prisma";
import { unstable_cache, revalidateTag } from "next/cache";
import fs from "fs";
import path from "path";
import { Product } from "@/components/ProductCard";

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

function shortImageVersion(src: string): string {
  let hash = 2166136261;
  const step = Math.max(1, Math.floor(src.length / 64));
  for (let i = 0; i < src.length; i += step) {
    hash ^= src.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${src.length.toString(36)}-${(hash >>> 0).toString(36)}`;
}

export function resolveProductImageSrc(img: any): string {
  const rawSrc = img?.src || img?.sourceUrl || img?.source_url || "/images/figma_keychains.jpg";
  if (typeof rawSrc === "string" && rawSrc.startsWith("data:image/")) {
    const numId = Number(img?.id);
    if (Number.isInteger(numId) && numId > 0) {
      return `/api/product-image/${numId}?v=${shortImageVersion(rawSrc)}`;
    }
  }
  return rawSrc;
}

export function slimProductForGrid(p: Product): Product {
  const attrs = p.attributes && typeof p.attributes === "object" ? (p.attributes as any) : undefined;
  const hasVariants = Array.isArray(attrs?.attributes) && attrs.attributes.length > 0;
  return {
    id: p.id,
    name: p.name,
    nameEn: p.nameEn || p.name_en || null,
    name_en: p.name_en || p.nameEn || null,
    slug: p.slug,
    permalink: p.permalink,
    price: p.price,
    regular_price: p.regular_price,
    sale_price: p.sale_price,
    on_sale: p.on_sale,
    productType: p.productType,
    categories: p.categories,
    images: (p.images || []).slice(0, 2),
    short_description: p.short_description || "",
    short_description_en: p.short_description_en || null,
    shortDescriptionEn: p.shortDescriptionEn || null,
    description: "",
    badge: p.badge,
    stock: p.stock,
    status: p.status,
    date_created: p.date_created,
    tags: p.tags,
    attributes: attrs
      ? {
          badge: attrs.badge,
          uniquePieceData: attrs.uniquePieceData,
          ...(hasVariants ? { attributes: [{ name: "Option", options: [] }] } : {}),
        }
      : undefined,
  };
}

export function sanitizeProductImageAlt(
  rawAlt: string | null | undefined,
  productName: string
): string {
  const cleanProductName = decodeHtml(productName || "").trim();
  const candidate = decodeHtml(rawAlt || "").trim();
  if (!candidate) return cleanProductName;

  // Detect raw camera / WooCommerce / upload filenames (e.g. "DSC3566 Spoolio Kit Festival 71",
  // "Spoolio SupportSmartphonearticule industriel 9", "IMG_1234", "upload_1793...", "-scaled.webp")
  const looksLikeFilename =
    /\.(jpe?g|png|webp|gif|avif|heic)$/i.test(candidate) ||
    /^(dsc|img|pxl|vid|mvimg|upload|screenshot|capture|whatsapp)[-_ ]?\d+/i.test(candidate) ||
    /^spoolio[-_ ]+[a-z0-9]+/i.test(candidate) ||
    /[_-]scaled\b/i.test(candidate) ||
    /[a-z][A-Z][a-z]/.test(candidate) ||
    /\s+\d{1,3}$/.test(candidate);

  return looksLikeFilename ? cleanProductName : candidate;
}

export function mapRawProduct(p: any): Product {
  const rawImages = p.images || [];
  const cleanProductName = decodeHtml(p.name || "");
  const images = rawImages.map((img: any, idx: number) => ({
    id: img.id || idx,
    src: resolveProductImageSrc(img),
    name: sanitizeProductImageAlt(img.name, cleanProductName),
    alt: sanitizeProductImageAlt(img.alt, cleanProductName),
  }));

  let tagsList: string[] = [];
  let parsedAttributes: any = [];

  if (p.attributes) {
    try {
      const parsed = typeof p.attributes === "string" ? JSON.parse(p.attributes) : p.attributes;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        tagsList = parsed.tags || [];
        parsedAttributes = parsed;
      } else if (Array.isArray(parsed)) {
        parsedAttributes = { attributes: parsed, variationPrices: [] };
      }

      if (parsedAttributes && Array.isArray(parsedAttributes.attributes)) {
        parsedAttributes.attributes = parsedAttributes.attributes.map((attr: any) => ({
          ...attr,
          name: decodeHtml(attr.name),
          options: Array.isArray(attr.options)
            ? [...attr.options].sort((a: string, b: string) =>
                String(a).localeCompare(String(b), "fr", { sensitivity: "base", numeric: true })
              )
            : attr.options,
        }));
      }
    } catch (e) {
      console.warn("Could not parse attributes JSON:", e);
    }
  }

  if ((!tagsList || tagsList.length === 0) && p.tags) {
    tagsList = Array.isArray(p.tags)
      ? p.tags.map((t: any) => (typeof t === "object" ? t.name : t))
      : [];
  }

  let rawPrice = String(p.price || "").trim();
  let rawRegPrice = String(p.regularPrice || p.regular_price || p.price || "").trim();
  const isPriceZero = !rawPrice || rawPrice === "0" || rawPrice === "0.00" || parseFloat(rawPrice) === 0;

  if (isPriceZero) {
    if (parsedAttributes && Array.isArray(parsedAttributes.variationPrices)) {
      const validVarPrices = parsedAttributes.variationPrices
        .map((vp: any) => parseFloat(vp.price))
        .filter((priceNum: number) => !isNaN(priceNum) && priceNum > 0);

      if (validVarPrices.length > 0) {
        rawPrice = Math.min(...validVarPrices).toString();
        if (!rawRegPrice || rawRegPrice === "0" || parseFloat(rawRegPrice) === 0) {
          rawRegPrice = rawPrice;
        }
      }
    }
  }

  // Ne jamais inventer de prix de secours artificiel (ex: 4.00)
  if (!rawPrice) {
    rawPrice = "";
  }
  if (!rawRegPrice) {
    rawRegPrice = rawPrice;
  }

  return {
    id: p.id,
    name: decodeHtml(p.name),
    slug: p.slug,
    permalink: p.permalink || `/product/${p.slug}`,
    price: rawPrice,
    regular_price: rawRegPrice,
    sale_price: p.salePrice || p.sale_price || "",
    on_sale: !!(p.onSale || p.on_sale),
    categories: (p.categories || []).map((c: any) => ({
      id: c.id,
      name: decodeHtml(c.name || ""),
      slug: c.slug || c.name?.toLowerCase().replace(/\s+/g, "-") || "",
    })),
    images: images.length > 0 ? images : [{ id: 1, src: "/images/figma_keychains.jpg", name: decodeHtml(p.name), alt: p.name }],
    short_description: p.shortDescription || p.short_description || "",
    short_description_en: p.shortDescriptionEn || p.short_description_en || null,
    shortDescriptionEn: p.shortDescriptionEn || p.short_description_en || null,
    description: p.description || "",
    description_en: p.descriptionEn || p.description_en || null,
    descriptionEn: p.descriptionEn || p.description_en || null,
    name_en: p.nameEn || p.name_en || null,
    nameEn: p.nameEn || p.name_en || null,
    date_created: p.dateCreated ? new Date(p.dateCreated).toISOString() : (p.date_created ? new Date(p.date_created).toISOString() : undefined),
    attributes: parsedAttributes,
    tags: tagsList,
    badge: parsedAttributes?.badge ? String(parsedAttributes.badge).trim() : (p.badge || null),
    stock: typeof p.stock === "number" ? p.stock : (typeof p.stock_quantity === "number" ? p.stock_quantity : -1),
    status: p.status || "publish",
    productType: p.productType || "simple",
  };
}

async function fetchProductBySlugUncached(slug: string): Promise<Product | null> {
  // 1. Try Prisma DB
  try {
    const dbProduct = await Promise.race([
      prisma.product.findUnique({
        where: { slug },
        include: {
          categories: true,
          reviews: {
            where: { approved: true },
            select: { id: true, rating: true, comment: true, customerName: true, createdAt: true },
          },
        },
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("DB Timeout")), 3000)),
    ]);

    if (dbProduct) {
      const imagesMap = await fetchProjectedProductImagesMap([dbProduct.id]);
      return mapRawProduct({ ...dbProduct, images: imagesMap.get(dbProduct.id) || [] });
    }
  } catch (err: any) {
    console.warn("Prisma query getProductBySlug failed:", err.message);
  }

  // 2. Try JSON fallback
  try {
    const jsonPath = path.join(process.cwd(), "src/data/products.json");
    if (fs.existsSync(jsonPath)) {
      const fileData = fs.readFileSync(jsonPath, "utf8");
      const parsed = JSON.parse(fileData);
      if (Array.isArray(parsed)) {
        const match = parsed.find((p) => p.slug === slug);
        if (match) {
          return mapRawProduct(match);
        }
      }
    }
  } catch (err: any) {
    console.warn("JSON fallback getProductBySlug failed:", err.message);
  }

  return null;
}

const getCachedProductBySlug = unstable_cache(
  async (slug: string) => fetchProductBySlugUncached(slug),
  ["product-by-slug-v1"],
  { revalidate: 3600, tags: ["products"] }
);

/**
 * Fetch a single product by slug on the server (shared Next.js Data Cache + Prisma + fallback)
 */
export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    return await getCachedProductBySlug(slug);
  } catch {
    return fetchProductBySlugUncached(slug);
  }
}

let cachedPublishedProducts: { data: Product[]; timestamp: number } | null = null;
const PUBLISHED_PRODUCTS_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface ProjectedProductImage {
  id: number;
  productId: number;
  src: string;
  name: string | null;
  alt: string | null;
}

/**
 * Fetch product images from Postgres while rewriting inline base64 data URIs
 * server-side in SQL so megabytes of base64 never leave Supabase on list queries.
 */
export async function fetchProjectedProductImagesMap(
  productIds?: number[]
): Promise<Map<number, ProjectedProductImage[]>> {
  const rows = productIds && productIds.length > 0
    ? await prisma.$queryRaw<ProjectedProductImage[]>`
        SELECT
          id,
          "productId",
          name,
          alt,
          CASE
            WHEN src LIKE 'data:image/%' THEN '/api/product-image/' || id || '?v=' || length(src)
            ELSE src
          END AS src
        FROM "ProductImage"
        WHERE "productId" = ANY(${productIds}::int[])
        ORDER BY id ASC
      `
    : await prisma.$queryRaw<ProjectedProductImage[]>`
        SELECT
          id,
          "productId",
          name,
          alt,
          CASE
            WHEN src LIKE 'data:image/%' THEN '/api/product-image/' || id || '?v=' || length(src)
            ELSE src
          END AS src
        FROM "ProductImage"
        ORDER BY id ASC
      `;

  const map = new Map<number, ProjectedProductImage[]>();
  for (const row of rows) {
    const list = map.get(row.productId);
    if (list) {
      list.push(row);
    } else {
      map.set(row.productId, [row]);
    }
  }
  return map;
}

export function invalidateServerProductsCache() {
  cachedPublishedProducts = null;
  try {
    revalidateTag("products", { expire: 0 });
  } catch {
    // Ignore outside Next.js request context
  }
}

async function fetchPublishedProductsUncached(): Promise<Product[]> {
  try {
    const dbProducts = await Promise.race([
      prisma.product.findMany({
        where: { status: "publish" },
        select: {
          id: true,
          name: true,
          nameEn: true,
          slug: true,
          permalink: true,
          price: true,
          regularPrice: true,
          salePrice: true,
          onSale: true,
          shortDescription: true,
          shortDescriptionEn: true,
          stock: true,
          productType: true,
          status: true,
          dateCreated: true,
          attributes: true,
          categories: {
            select: { id: true, name: true, slug: true },
          },
        },
        orderBy: { dateCreated: "desc" },
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("DB Timeout")), 4000)),
    ]);

    if (dbProducts && Array.isArray(dbProducts) && dbProducts.length > 0) {
      const ids = dbProducts.map((p) => p.id);
      const imagesMap = await fetchProjectedProductImagesMap(ids);
      return dbProducts.map((p) =>
        mapRawProduct({ ...p, images: imagesMap.get(p.id) || [] })
      );
    }
  } catch (err: any) {
    console.warn("Prisma query getPublishedProducts failed:", err.message);
  }

  // JSON fallback
  try {
    const jsonPath = path.join(process.cwd(), "src/data/products.json");
    if (fs.existsSync(jsonPath)) {
      const fileData = fs.readFileSync(jsonPath, "utf8");
      const parsed = JSON.parse(fileData);
      if (Array.isArray(parsed)) {
        return parsed
          .filter((p) => p.status === "publish" || !p.status)
          .map(mapRawProduct);
      }
    }
  } catch (err: any) {
    console.warn("JSON fallback getPublishedProducts failed:", err.message);
  }

  return [];
}

const getCachedPublishedProducts = unstable_cache(
  async () => fetchPublishedProductsUncached(),
  ["published-products-v2"],
  { revalidate: 3600, tags: ["products"] }
);

/**
 * Fetch all published products on the server (shared Next.js Data Cache across Vercel instances)
 */
export async function getPublishedProducts(): Promise<Product[]> {
  if (cachedPublishedProducts && (Date.now() - cachedPublishedProducts.timestamp < PUBLISHED_PRODUCTS_TTL_MS)) {
    return cachedPublishedProducts.data;
  }

  let data: Product[];
  try {
    data = await getCachedPublishedProducts();
  } catch {
    data = await fetchPublishedProductsUncached();
  }

  if (data.length > 0) {
    cachedPublishedProducts = { data, timestamp: Date.now() };
  }
  return data;
}

/**
 * Fetch products for a category by name or slug
 */
export async function getCategoryProducts(categoryNameOrSlug: string): Promise<Product[]> {
  const decoded = decodeURIComponent(categoryNameOrSlug).trim();

  // 1. Try Prisma DB first
  try {
    const dbProducts = await prisma.product.findMany({
      where: {
        categories: {
          some: {
            OR: [
              { slug: { equals: decoded, mode: "insensitive" } },
              { name: { equals: decoded, mode: "insensitive" } },
              { name: { equals: decoded.replace(/&/g, "&amp;"), mode: "insensitive" } },
              { name: { equals: decoded.replace(/'/g, "&#039;").replace(/&/g, "&amp;"), mode: "insensitive" } },
              { name: { equals: decoded.replace(/'/g, "&#39;").replace(/&/g, "&amp;"), mode: "insensitive" } },
            ],
          },
        },
        status: "publish",
      },
      include: {
        categories: true,
      },
      orderBy: {
        dateCreated: "desc",
      },
    });

    if (dbProducts && dbProducts.length > 0) {
      const imagesMap = await fetchProjectedProductImagesMap(dbProducts.map((p) => p.id));
      return dbProducts.map((p) =>
        mapRawProduct({ ...p, images: imagesMap.get(p.id) || [] })
      );
    }
  } catch (err: any) {
    console.error("Prisma error fetching category products:", err.message);
  }

  // 2. Try JSON fallback
  try {
    const jsonPath = path.join(process.cwd(), "src/data/products.json");
    if (fs.existsSync(jsonPath)) {
      const fileData = fs.readFileSync(jsonPath, "utf8");
      const parsed = JSON.parse(fileData);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter((p) => {
          return (
            (p.status === "publish" || !p.status) &&
            p.categories?.some(
              (c: any) =>
                decodeHtml(c.name || "").toLowerCase() === decoded.toLowerCase() ||
                c.slug?.toLowerCase() === decoded.toLowerCase()
            )
          );
        });
        return filtered.map(mapRawProduct);
      }
    }
  } catch (err: any) {
    console.error("JSON fallback error for category products:", err.message);
  }

  return [];
}

/**
 * Fetch related products for a product
 */
export async function getRelatedProducts(slug: string, categoryId?: number): Promise<Product[]> {
  try {
    const products = await prisma.product.findMany({
      where: {
        status: "publish",
        slug: { not: slug },
        ...(categoryId ? { categories: { some: { id: categoryId } } } : {}),
      },
      include: {
        categories: true,
      },
      take: 4,
    });
    if (products.length > 0) {
      const imagesMap = await fetchProjectedProductImagesMap(products.map((p) => p.id));
      return products.map((p) =>
        mapRawProduct({ ...p, images: imagesMap.get(p.id) || [] })
      );
    }
  } catch (e) {}

  // Fallback to any published products
  const all = await getPublishedProducts();
  return all.filter((p) => p.slug !== slug).slice(0, 4);
}
