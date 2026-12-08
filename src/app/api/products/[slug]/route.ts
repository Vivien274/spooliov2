import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import fs from 'fs';
import path from 'path';
import { invalidateProductsCache } from '../route';
import { invalidateServerProductsCache, fetchProjectedProductImagesMap, sanitizeProductImageAlt } from '@/lib/serverProducts';
import { isPreprodEnv } from '@/lib/env';

import { revalidatePath } from 'next/cache';

export const dynamic = 'force-dynamic';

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

function mapProduct(p: any) {
  const rawImages = p.images || [];
  const images = rawImages.map((img: any, idx: number) => ({
    id: img.id || idx,
    src: img.src || img.sourceUrl || img.source_url || "/images/figma_keychains.jpg",
    name: sanitizeProductImageAlt(img.name, p.name),
    alt: sanitizeProductImageAlt(img.alt, p.name)
  }));

  let tagsList: string[] = [];
  let parsedAttributes: any = [];

  if (p.attributes) {
    try {
      const parsed = typeof p.attributes === 'string' ? JSON.parse(p.attributes) : p.attributes;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        tagsList = parsed.tags || [];
        parsedAttributes = parsed;
      } else if (Array.isArray(parsed)) {
        parsedAttributes = { attributes: parsed, variationPrices: [] };
      }

      if (parsedAttributes && Array.isArray(parsedAttributes.attributes)) {
        parsedAttributes.attributes = parsedAttributes.attributes.map((attr: any) => ({
          ...attr,
          options: Array.isArray(attr.options)
            ? [...attr.options].sort((a: string, b: string) => String(a).localeCompare(String(b), 'fr', { sensitivity: 'base', numeric: true }))
            : attr.options
        }));
      }
    } catch (e) {
      console.warn("Could not parse attributes/tags JSON:", e);
    }
  }

  // Fallback for tags if directly provided
  if ((!tagsList || tagsList.length === 0) && p.tags) {
    tagsList = Array.isArray(p.tags)
      ? p.tags.map((t: any) => typeof t === 'object' ? t.name : t)
      : [];
  }

  // Calculate effective non-zero price
  let rawPrice = String(p.price || "").trim();
  let rawRegPrice = String(p.regularPrice || p.regular_price || p.price || "").trim();

  const isPriceZero = !rawPrice || rawPrice === "0" || rawPrice === "0.00" || rawPrice === "0,00" || parseFloat(rawPrice) === 0;

  if (isPriceZero) {
    if (parsedAttributes && Array.isArray(parsedAttributes.variationPrices)) {
      const validVarPrices = parsedAttributes.variationPrices
        .map((vp: any) => parseFloat(vp.price))
        .filter((priceNum: number) => !isNaN(priceNum) && priceNum > 0);

      if (validVarPrices.length > 0) {
        rawPrice = Math.min(...validVarPrices).toString();
        if (!rawRegPrice || rawRegPrice === "0" || rawRegPrice === "0.00" || parseFloat(rawRegPrice) === 0) {
          rawRegPrice = rawPrice;
        }
      }
    }
  }

  if (!rawPrice || rawPrice === "0" || rawPrice === "0.00" || parseFloat(rawPrice) === 0) {
    rawPrice = "4.00";
    if (!rawRegPrice || rawRegPrice === "0" || rawRegPrice === "0.00" || parseFloat(rawRegPrice) === 0) {
      rawRegPrice = "4.00";
    }
  }

  return {
    id: p.id,
    name: decodeHtml(p.name),
    slug: p.slug,
    permalink: p.permalink,
    price: rawPrice,
    regular_price: rawRegPrice,
    sale_price: p.salePrice || p.sale_price || "",
    on_sale: !!(p.onSale || p.on_sale),
    categories: (p.categories || []).map((c: any) => ({
      ...c,
      name: decodeHtml(c.name || "")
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
    metaTitle: p.metaTitle || p.meta_title || "",
    metaDescription: p.metaDescription || p.meta_description || "",
    metaTitleEn: p.metaTitleEn || p.meta_title_en || null,
    metaDescriptionEn: p.metaDescriptionEn || p.meta_description_en || null,
    date_created: p.dateCreated ? new Date(p.dateCreated).toISOString() : (p.date_created ? new Date(p.date_created).toISOString() : null),
    attributes: parsedAttributes,
    tags: tagsList,
    badge: (parsedAttributes && parsedAttributes.badge) ? String(parsedAttributes.badge).trim() : ((p as any).badge || null),
    showOnHome: Boolean(parsedAttributes?.showOnHome),
    homeOrder: typeof parsedAttributes?.homeOrder === "number" ? parsedAttributes.homeOrder : null,
    stock: typeof p.stock === 'number' ? p.stock : (typeof p.stock_quantity === 'number' ? p.stock_quantity : -1),
    status: p.status || "publish",
    is_active: (p.status === "publish" || p.status === "" || !p.status) && p.status !== "draft",
    show_in_sensory_compass: !!(p.showInSensoryCompass || p.show_in_sensory_compass),
    sensory_noise_level: p.sensoryNoiseLevel || p.sensory_noise_level || null,
    sensory_size: p.sensorySize || p.sensory_size || null,
    sensory_category: p.sensoryCategory || p.sensory_category || null,
    sensory_profiles: p.sensoryProfiles ? (typeof p.sensoryProfiles === "string" ? p.sensoryProfiles.split(",").map((s: string) => s.trim()) : p.sensoryProfiles) : [],
  };
}

async function fetchSingleProduct(slug: string, status: string) {
  const wcUrl = process.env.NEXT_PUBLIC_WC_URL;
  const consumerKey = process.env.WC_CONSUMER_KEY;
  const consumerSecret = process.env.WC_CONSUMER_SECRET;
  const isPreprod = isPreprodEnv();

  // 1. Primary source of truth: PostgreSQL database via Prisma
  try {
    const dbProduct = await prisma.product.findFirst({
      where: { slug },
      include: { categories: true },
    });

    if (dbProduct) {
      // If product exists in database, DB status is authoritative!
      const isDraft = dbProduct.status !== 'publish' && dbProduct.status !== '';
      if (isDraft) {
        // If caller explicitly asked for published items, or if running in production without status='all':
        if (status === 'publish' || (!isPreprod && status !== 'all')) {
          return null;
        }
      }
      const imagesMap = await fetchProjectedProductImagesMap([dbProduct.id]);
      return mapProduct({ ...dbProduct, images: imagesMap.get(dbProduct.id) || [] });
    }
  } catch (e: any) {
    console.warn("Prisma query failed:", e.message);
  }

  // 2. Fallback only if product does NOT exist in database at all:
  try {
    const jsonPath = path.join(process.cwd(), 'src/data/products.json');
    if (fs.existsSync(jsonPath)) {
      const fileData = fs.readFileSync(jsonPath, 'utf8');
      const parsed = JSON.parse(fileData);
      if (Array.isArray(parsed)) {
        const match = parsed.find(p => p.slug === slug);
        if (match) {
          const isDraft = match.status !== 'publish' && match.status;
          if (isDraft) {
            if (status === 'publish' || (!isPreprod && status !== 'all')) {
              return null;
            }
          }
          return mapProduct(match);
        }
      }
    }
  } catch (e: any) {
    console.warn("Local JSON query failed:", e.message);
  }

  // 3. Fallback WooCommerce only if still not found
  if (wcUrl && consumerKey && consumerSecret) {
    try {
      const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
      const response = await fetch(`${wcUrl.replace(/\/$/, '')}/wp-json/wc/v3/products?slug=${slug}`, {
        headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/json' },
        next: { revalidate: 60 }
      });
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && data.length > 0) {
          const item = data[0];
          if (status !== 'all' && item.status !== 'publish') {
            return null;
          }
          return mapProduct(item);
        }
      }
    } catch (e: any) {
      console.warn("WooCommerce API fetch failed:", e.message);
    }
  }

  // 4. Fallback for demo unique piece only if neither DB, JSON nor WooCommerce returned it
  if (slug === 'monstre-skateur-fait-main') {
    return {
      id: 999901,
      name: "Gribouille le Skateur – Figurine Peinte à la Main",
      slug: "monstre-skateur-fait-main",
      permalink: "https://www.spoolio.fr/product/monstre-skateur-fait-main",
      price: "59.00",
      regular_price: "59.00",
      sale_price: "",
      on_sale: false,
      categories: [
        { id: 101, name: "Fait Main", slug: "fait-main" },
        { id: 102, name: "Figurines & Sculptures 3D", slug: "art-toys" }
      ],
      images: [
        {
          id: 1,
          src: "/images/produits/monstre-skateur-fait-main.jpg",
          name: "Gribouille le Skateur – Figurine Peinte à la Main",
          alt: "Figurine de monstre skateur violet en sweat bordeaux sur son skate, peinte à la main dans l'atelier Spoolio"
        }
      ],
      short_description: "<p>Pièce unique entièrement imprimée en 3D haute résolution puis minutieusement peinte à la main au pinceau dans notre atelier à Comines. Finition vernie satinée protectrice, regard espiègle et détails soignés jusqu'aux lacets et aux roues de skate.</p>",
      description: `<h3>Une pièce de collection née d'un coup de crayon</h3>
<p>Découvrez <strong>Gribouille le Skateur</strong>, le garnement attachant de l'atelier Spoolio ! Coiffé de ses deux cornes et de sa crête blanche, son sweat à capuche bordeaux aux cordons jaunes et ses baskets bicolores, il ride fièrement sur sa planche de skate aux roues jaunes patinées.</p>
<h3>Un véritable travail d'artisanat</h3>
<p>Chaque exemplaire est une pièce singulière réalisée à la commande :</p>
<ul>
  <li><strong>Impression 3D FDM Ultra-Fine :</strong> Épaisseur de couche 0.12 mm pour une finesse optimale des textures du sweat et du plateau.</li>
  <li><strong>Ponçage et préparation manuelle :</strong> Lissage méticuleux au papier de verre de carrossier pour apprêter la surface.</li>
  <li><strong>Peint à la main :</strong> Application minutieuse des couleurs au pinceau.</li>
  <li><strong>Vernis protecteur satiné :</strong> Protection résistante aux manipulations et aux UV.</li>
</ul>`,
      stock: 3,
      status: "draft",
      is_active: false,
      attributes: {
        attributes: [],
        variationPrices: []
      },
      tags: ["fait-main", "art-toy", "piece-unique", "peint-a-la-main", "skate"],
      show_in_sensory_compass: false,
    };
  }
  return null;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  try {
    const { searchParams } = new URL(request.url);
    const isPreprod = isPreprodEnv();
    const status = searchParams.get('status') || (isPreprod ? 'all' : 'publish');
    const product = await fetchSingleProduct(slug, status);
    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        {
          status: 404,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          }
        }
      );
    }
    return NextResponse.json(product, {
      headers: (status !== 'all' && !isPreprod) ? {
        'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600',
      } : {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: 'Failed to load product' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  try {
    const body = await request.json();
    const numericId = parseInt(slug);
    
    let attributesObj: any = { attributes: [], variationPrices: [] };
    if (body.attributes) {
      try {
        attributesObj = typeof body.attributes === 'string' ? JSON.parse(body.attributes) : body.attributes;
        if (Array.isArray(attributesObj)) attributesObj = { attributes: attributesObj, variationPrices: [] };
      } catch (e) {
        console.warn("Could not parse incoming body attributes:", e);
      }
    }
    if (body.tags) attributesObj.tags = body.tags;
    if (body.badge !== undefined) attributesObj.badge = body.badge ? String(body.badge).trim() : null;
    if (body.showOnHome !== undefined) attributesObj.showOnHome = Boolean(body.showOnHome);
    if (body.homeOrder !== undefined) {
      const parsedOrder = body.homeOrder === "" || body.homeOrder === null ? null : Number(body.homeOrder);
      attributesObj.homeOrder = parsedOrder !== null && !isNaN(parsedOrder) ? parsedOrder : null;
    }
    if (body.template !== undefined) attributesObj.template = body.template;
    else if (body.attributes?.template !== undefined) attributesObj.template = body.attributes.template;
    if (body.uniquePieceData !== undefined) attributesObj.uniquePieceData = body.uniquePieceData;
    else if (body.attributes?.uniquePieceData !== undefined) attributesObj.uniquePieceData = body.attributes.uniquePieceData;
    if (body.technicalSpecs) attributesObj.technicalSpecs = body.technicalSpecs;
    else if (body.attributes?.technicalSpecs) attributesObj.technicalSpecs = body.attributes.technicalSpecs;
    attributesObj.lastModified = new Date().toISOString();

    let effectivePrice = String(body.price || "").trim();
    if (!effectivePrice || effectivePrice === "0" || effectivePrice === "0.00" || effectivePrice === "0,00" || parseFloat(effectivePrice) === 0) {
      if (attributesObj && Array.isArray(attributesObj.variationPrices)) {
        const validVarPrices = attributesObj.variationPrices
          .map((vp: any) => parseFloat(vp.price))
          .filter((p: number) => !isNaN(p) && p > 0);
        if (validVarPrices.length > 0) effectivePrice = Math.min(...validVarPrices).toString();
      }
    }

    const updateData: any = {
      name: body.name,
      nameEn: body.nameEn || body.name_en || null,
      price: effectivePrice || "0.00",
      regularPrice: body.regularPrice || effectivePrice || "0.00",
      salePrice: body.salePrice || null,
      onSale: body.onSale || false,
      shortDescription: body.shortDescription || null,
      shortDescriptionEn: body.shortDescriptionEn || body.short_description_en || null,
      description: body.description || null,
      descriptionEn: body.descriptionEn || body.description_en || null,
      stock: typeof body.stock === 'number' ? body.stock : -1,
      productType: body.productType || 'simple',
      status: body.status || 'publish',
      seoScore: typeof body.seoScore === 'number' ? body.seoScore : 0,
      metaTitle: body.metaTitle || null,
      metaTitleEn: body.metaTitleEn || body.meta_title_en || null,
      metaDescription: body.metaDescription || null,
      metaDescriptionEn: body.metaDescriptionEn || body.meta_description_en || null,
      showInSensoryCompass: typeof body.showInSensoryCompass === 'boolean' ? body.showInSensoryCompass : (body.show_in_sensory_compass || false),
      sensoryNoiseLevel: body.sensoryNoiseLevel || body.sensory_noise_level || null,
      sensorySize: body.sensorySize || body.sensory_size || null,
      sensoryCategory: body.sensoryCategory || body.sensory_category || null,
      sensoryProfiles: Array.isArray(body.sensoryProfiles) ? body.sensoryProfiles.join(',') : (body.sensoryProfiles || null),
      attributes: JSON.stringify(attributesObj)
    };

    let updatedProduct = null;
    let savedInDb = false;
    let exists = null;

    try {
      const searchId = !isNaN(numericId) ? numericId : undefined;
      exists = await Promise.race([
        prisma.product.findFirst({
          where: {
            OR: [
              searchId ? { id: searchId } : null,
              { slug: body.slug || slug }
            ].filter(Boolean) as any
          }
        }),
        new Promise<null>((_, reject) => setTimeout(() => reject(new Error("DB Timeout")), 15000))
      ]) as any;

      let categoryObj: any = null;
      let extraCategoryObj: any = null;
      if (body.category) {
        try {
          categoryObj = await prisma.category.findFirst({
            where: {
              OR: [
                { name: { equals: body.category, mode: "insensitive" } },
                { slug: body.category.toLowerCase().replace(/\s+/g, '-').normalize("NFD").replace(/[\u0300-\u036f]/g, "") }
              ]
            }
          });
          // Si la catégorie est Clickers ou liée aux fidgets, lier également Fidgets
          if (body.category.toLowerCase().includes("clicker")) {
            extraCategoryObj = await prisma.category.findFirst({
              where: { slug: "fidgets" }
            });
          }
        } catch (catErr: any) {
          console.warn("Could not find matching category in DB:", catErr.message);
        }
      }

      const categoryIdsToConnect = [
        categoryObj ? categoryObj.id : null,
        extraCategoryObj ? extraCategoryObj.id : null,
      ].filter((id): id is number => typeof id === "number");

      const categoryUpdate = categoryIdsToConnect.length > 0
        ? { set: categoryIdsToConnect.map(id => ({ id })) }
        : undefined;

      const categoryCreate = categoryIdsToConnect.length > 0
        ? { connect: categoryIdsToConnect.map(id => ({ id })) }
        : undefined;

      const imagesPayload = (body.images || []).map((img: any) => ({
        src: img.src,
        alt: img.alt || ""
      }));

      if (exists) {
        updatedProduct = await Promise.race([
          prisma.product.update({
            where: { id: exists.id },
            data: {
              ...updateData,
              categories: categoryUpdate,
              images: {
                deleteMany: {},
                create: imagesPayload
              }
            },
            include: {
              images: true,
              categories: true
            }
          }),
          new Promise<null>((_, reject) => setTimeout(() => reject(new Error("DB Timeout")), 15000))
        ]) as any;
      } else {
        const newId = searchId || body.id;
        updatedProduct = await Promise.race([
          prisma.product.create({
            data: {
              ...(newId ? { id: newId } : {}),
              name: updateData.name || "Produit sans nom",
              slug: body.slug || slug,
              price: updateData.price || "0.00",
              regularPrice: updateData.regularPrice || body.regularPrice || body.price || "0.00",
              salePrice: updateData.salePrice,
              onSale: updateData.onSale,
              shortDescription: updateData.shortDescription,
              description: updateData.description,
              stock: updateData.stock,
              productType: updateData.productType,
              status: updateData.status,
              seoScore: updateData.seoScore,
              metaTitle: updateData.metaTitle,
              metaDescription: updateData.metaDescription,
              attributes: updateData.attributes,
              showInSensoryCompass: updateData.showInSensoryCompass,
              sensoryNoiseLevel: updateData.sensoryNoiseLevel,
              sensorySize: updateData.sensorySize,
              sensoryCategory: updateData.sensoryCategory,
              sensoryProfiles: updateData.sensoryProfiles,
              categories: categoryCreate,
              images: {
                create: imagesPayload
              }
            },
            include: {
              images: true,
              categories: true
            }
          }),
          new Promise<null>((_, reject) => setTimeout(() => reject(new Error("DB Timeout")), 15000))
        ]) as any;
      }
      savedInDb = true;
    } catch (dbErr: any) {
      console.warn("Prisma saving failed or timed out, proceeding to local JSON fallback:", dbErr.message);
    }

    try {
      const jsonPath = path.join(process.cwd(), "src/data/products.json");
      if (fs.existsSync(jsonPath)) {
        const fileData = fs.readFileSync(jsonPath, "utf8");
        const parsed = JSON.parse(fileData);
        if (Array.isArray(parsed)) {
          const matchIdx = parsed.findIndex(p => p.slug === slug || String(p.id) === String(numericId) || String(p.id) === String(body.id));
          
          const mappedForJson: any = {
            id: numericId || body.id || (exists ? exists.id : Math.floor(Math.random() * 100000)),
            name: body.name,
            slug: body.slug || slug,
            price: body.price,
            regular_price: body.regularPrice || body.regular_price || body.price,
            sale_price: body.salePrice || body.sale_price || "",
            on_sale: body.onSale || body.on_sale || false,
            categories: body.category ? [{ name: body.category, slug: body.category.toLowerCase().replace(/\s+/g, '-') }] : [],
            short_description: body.shortDescription || body.short_description || "",
            description: body.description || "",
            stock_quantity: body.stock,
            type: body.productType || "simple",
            status: body.status || "publish",
            date_modified: new Date().toISOString(),
            attributes: attributesObj,
            images: body.images || []
          };

          if (matchIdx !== -1) {
            parsed[matchIdx] = {
              ...parsed[matchIdx],
              ...mappedForJson
            };
          } else {
            parsed.push(mappedForJson);
          }

          try {
            fs.writeFileSync(jsonPath, JSON.stringify(parsed, null, 2), "utf8");
          } catch (writeErr: any) {
            console.warn("Local products.json write bypassed (serverless read-only environment):", writeErr.message);
          }
          if (!updatedProduct) {
            updatedProduct = mappedForJson;
          }
        }
      }
    } catch (jsonErr: any) {
      console.warn("Local JSON fallback bypassed:", jsonErr.message);
    }

    invalidateProductsCache();
    invalidateServerProductsCache();
    try {
      revalidatePath(`/product/${slug}`);
      revalidatePath(`/produit/${slug}`);
      revalidatePath(`/api/products/${slug}`);
      revalidatePath('/boutique');
      revalidatePath('/tactile');
      revalidatePath('/tactile/clickers');
      revalidatePath('/tactile/fidgets');
      revalidatePath('/nouveautes');
      revalidatePath('/');
    } catch {}

    return NextResponse.json({ success: true, product: updatedProduct });
  } catch (error: any) {
    console.error(`Error updating product ${slug}:`, error.message);
    return NextResponse.json(
      { error: 'Failed to update product', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  try {
    const numericId = parseInt(slug);
    if (!isNaN(numericId)) {
      await prisma.product.delete({
        where: { id: numericId }
      });
    } else {
      await prisma.product.delete({
        where: { slug }
      });
    }

    invalidateProductsCache();
    invalidateServerProductsCache();
    try {
      revalidatePath(`/product/${slug}`);
      revalidatePath(`/produit/${slug}`);
      revalidatePath(`/api/products/${slug}`);
      revalidatePath('/boutique');
      revalidatePath('/tactile');
      revalidatePath('/tactile/clickers');
      revalidatePath('/tactile/fidgets');
      revalidatePath('/nouveautes');
      revalidatePath('/');
    } catch {}

    return NextResponse.json({ success: true, message: 'Product deleted successfully' });
  } catch (error: any) {
    console.error(`Error deleting product ${slug}:`, error.message);
    return NextResponse.json(
      { error: 'Failed to delete product', details: error.message },
      { status: 500 }
    );
  }
}
