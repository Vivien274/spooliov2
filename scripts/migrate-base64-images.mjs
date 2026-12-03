#!/usr/bin/env node
/**
 * Migrate inline base64 images stored in PostgreSQL ("ProductImage".src)
 * to Supabase Storage ("spoolio-uploads" bucket) so they never consume
 * Postgres Shared Pooler egress again.
 *
 * Usage:
 *   node scripts/migrate-base64-images.mjs [--dry-run]
 */

import fs from "fs";
import { PrismaClient } from "@prisma/client";
import { createClient } from "@supabase/supabase-js";

// Load .env.local then .env without external dependencies
for (const envFile of [".env.local", ".env"]) {
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    }
  }
}

const isDryRun = process.argv.includes("--dry-run");
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!process.env.DATABASE_URL) {
  console.error("Missing DATABASE_URL");
  process.exit(1);
}
if (!supabaseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const prisma = new PrismaClient();
const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const MIME_TO_EXT = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

async function main() {
  const rows = await prisma.$queryRawUnsafe(`
    SELECT id, "productId", src
    FROM "ProductImage"
    WHERE src LIKE 'data:image/%'
    ORDER BY id ASC
  `);

  console.log(`Found ${rows.length} base64 ProductImage row(s)${isDryRun ? " [DRY RUN]" : ""}.`);
  if (rows.length === 0) return;

  let migrated = 0;
  let failed = 0;
  let bytesFreed = 0;

  for (const row of rows) {
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(row.src);
    if (!match) {
      console.warn(`Skipping ProductImage #${row.id}: unrecognized data URI format`);
      failed++;
      continue;
    }

    const [, mimeType, base64Data] = match;
    const ext = MIME_TO_EXT[mimeType.toLowerCase()] || "bin";
    const buffer = Buffer.from(base64Data, "base64");
    const objectPath = `migrated/product-${row.productId}-img-${row.id}.${ext}`;

    if (isDryRun) {
      console.log(`[DRY RUN] #${row.id} (${(row.src.length / 1024).toFixed(1)} KB base64 -> ${(buffer.length / 1024).toFixed(1)} KB ${mimeType}) -> ${objectPath}`);
      bytesFreed += row.src.length;
      migrated++;
      continue;
    }

    const { error: uploadError } = await supabase.storage
      .from("spoolio-uploads")
      .upload(objectPath, buffer, {
        contentType: mimeType,
        cacheControl: "31536000",
        upsert: true,
      });

    if (uploadError) {
      console.error(`Failed upload for ProductImage #${row.id}: ${uploadError.message}`);
      failed++;
      continue;
    }

    const { data: pubData } = supabase.storage
      .from("spoolio-uploads")
      .getPublicUrl(objectPath);

    await prisma.productImage.update({
      where: { id: row.id },
      data: { src: pubData.publicUrl },
    });

    bytesFreed += row.src.length;
    migrated++;
    if (migrated % 10 === 0 || migrated === rows.length) {
      console.log(`Migrated ${migrated}/${rows.length} images...`);
    }
  }

  console.log(
    `Done! Migrated: ${migrated}, Failed: ${failed}, Base64 removed from Postgres: ${(bytesFreed / 1024 / 1024).toFixed(2)} MB.`
  );
}

main()
  .catch((err) => {
    console.error("Migration error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
