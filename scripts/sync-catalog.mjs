import fs from "node:fs";
import path from "node:path";

const SITE_URL = "https://www.spoolio.fr";
const PRODUCTS_URL = `${SITE_URL}/api/products?limit=500`;
const SITEMAP_URL = `${SITE_URL}/sitemap.xml`;
const PACKS_URL = `${SITE_URL}/api/packs`;

const PRODUCTS_PATH = path.join(process.cwd(), "src/data/products.json");
const PACKS_PATH = path.join(process.cwd(), "src/data/packs.json");
const BACKUP_DIR = path.join(process.cwd(), ".backups");

const REQUIRED_PRODUCT_FIELDS = [
  "id",
  "slug",
  "name",
  "price",
  "images",
  "categories",
  "attributes",
  "description",
  "short_description",
];

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function readJsonArray(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
  return Array.isArray(parsed) ? parsed : [];
}

function backupFile(filePath, label) {
  if (!fs.existsSync(filePath)) return null;
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const target = path.join(BACKUP_DIR, `${label}.backup-${stamp()}.json`);
  fs.copyFileSync(filePath, target);
  return target;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} sur ${url}`);
  }
  return res.json();
}

async function main() {
  console.log("Lecture seule depuis", SITE_URL, "...");

  const [sitemapXml, productsRaw, packsRaw] = await Promise.all([
    fetch(SITEMAP_URL).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status} sur ${SITEMAP_URL}`);
      return r.text();
    }),
    fetchJson(PRODUCTS_URL),
    fetchJson(PACKS_URL),
  ]);

  const sitemapProductUrls = new Set(sitemapXml.match(/\/product\/[^<"]+/g) || []);
  const sitemapCount = sitemapProductUrls.size;

  const prodProducts = Array.isArray(productsRaw)
    ? productsRaw
    : productsRaw?.products || productsRaw?.data || [];

  if (!Array.isArray(prodProducts) || prodProducts.length === 0) {
    throw new Error("Réponse API produits vide — arrêt sans rien modifier.");
  }

  // 1. Vérification anti-fallback périmé
  const countDelta = Math.abs(prodProducts.length - sitemapCount);
  const hasTotalMess = prodProducts.some((p) => /total mess/i.test(String(p.name || "")));
  const hasEcureuil = prodProducts.some((p) => /ecureuil articul/i.test(String(p.name || "")));

  console.log("Vérifications anti-fallback :", {
    apiCount: prodProducts.length,
    sitemapCount,
    countDelta,
    hasTotalMess,
    hasEcureuil,
  });

  if (countDelta > 5) {
    throw new Error(
      `Incohérence entre API (${prodProducts.length}) et sitemap (${sitemapCount}) — arrêt sans rien modifier.`
    );
  }
  if (!hasTotalMess) {
    throw new Error('Produit témoin "TOTAL MESS" absent — arrêt sans rien modifier.');
  }
  if (hasEcureuil) {
    throw new Error('Ancien produit "Ecureuil articulé" présent (fallback suspect) — arrêt sans rien modifier.');
  }

  // 2. Vérification des champs utiles sur les fiches
  const missingByField = {};
  for (const field of REQUIRED_PRODUCT_FIELDS) {
    let missingCount = 0;
    for (const p of prodProducts) {
      if (p[field] === undefined || p[field] === null) missingCount++;
    }
    if (missingCount > 0) missingByField[field] = missingCount;
  }

  const withSpecs = prodProducts.filter((p) => p?.attributes?.technicalSpecs).length;
  const withOptions = prodProducts.filter(
    (p) => Array.isArray(p?.attributes?.attributes) && p.attributes.attributes.length > 0
  ).length;
  console.log("Champs fiches produits :", {
    total: prodProducts.length,
    withOptions,
    withTechnicalSpecs: withSpecs,
    missingByField: Object.keys(missingByField).length > 0 ? missingByField : "aucun",
  });

  // 3. Conservation du/des produit(s) adulte(s) locaux (absents de l'API publique)
  const oldProducts = readJsonArray(PRODUCTS_PATH);
  const oldSlugs = new Set(oldProducts.map((p) => p.slug));
  const prodSlugs = new Set(prodProducts.map((p) => p.slug));

  const preservedAdults = oldProducts.filter(
    (p) => (p.isAdult || p.is_adult) && !prodSlugs.has(p.slug)
  );
  if (preservedAdults.length > 0) {
    console.log(
      "Produits adultes conservés hors API publique :",
      preservedAdults.map((p) => p.slug)
    );
  }

  const nextProducts = [...prodProducts, ...preservedAdults];

  const addedProducts = prodProducts.filter((p) => !oldSlugs.has(p.slug));
  const removedProducts = oldProducts.filter(
    (p) => !prodSlugs.has(p.slug) && !(p.isAdult || p.is_adult)
  );

  // 4. Packs (lecture seule)
  const prodPacks = Array.isArray(packsRaw)
    ? packsRaw
    : packsRaw?.packs || packsRaw?.data || [];

  if (!Array.isArray(prodPacks) || prodPacks.length === 0) {
    throw new Error("Réponse API packs vide — arrêt sans rien modifier.");
  }

  const oldPacks = readJsonArray(PACKS_PATH);

  // 5. Sauvegardes hors git avant écriture
  const prodBackup = backupFile(PRODUCTS_PATH, "products");
  const packsBackup = backupFile(PACKS_PATH, "packs");

  fs.writeFileSync(PRODUCTS_PATH, JSON.stringify(nextProducts, null, 2), "utf8");
  fs.writeFileSync(PACKS_PATH, JSON.stringify(prodPacks, null, 2), "utf8");

  console.log("\nSynchronisation terminée (lecture seule sur la prod) :");
  console.log(`- Sauvegarde products : ${prodBackup}`);
  console.log(`- Sauvegarde packs    : ${packsBackup}`);
  console.log(`- products.json       : ${oldProducts.length} -> ${nextProducts.length} (+${addedProducts.length} ajoutés, -${removedProducts.length} retirés, ${preservedAdults.length} adulte(s) conservé(s))`);
  console.log(`- packs.json          : ${oldPacks.length} -> ${prodPacks.length}`);
  console.log("- drops.json et reviews.json : non modifiés.");
}

main().catch((err) => {
  console.error("\nSYNC ANNULÉE :", err.message);
  process.exit(1);
});
