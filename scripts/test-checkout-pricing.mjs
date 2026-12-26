#!/usr/bin/env node
/**
 * Suite de tests simulés (100 % en mémoire : aucune écriture DB, aucun appel Stripe)
 * pour la validation et le recalcul serveur des prix dans src/lib/checkoutPricing.ts.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function findNodeModulesDir() {
  const candidates = [
    path.join(repoRoot, "node_modules"),
    path.resolve(repoRoot, "..", "SpoolioV2", "node_modules"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, ".bin", "tsc"))) return c;
  }
  throw new Error("node_modules introuvable pour compiler checkoutPricing.ts.");
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "spoolio-checkout-pricing-"));

try {
  const nodeModulesDir = findNodeModulesDir();
  const tscBin = path.join(nodeModulesDir, ".bin", "tsc");
  execFileSync(
    tscBin,
    [
      "--target",
      "ES2022",
      "--module",
      "commonjs",
      "--moduleResolution",
      "node",
      "--esModuleInterop",
      "--skipLibCheck",
      "--typeRoots",
      path.join(nodeModulesDir, "@types"),
      "--outDir",
      tmpDir,
      path.join(repoRoot, "src", "lib", "checkoutPricing.ts"),
    ],
    { cwd: repoRoot, stdio: "pipe" }
  );

  const require = createRequire(import.meta.url);
  const pricing = require(path.join(tmpDir, "lib", "checkoutPricing.js"));
  const {
    resolveCheckoutOrder,
    CheckoutValidationError,
    DatabaseUnavailableError,
    PriceMismatchError,
    DB_UNAVAILABLE_MESSAGE,
  } = pricing;

  // --- Jeu de données simulées (en mémoire uniquement) ---
  const SHIPPING_CONFIG_35 = {
    freeShippingThreshold: 35.0,
    relayShippingCost: 3.9,
    homeShippingCost: 4.9,
    pickupShippingCost: 0.0,
    enablePromoFreeShipping: true,
    shippingNotice: "Fabriqué à Comines",
  };

  const MOCK_PRODUCTS = [
    {
      id: 101,
      name: "Marcelo – Vase sculptural visage",
      slug: "marcelo-vase",
      price: "12.00",
      regularPrice: "12.00",
      salePrice: null,
      onSale: false,
      status: "publish",
      stock: -1,
      productType: "variable",
      attributes: JSON.stringify({
        attributes: [
          { name: "Couleur", options: ["Orange", "Noir", "Blanc"] },
          { name: "Taille", options: ["Standard", "Grand"] },
        ],
        variationPrices: [
          { combination: { Taille: "Standard" }, price: "12.00" },
          { combination: { Taille: "Grand" }, price: "18.00" },
        ],
        waterproofOption: {
          enabled: true,
          extraPrice: 5,
          standardLabel: "Version standard (non étanche)",
          waterproofLabel: "Version étanche (résine)",
        },
      }),
      images: [{ src: "https://cdn.spoolio.fr/marcelo.jpg" }],
    },
    {
      id: 102,
      name: "Sardine Club – Porte-clés",
      slug: "sardine-club",
      price: "12.50",
      regularPrice: "12.50",
      salePrice: null,
      onSale: false,
      status: "publish",
      stock: 5,
      productType: "simple",
      attributes: JSON.stringify({
        attributes: [{ name: "Couleur", options: ["Bleu", "Argent"] }],
      }),
      images: [{ src: "https://cdn.spoolio.fr/sardine.jpg" }],
    },
    {
      id: 103,
      name: "Mini Pots Visages",
      slug: "mini-pots-visages",
      price: "10.00",
      regularPrice: "10.00",
      salePrice: null,
      onSale: false,
      status: "publish",
      stock: -1,
      productType: "variable",
      attributes: JSON.stringify({
        attributes: [{ name: "Visage", options: ["Souriant", "Boudeur", "Surpris"] }],
        variationsPack: {
          enabled: true,
          price: 24.0,
          attributeName: "Visage",
          label: "Pack 3 Mini Pots Visages",
        },
      }),
      images: [{ src: "https://cdn.spoolio.fr/minipots.jpg" }],
    },
    {
      id: 104,
      name: "Produit Retiré Brouillon",
      slug: "produit-retire",
      price: "15.00",
      status: "draft",
      stock: 10,
      attributes: null,
      images: [],
    },
    {
      id: 105,
      name: "Produit En Rupture",
      slug: "produit-rupture",
      price: "14.00",
      status: "publish",
      stock: 0,
      attributes: null,
      images: [],
    },
    {
      id: 106,
      name: "Objet En Promo",
      slug: "objet-promo",
      price: "12.00",
      regularPrice: "12.00",
      salePrice: "9.50",
      onSale: true,
      status: "publish",
      stock: -1,
      attributes: null,
      images: [],
    },
  ];

  const MOCK_PACKS = [
    {
      id: "pack-duo-pop",
      name: "Pack Duo Pop",
      slug: "pack-duo-pop",
      price: 22.0,
      status: "active",
      image: "https://cdn.spoolio.fr/pack-duo.jpg",
      items: [
        { productId: 101, quantity: 1 },
        { productId: 102, quantity: 1 },
      ],
    },
    {
      id: "pack-avec-rupture",
      name: "Pack Avec Rupture",
      slug: "pack-avec-rupture",
      price: 20.0,
      status: "active",
      items: [
        { productId: 101, quantity: 1 },
        { productId: 105, quantity: 1 },
      ],
    },
  ];

  const MOCK_PROMOS = {
    BIENVENUE10: {
      id: "promo-1",
      code: "BIENVENUE10",
      discountType: "percentage",
      discountValue: 10,
      minOrderAmount: 0,
      maxUses: 100,
      usedCount: 5,
      isActive: true,
    },
    MOINS5: {
      id: "promo-2",
      code: "MOINS5",
      discountType: "fixed",
      discountValue: 5,
      minOrderAmount: 20,
      maxUses: null,
      usedCount: 0,
      isActive: true,
    },
    PORTOFFERT: {
      id: "promo-3",
      code: "PORTOFFERT",
      discountType: "free_shipping",
      discountValue: 0,
      minOrderAmount: 0,
      maxUses: null,
      usedCount: 0,
      isActive: true,
    },
    EXPIRE: {
      id: "promo-4",
      code: "EXPIRE",
      discountType: "percentage",
      discountValue: 20,
      minOrderAmount: 0,
      maxUses: null,
      usedCount: 0,
      endDate: "2020-01-01T00:00:00.000Z",
      isActive: true,
    },
  };

  const MOCK_GIFT_CARDS = {
    "SPOOL-GC-20": {
      id: "gc-1",
      code: "SPOOL-GC-20",
      initialAmount: 20,
      remainingAmount: 20,
      isPaid: true,
      isActive: true,
      expiresAt: null,
    },
    "SPOOL-GC-UNPAID": {
      id: "gc-2",
      code: "SPOOL-GC-UNPAID",
      initialAmount: 30,
      remainingAmount: 30,
      isPaid: false,
      isActive: true,
      expiresAt: null,
    },
  };

  const MOCK_LOYALTY_CARDS = {
    "card-rich": { id: "card-rich", points: 45 },
    "card-low": { id: "card-low", points: 10 },
  };

  function makeRepo(overrides = {}) {
    return {
      async findProductsByIds(ids) {
        return MOCK_PRODUCTS.filter((p) => ids.includes(p.id));
      },
      async findProductById(id) {
        return MOCK_PRODUCTS.find((p) => p.id === id) || null;
      },
      async findPackById(id) {
        return MOCK_PACKS.find((p) => p.id === id) || null;
      },
      async findPackBySlug(slug) {
        return MOCK_PACKS.find((p) => p.slug === slug) || null;
      },
      async findShippingConfig() {
        return SHIPPING_CONFIG_35;
      },
      async findPromoCode(code) {
        return MOCK_PROMOS[code.toUpperCase()] || null;
      },
      async findGiftCard(code) {
        return MOCK_GIFT_CARDS[code.toUpperCase()] || null;
      },
      async findLoyaltyCard(id) {
        return MOCK_LOYALTY_CARDS[id] || null;
      },
      async findActiveTombola() {
        return {
          status: "active",
          title: "Tombola Test",
          ticketPrice: 2.0,
          totalCases: 40,
          reservedTickets: [7],
        };
      },
      ...overrides,
    };
  }

  const RELAY = {
    id: "MR-59560",
    name: "Tabac Comines",
    address: "12 Grand Place",
    cp: "59560",
    ville: "Comines",
  };

  const results = [];

  async function runTest(name, fn) {
    try {
      await fn();
      results.push({ name, ok: true });
      console.log(`✅ PASS — ${name}`);
    } catch (err) {
      results.push({ name, ok: false, err });
      console.error(`❌ FAIL — ${name}`);
      console.error("  ", err);
    }
  }

  // 1. Prix modifié côté navigateur
  await runTest("Prix modifié (0,01 € envoyé pour Marcelo 12 €) -> 409 + mise à jour panier", async () => {
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [
              {
                id: "101-Couleur:Orange",
                productId: 101,
                slug: "marcelo-vase",
                quantity: 1,
                selectedOptions: { Couleur: "Orange" },
                displayedPrice: "0.01",
              },
            ],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => {
        assert.ok(err instanceof PriceMismatchError);
        assert.equal(err.status, 409);
        assert.equal(err.updatedItems.length, 1);
        assert.equal(err.updatedItems[0].oldPrice, "0.01");
        assert.equal(err.updatedItems[0].newPrice, "12.00");
        return true;
      }
    );
  });

  await runTest("Requête directe sans displayedPrice -> facture strictement 12,00 € depuis la base", async () => {
    const res = await resolveCheckoutOrder(
      {
        items: [
          {
            productId: 101,
            quantity: 1,
            selectedOptions: { Couleur: "Orange" },
          },
        ],
        shippingMethod: "pickup",
      },
      makeRepo()
    );
    assert.equal(res.resolvedItems[0].price, "12.00");
    assert.equal(res.finalTotal, 12.0);
  });

  await runTest("Produit en promo en base (9,50 € vs 12 € en panier) -> 409 vers 9,50 €", async () => {
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [{ productId: 106, quantity: 1, displayedPrice: "12.00" }],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => {
        assert.ok(err instanceof PriceMismatchError);
        assert.equal(err.updatedItems[0].newPrice, "9.50");
        return true;
      }
    );
  });

  // 2. Quantités invalides
  await runTest("Quantité négative (-2), nulle (0), décimale (1.5), excessive (150) -> 400", async () => {
    for (const badQty of [-2, 0, 1.5, NaN, "2", 150]) {
      await assert.rejects(
        () =>
          resolveCheckoutOrder(
            {
              items: [{ productId: 101, quantity: badQty, selectedOptions: { Couleur: "Orange" } }],
              shippingMethod: "pickup",
            },
            makeRepo()
          ),
        (err) => err instanceof CheckoutValidationError && err.status === 400
      );
    }
  });

  // 3. Options inventées
  await runTest("Option inventée (clé inconnue, valeur inconnue, étanche sur porte-clés) -> 400", async () => {
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [
              {
                productId: 101,
                quantity: 1,
                selectedOptions: { Couleur: "Orange", RemisePirate: "-90%" },
              },
            ],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );

    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [
              {
                productId: 101,
                quantity: 1,
                selectedOptions: { Couleur: "LicorneInvisible" },
              },
            ],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );

    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [
              {
                productId: 102,
                quantity: 1,
                selectedOptions: { "Étanchéité": "Version étanche (résine)" },
              },
            ],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );
  });

  // 4. Produit retiré / brouillon / inexistant / rupture
  await runTest("Produit retiré (draft), inexistant ou en rupture (stock 0 / insuffisant) -> 400", async () => {
    // Draft
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          { items: [{ productId: 104, quantity: 1 }], shippingMethod: "pickup" },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );
    // Inexistant
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          { items: [{ productId: 999999, quantity: 1 }], shippingMethod: "pickup" },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );
    // Rupture stock = 0
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          { items: [{ productId: 105, quantity: 1 }], shippingMethod: "pickup" },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );
    // Quantité > stock disponible (5)
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          { items: [{ productId: 102, quantity: 6 }], shippingMethod: "pickup" },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );
  });

  // 5. Option étanche (+5 €) et variationPrices
  await runTest("Option étanche +5 € (Marcelo 12 € -> 17 € ; Grand 18 € -> 23 € ; fraude 12 € -> 409)", async () => {
    const res = await resolveCheckoutOrder(
      {
        items: [
          {
            productId: 101,
            quantity: 1,
            selectedOptions: {
              Couleur: "Orange",
              "Étanchéité": "Version étanche (résine)",
            },
            displayedPrice: "17.00",
          },
        ],
        shippingMethod: "pickup",
      },
      makeRepo()
    );
    assert.equal(res.resolvedItems[0].unitPrice, 17.0);
    assert.equal(res.finalTotal, 17.0);

    const resGrand = await resolveCheckoutOrder(
      {
        items: [
          {
            productId: 101,
            quantity: 1,
            selectedOptions: {
              Couleur: "Noir",
              Taille: "Grand",
              "Étanchéité": "Version étanche (résine)",
            },
            displayedPrice: "23.00",
          },
        ],
        shippingMethod: "pickup",
      },
      makeRepo()
    );
    assert.equal(resGrand.resolvedItems[0].unitPrice, 23.0);

    // Tentative de payer 12 € en cochant étanche -> 409 vers 17.00
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [
              {
                productId: 101,
                quantity: 1,
                selectedOptions: {
                  Couleur: "Orange",
                  "Étanchéité": "Version étanche (résine)",
                },
                displayedPrice: "12.00",
              },
            ],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof PriceMismatchError && err.updatedItems[0].newPrice === "17.00"
    );
  });

  // 6. Code promo
  await runTest("Code promo (-10 %, -5 €, free_shipping, expiré, seuil min, impact sur seuil 35 €)", async () => {
    // 36 € - 10% = 32.40 € (< 35 € -> port domicile 4,90 € facturé !)
    const res10 = await resolveCheckoutOrder(
      {
        items: [{ productId: 101, quantity: 3, selectedOptions: { Couleur: "Orange" }, displayedPrice: "12.00" }],
        shippingMethod: "home",
        promoCode: "bienvenue10",
      },
      makeRepo()
    );
    assert.equal(res10.normalTotal, 36.0);
    assert.equal(res10.discountAmount, 3.6);
    assert.equal(res10.isFreeShipping, false);
    assert.equal(res10.shippingCost, 4.9);
    assert.equal(res10.finalTotal, 37.3);

    // MOINS5 avec panier 24 € -> remise 5 €
    const resFixed = await resolveCheckoutOrder(
      {
        items: [{ productId: 101, quantity: 2, displayedPrice: "12.00" }],
        shippingMethod: "pickup",
        promoCode: "MOINS5",
      },
      makeRepo()
    );
    assert.equal(resFixed.discountAmount, 5.0);
    assert.equal(resFixed.finalTotal, 19.0);

    // MOINS5 sous minOrderAmount (12 € < 20 €) -> 400
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [{ productId: 101, quantity: 1, displayedPrice: "12.00" }],
            shippingMethod: "pickup",
            promoCode: "MOINS5",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );

    // PORTOFFERT sous 35 € -> port 0 €
    const resFreeShip = await resolveCheckoutOrder(
      {
        items: [{ productId: 101, quantity: 1, displayedPrice: "12.00" }],
        shippingMethod: "home",
        promoCode: "PORTOFFERT",
      },
      makeRepo()
    );
    assert.equal(resFreeShip.shippingCost, 0);
    assert.equal(resFreeShip.finalTotal, 12.0);

    // Code expiré -> 400
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [{ productId: 101, quantity: 1, displayedPrice: "12.00" }],
            shippingMethod: "pickup",
            promoCode: "EXPIRE",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );
  });

  // 7. Packs (variation pack + pack autonome, composants vérifiés)
  await runTest("Packs (varpack-103 à 24 €, pack-duo-pop à 22 €, fraude prix -> 409, composant rupture -> 400)", async () => {
    const resVarPack = await resolveCheckoutOrder(
      {
        items: [{ isPack: true, packId: "varpack-103", quantity: 1, displayedPrice: "24.00" }],
        shippingMethod: "pickup",
      },
      makeRepo()
    );
    assert.equal(resVarPack.resolvedItems[0].unitPrice, 24.0);
    assert.deepEqual(resVarPack.checkoutPackIds, ["varpack-103"]);

    const resStandalone = await resolveCheckoutOrder(
      {
        items: [{ isPack: true, packId: "pack-duo-pop", quantity: 1, displayedPrice: "22.00" }],
        shippingMethod: "pickup",
      },
      makeRepo()
    );
    assert.equal(resStandalone.resolvedItems[0].unitPrice, 22.0);
    assert.equal(resStandalone.resolvedItems[0].packComponents.length, 2);

    // Fraude prix sur pack -> 409 vers 22.00
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [{ isPack: true, packId: "pack-duo-pop", quantity: 1, displayedPrice: "5.00" }],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof PriceMismatchError && err.updatedItems[0].newPrice === "22.00"
    );

    // Pack dont un composant est en rupture (stock 0) -> 400
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [{ isPack: true, packId: "pack-avec-rupture", quantity: 1, displayedPrice: "20.00" }],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );
  });

  // 8. Livraison sous et au-dessus de 35 € + anti-usurpation don
  await runTest("Livraison sous 35 € (3,90 € relais / 4,90 € domicile / 0 € retrait) et >= 35 € (offerte)", async () => {
    // 24 € (< 35 €)
    const relayUnder = await resolveCheckoutOrder(
      {
        items: [{ productId: 101, quantity: 2, displayedPrice: "12.00" }],
        shippingMethod: "relay",
        selectedRelay: RELAY,
      },
      makeRepo()
    );
    assert.equal(relayUnder.isFreeShipping, false);
    assert.equal(relayUnder.shippingCost, 3.9);
    assert.equal(relayUnder.finalTotal, 27.9);

    const homeUnder = await resolveCheckoutOrder(
      {
        items: [{ productId: 101, quantity: 2, displayedPrice: "12.00" }],
        shippingMethod: "home",
      },
      makeRepo()
    );
    assert.equal(homeUnder.shippingCost, 4.9);
    assert.equal(homeUnder.finalTotal, 28.9);

    // 36 € (>= 35 €) -> livraison offerte
    const homeOver = await resolveCheckoutOrder(
      {
        items: [{ productId: 101, quantity: 3, displayedPrice: "12.00" }],
        shippingMethod: "home",
      },
      makeRepo()
    );
    assert.equal(homeOver.isFreeShipping, true);
    assert.equal(homeOver.shippingCost, 0);
    assert.equal(homeOver.finalTotal, 36.0);

    // Tentative de falsifier id="don-hack" sur un vrai produit -> port facturé normalement
    const fakeDon = await resolveCheckoutOrder(
      {
        items: [{ id: "don-hack", productId: 101, quantity: 1, displayedPrice: "12.00" }],
        shippingMethod: "home",
      },
      makeRepo()
    );
    assert.equal(fakeDon.isPureDonation, false);
    assert.equal(fakeDon.shippingCost, 4.9);
  });

  // 9. Base de données indisponible (aucun secours JSON, packs compris)
  await runTest("Base indisponible (shipping / produits / packs / promo) -> 503 + message exact", async () => {
    const dbErr = new Error("connect ETIMEDOUT supabase");

    for (const brokenKey of ["findShippingConfig", "findProductsByIds", "findPackById", "findPromoCode"]) {
      const payload =
        brokenKey === "findPackById"
          ? {
              items: [{ isPack: true, packId: "pack-duo-pop", quantity: 1, displayedPrice: "22.00" }],
              shippingMethod: "pickup",
            }
          : {
              items: [{ productId: 101, quantity: 1, displayedPrice: "12.00" }],
              shippingMethod: "pickup",
              ...(brokenKey === "findPromoCode" ? { promoCode: "BIENVENUE10" } : {}),
            };

      await assert.rejects(
        () =>
          resolveCheckoutOrder(
            payload,
            makeRepo({
              [brokenKey]: async () => {
                throw dbErr;
              },
            })
          ),
        (err) => {
          assert.ok(err instanceof DatabaseUnavailableError, `attendu DatabaseUnavailableError sur ${brokenKey}`);
          assert.equal(err.status, 503);
          assert.equal(err.message, DB_UNAVAILABLE_MESSAGE);
          assert.equal(err.message, "Petit souci technique, réessaie dans un instant.");
          return true;
        }
      );
    }
  });

  // 10. Bonus : Fidélité, Carte cadeau & Dons
  await runTest("Fidélité (points vérifiés en base), carte cadeau et dons (-1 arrondi, -2 café, -3 libre)", async () => {
    // Fidélité points insuffisants -> 400
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [
              { productId: 101, quantity: 1, displayedPrice: "12.00" },
              {
                productId: -9920,
                quantity: 1,
                isLoyaltyReward: true,
                rewardPointsCost: 20,
                loyaltyCardId: "card-low",
              },
            ],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );

    // Fidélité points suffisants + carte cadeau 20 €
    const resLoyaltyAndGc = await resolveCheckoutOrder(
      {
        items: [
          { productId: 102, quantity: 2, displayedPrice: "12.50" }, // 25.00 €
          {
            productId: -9920,
            quantity: 1,
            isLoyaltyReward: true,
            rewardPointsCost: 20,
            loyaltyCardId: "card-rich",
          },
        ],
        shippingMethod: "pickup",
        giftCardCode: "SPOOL-GC-20",
      },
      makeRepo()
    );
    assert.equal(resLoyaltyAndGc.normalTotal, 25.0);
    assert.equal(resLoyaltyAndGc.giftCardDiscount, 20.0);
    assert.equal(resLoyaltyAndGc.finalTotal, 5.0);

    // Don libre négatif -> 400
    await assert.rejects(
      () =>
        resolveCheckoutOrder(
          {
            items: [{ productId: -3, quantity: 1, donationAmount: "-50" }],
            shippingMethod: "pickup",
          },
          makeRepo()
        ),
      (err) => err instanceof CheckoutValidationError && err.status === 400
    );

    // Arrondi solidaire recalculé serveur (12,50 € -> +0,50 €)
    const resRoundUp = await resolveCheckoutOrder(
      {
        items: [
          { productId: 102, quantity: 1, displayedPrice: "12.50" },
          { productId: -1, quantity: 1, displayedPrice: "0.50" },
        ],
        shippingMethod: "pickup",
      },
      makeRepo()
    );
    assert.equal(resRoundUp.fullCartTotal, 13.0);
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\nRésumé : ${results.length - failed.length}/${results.length} tests réussis.`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
