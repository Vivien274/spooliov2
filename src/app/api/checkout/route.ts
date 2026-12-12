import { NextResponse } from "next/server";
import { syncOrderToManager } from "@/lib/managerSync";
import { validatePromoCodeAction } from "@/app/actions/promoActions";
import { prisma } from "@/lib/prisma";
import { getPackById, getPackBySlug } from "@/lib/serverPacks";
import { resolveVariationsPack } from "@/lib/variationsPack";
import { verifyCustomOrderToken } from "@/lib/customOrderToken";
import { DEFAULT_SHIPPING_CONFIG, ShippingConfig } from "@/types/shipping";
import fs from "fs";
import path from "path";

export async function POST(request: Request) {
  try {
    const { items, shippingMethod, selectedRelay, pickupSlot, promoCode } = await request.json();

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Le panier est vide." },
        { status: 400 }
      );
    }

    const hasAdventCalendar = items.some(
      (item: any) =>
        item.slug === "calendrier-avent" ||
        item.productId === 202612 ||
        (item.name && String(item.name).toLowerCase().includes("calendrier de l'avent")) ||
        (item.name && String(item.name).toLowerCase().includes("calendrier de l’avent"))
    );

    if (hasAdventCalendar && shippingMethod !== "pickup") {
      return NextResponse.json(
        {
          error:
            "Le Calendrier de l'Avent est uniquement disponible en retrait à domicile / atelier à Comines (la livraison n'est plus possible avant le 1er décembre).",
        },
        { status: 400 }
      );
    }

    // Server-side pack resolution: enforce the exact fixed pack price & active status stored by admin
    const resolvedItems = [];
    const checkoutPackIds: string[] = [];
    for (const rawItem of items) {
      if (rawItem.isCustomOrder) {
        const verified = verifyCustomOrderToken(String(rawItem.customOrderToken || ""));
        if (!verified) {
          return NextResponse.json(
            { error: `L'article sur-mesure "${rawItem.name || "sélectionné"}" n'est plus valide.` },
            { status: 400 }
          );
        }
        resolvedItems.push({
          ...rawItem,
          name: verified.name,
          slug: verified.id,
          price: verified.price.toFixed(2),
          selectedOptions: verified.note ? { "Précision": verified.note } : {},
          isCustomOrder: true,
        });
        continue;
      }
      if (rawItem.isPack) {
        const rawPackId = rawItem.packId ? String(rawItem.packId) : "";

        // Case 1: Product variations pack (configured directly on a product's attributes)
        if (rawPackId.startsWith("varpack-")) {
          const prodId = parseInt(rawPackId.replace("varpack-", ""), 10);
          const dbProd = !isNaN(prodId)
            ? await prisma.product.findUnique({
                where: { id: prodId },
                include: { images: true },
              })
            : null;

          const vPack = dbProd ? resolveVariationsPack(dbProd) : null;
          if (!vPack || !vPack.isAvailable) {
            return NextResponse.json(
              { error: `Le pack "${rawItem.name || "sélectionné"}" n'est plus disponible.` },
              { status: 400 }
            );
          }

          checkoutPackIds.push(vPack.packId);
          resolvedItems.push({
            ...rawItem,
            name: vPack.name,
            slug: vPack.slug,
            price: vPack.price.toFixed(2),
            image: vPack.image || rawItem.image,
            isPack: true,
            packId: vPack.packId,
            packComponents: vPack.packComponents,
          });
          continue;
        }

        // Case 2: Standalone multi-product pack from /admin/packs
        const pack =
          (rawPackId ? await getPackById(rawPackId) : null) ||
          (rawItem.slug ? await getPackBySlug(String(rawItem.slug)) : null);

        if (!pack || pack.status !== "active") {
          return NextResponse.json(
            { error: `Le pack "${rawItem.name || "sélectionné"}" n'est plus disponible.` },
            { status: 400 }
          );
        }

        checkoutPackIds.push(pack.id);
        resolvedItems.push({
          ...rawItem,
          name: pack.name,
          slug: pack.slug,
          price: pack.price.toFixed(2),
          image: pack.image || rawItem.image,
          isPack: true,
          packId: pack.id,
          packComponents: pack.items.map((it) => ({
            productId: it.productId,
            name: it.productName || `Produit #${it.productId}`,
            quantity: it.quantity,
            variant: it.variant || null,
            image: it.productImage,
            slug: it.productSlug,
          })),
        });
      } else {
        resolvedItems.push(rawItem);
      }
    }

    // Server-side verification: prevent checkout if any product or pack component is out of stock (stock === 0)
    const directProductIds = resolvedItems
      .filter((item: any) => !item.isPack && !item.isCustomOrder)
      .map((item: any) => item.productId || item.id)
      .filter((id: any) => typeof id === "number" && id > 0);

    const packComponentProductIds: number[] = [];
    resolvedItems.forEach((item: any) => {
      if (item.isPack && Array.isArray(item.packComponents)) {
        item.packComponents.forEach((c: any) => {
          if (typeof c.productId === "number" && c.productId > 0) {
            packComponentProductIds.push(c.productId);
          }
        });
      }
    });

    const allCheckProductIds = Array.from(new Set([...directProductIds, ...packComponentProductIds]));

    if (allCheckProductIds.length > 0) {
      try {
        const dbProducts = await prisma.product.findMany({
          where: { id: { in: allCheckProductIds } },
          select: { id: true, name: true, stock: true },
        });
        const outOfStockItem = dbProducts.find((p) => p.stock === 0);
        if (outOfStockItem) {
          return NextResponse.json(
            { error: `Le produit "${outOfStockItem.name}" est en rupture de stock.` },
            { status: 400 }
          );
        }
      } catch (e) {
        console.warn("[Checkout] Stock verification warning:", e);
      }
    }

    let stripeKey = process.env.STRIPE_SECRET_KEY;
    if (stripeKey) {
      // Clean any whitespaces, tabs, carriage returns or formatting glyphs from copy-paste
      stripeKey = stripeKey.trim().replace(/[\s\r\n↵\u2195]/g, "");
    }

    const isPureDonation = items.every((item: any) =>
      item.id === -1 ||
      item.id === -2 ||
      item.id === -3 ||
      (typeof item.id === "string" && item.id.startsWith("don-"))
    );

    // Compute normal items total for promo & shipping thresholds
    const normalTotal = resolvedItems
      .filter((item: any) => item.productId > 0 || item.isPack || item.isCustomOrder || (typeof item.id === "number" && item.id > 0))
      .reduce((acc: number, item: any) => acc + parseFloat(item.price) * item.quantity, 0);

    const fullCartTotal = resolvedItems.reduce(
      (acc: number, item: any) => acc + parseFloat(item.price) * item.quantity,
      0
    );

    // Server-side promo code validation
    let appliedPromo: any = null;
    let discountAmount = 0;

    if (promoCode && typeof promoCode === "string" && promoCode.trim().length > 0) {
      try {
        const promoValidation = await validatePromoCodeAction(promoCode.trim(), normalTotal || fullCartTotal);
        if (promoValidation.valid && promoValidation.promo) {
          appliedPromo = promoValidation.promo;
          discountAmount = promoValidation.discountAmount || 0;
        } else {
          console.warn("[Checkout] Promo code invalid:", promoValidation.error);
        }
      } catch (err) {
        console.error("[Checkout] Error during promo validation:", err);
      }
    }

    // Load dynamic shipping config from DB
    let shippingConfig: ShippingConfig = DEFAULT_SHIPPING_CONFIG;
    try {
      const page = await prisma.page.findUnique({
        where: { slug: "config-shipping" },
      });
      if (page && page.content) {
        const parsed = JSON.parse(page.content);
        shippingConfig = {
          freeShippingThreshold: typeof parsed.freeShippingThreshold === "number" ? parsed.freeShippingThreshold : DEFAULT_SHIPPING_CONFIG.freeShippingThreshold,
          relayShippingCost: typeof parsed.relayShippingCost === "number" ? parsed.relayShippingCost : DEFAULT_SHIPPING_CONFIG.relayShippingCost,
          homeShippingCost: typeof parsed.homeShippingCost === "number" ? parsed.homeShippingCost : DEFAULT_SHIPPING_CONFIG.homeShippingCost,
          pickupShippingCost: typeof parsed.pickupShippingCost === "number" ? parsed.pickupShippingCost : DEFAULT_SHIPPING_CONFIG.pickupShippingCost,
          enablePromoFreeShipping: typeof parsed.enablePromoFreeShipping === "boolean" ? parsed.enablePromoFreeShipping : DEFAULT_SHIPPING_CONFIG.enablePromoFreeShipping,
          shippingNotice: parsed.shippingNotice || DEFAULT_SHIPPING_CONFIG.shippingNotice,
        };
      }
    } catch (e) {
      console.warn("[Checkout] Failed to load config-shipping, using defaults", e);
    }

    const isFreeShippingByPromo = appliedPromo?.discountType === "free_shipping" && shippingConfig.enablePromoFreeShipping;
    const isFreeShipping = (normalTotal >= shippingConfig.freeShippingThreshold) || isFreeShippingByPromo;

    // Fallback simulation in dev mode if Stripe keys are missing
    if (!stripeKey) {
      console.log("[Dev Mode] Stripe API keys are missing. Creating simulated order...");

      const orderId = `SP-${Math.floor(10000 + Math.random() * 90000)}`;
      const cost = isPureDonation
        ? 0
        : shippingMethod === "pickup"
        ? (shippingConfig.pickupShippingCost || 0)
        : shippingMethod === "denmark"
        ? 10
        : isFreeShipping
        ? 0
        : shippingMethod === "relay"
        ? shippingConfig.relayShippingCost
        : shippingConfig.homeShippingCost;

      const finalTotal = Math.max(0, fullCartTotal - discountAmount + cost);

      const purchasedItems = resolvedItems.map((item: any, idx: number) => {
        const optionsText = Object.entries(item.selectedOptions || {})
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
        const name = optionsText ? `${item.name} (${optionsText})` : item.name;
        return {
          name: name,
          quantity: item.quantity,
          price: item.price,
          slug: item.slug || null,
          isPack: Boolean(item.isPack),
          packId: item.packId || null,
          packComponents: item.packComponents || null,
          ...(idx === 0 && appliedPromo ? { promoCode: appliedPromo.code, discountAmount } : {}),
        };
      });

      const newOrderData = {
        id: orderId,
        stripeSession: `sim_${orderId}`,
        email: "client-demo@spoolio.fr",
        customerName: "Jean Demo",
        items: JSON.stringify(purchasedItems),
        total: finalTotal,
        shippingCost: cost,
        shippingMethod: isPureDonation ? "don_soutien" : shippingMethod || "home",
        status: isPureDonation ? "don_soutien" : "attente_impression",
        relayDetails:
          !isPureDonation && shippingMethod === "relay" && selectedRelay
            ? JSON.stringify(selectedRelay)
            : null,
        pickupSlotRequested: !isPureDonation && shippingMethod === "pickup" ? pickupSlot : null,
        pickupStatus: !isPureDonation && shippingMethod === "pickup" ? "pending" : null,
        createdAt: new Date().toISOString(),
      };

      try {
        const { prisma } = await import("@/lib/prisma");
        await prisma.order.create({
          data: {
            id: newOrderData.id,
            stripeSession: newOrderData.stripeSession,
            email: newOrderData.email,
            customerName: newOrderData.customerName,
            items: newOrderData.items,
            total: newOrderData.total,
            shippingCost: newOrderData.shippingCost,
            shippingMethod: newOrderData.shippingMethod,
            status: newOrderData.status,
            relayDetails: newOrderData.relayDetails,
            pickupSlotRequested: newOrderData.pickupSlotRequested,
            pickupStatus: newOrderData.pickupStatus,
          },
        });

        // Sync simulated order into spoolio-manager
        try {
          await syncOrderToManager(newOrderData);
        } catch (syncErr) {
          console.error("Manager sync error in simulated checkout:", syncErr);
        }
      } catch (err) {
        console.error("Failed to create simulated order in Prisma:", err);
      }

      // Synchronize local JSON cache
      try {
        const jsonPath = path.join(process.cwd(), "src/data/orders.json");
        let localOrders = [];
        if (fs.existsSync(jsonPath)) {
          try {
            localOrders = JSON.parse(fs.readFileSync(jsonPath, "utf-8") || "[]");
          } catch (e) {
            localOrders = [];
          }
        }
        localOrders.unshift(newOrderData);
        fs.writeFileSync(jsonPath, JSON.stringify(localOrders, null, 2), "utf-8");
        console.log("Successfully persisted simulated order in local orders.json!");
      } catch (jsonErr: any) {
        console.error("Failed to write local orders.json:", jsonErr.message);
      }

      await new Promise((resolve) => setTimeout(resolve, 800));
      return NextResponse.json({ url: `/success?session_id=sim_${orderId}&simulated=true` });
    }

    // Call real Stripe REST API using native fetch
    const lineItems = resolvedItems.map((item: any) => {
      const optionsText = Object.entries(item.selectedOptions || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");

      const name = optionsText ? `${item.name} (${optionsText})` : item.name;

      return {
        price_data: {
          currency: "eur",
          product_data: {
            name: name,
            images: item.image && item.image.startsWith("http") ? [item.image] : [],
          },
          unit_amount: Math.round(parseFloat(item.price) * 100), // cents
        },
        quantity: item.quantity,
      };
    });

    // Add shipping cost line item to Stripe Checkout if applicable
    let computedShippingCost = 0;
    if (!isPureDonation && shippingMethod === "denmark") {
      computedShippingCost = 10;
      lineItems.push({
        price_data: {
          currency: "eur",
          product_data: {
            name: "Frais de livraison - International Danemark",
            images: [],
          },
          unit_amount: 1000, // 10.00 EUR fixed
        },
        quantity: 1,
      });
    } else if (!isPureDonation && shippingMethod !== "pickup" && !isFreeShipping) {
      const isRelay = shippingMethod === "relay";
      const shippingLabel = isRelay
        ? "Frais de livraison - Point Relais Mondial Relay"
        : "Frais de livraison - Colissimo Domicile";
      const shippingAmount = isRelay ? shippingConfig.relayShippingCost : shippingConfig.homeShippingCost;
      computedShippingCost = shippingAmount;

      lineItems.push({
        price_data: {
          currency: "eur",
          product_data: {
            name: shippingLabel,
            images: [],
          },
          unit_amount: Math.round(shippingAmount * 100), // cents
        },
        quantity: 1,
      });
    } else if (!isPureDonation && shippingMethod === "pickup") {
      computedShippingCost = shippingConfig.pickupShippingCost || 0;
    }

    const body = new URLSearchParams();
    body.append("mode", "payment");
    body.append("success_url", new URL("/success?session_id={CHECKOUT_SESSION_ID}", request.url).href);
    body.append("cancel_url", new URL("/boutique", request.url).href);

    // Dynamic Stripe Coupon application if a promo discount applies
    // Always apply exact amount_off computed strictly on product items (never on shipping)
    let stripeCouponId: string | null = null;
    if (appliedPromo && discountAmount > 0) {
      try {
        const couponBody = new URLSearchParams();
        couponBody.append("duration", "once");
        couponBody.append("name", `Code ${appliedPromo.code}`);
        couponBody.append("amount_off", String(Math.round(discountAmount * 100)));
        couponBody.append("currency", "eur");

        const couponRes = await fetch("https://api.stripe.com/v1/coupons", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: couponBody.toString(),
        });

        if (couponRes.ok) {
          const couponData = await couponRes.json();
          stripeCouponId = couponData.id;
        } else {
          console.warn("[Stripe Coupon Creation] Could not create dynamic coupon:", await couponRes.text());
        }
      } catch (couponErr) {
        console.error("[Stripe Coupon Error]:", couponErr);
      }
    }

    if (stripeCouponId) {
      body.append("discounts[0][coupon]", stripeCouponId);
    } else {
      // Allow customers to enter codes on Stripe page only if no Spoolio promo code was applied
      body.append("allow_promotion_codes", "true");
    }

    // Append billing & shipping address collection if delivery is required
    if (!isPureDonation && shippingMethod !== "pickup") {
      if (shippingMethod === "denmark") {
        body.append("shipping_address_collection[allowed_countries][0]", "DK");
      } else {
        body.append("shipping_address_collection[allowed_countries][0]", "FR");
        body.append("shipping_address_collection[allowed_countries][1]", "BE");
      }
      body.append("phone_number_collection[enabled]", "true");
    }

    // Append metadata to track details dynamically in Stripe/Boxtal/Manager
    body.append("metadata[shipping_method]", isPureDonation ? "don_soutien" : shippingMethod || "home");
    body.append("metadata[shipping_cost]", computedShippingCost.toFixed(2));
    if (appliedPromo) {
      body.append("metadata[promo_code]", appliedPromo.code);
      body.append("metadata[discount_amount]", discountAmount.toFixed(2));
    }
    if (checkoutPackIds.length > 0) {
      body.append("metadata[pack_ids]", Array.from(new Set(checkoutPackIds)).join(",").slice(0, 500));
    }

    if (!isPureDonation) {
      if (shippingMethod === "relay" && selectedRelay) {
        body.append("metadata[relay_id]", selectedRelay.id || "");
        body.append("metadata[relay_name]", selectedRelay.name || "");
        body.append("metadata[relay_address]", `${selectedRelay.address}, ${selectedRelay.cp} ${selectedRelay.ville}`);
      }
      if (shippingMethod === "pickup" && pickupSlot) {
        body.append("metadata[pickup_slot]", pickupSlot);
      }
    }

    // Append items parameters
    lineItems.forEach((li: any, index: number) => {
      body.append(`line_items[${index}][price_data][currency]`, li.price_data.currency);
      body.append(`line_items[${index}][price_data][product_data][name]`, li.price_data.product_data.name);
      if (li.price_data.product_data.images.length > 0) {
        body.append(`line_items[${index}][price_data][product_data][images][0]`, li.price_data.product_data.images[0]);
      }
      body.append(`line_items[${index}][price_data][unit_amount]`, li.price_data.unit_amount.toString());
      body.append(`line_items[${index}][quantity]`, li.quantity.toString());
    });

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    const stripeSession = await stripeRes.json();

    if (!stripeRes.ok) {
      console.error("[Stripe API Error]", stripeSession.error?.message || "Unknown error");
      return NextResponse.json(
        { error: stripeSession.error?.message || "Erreur Stripe lors de l'initialisation du paiement." },
        { status: 400 }
      );
    }

    return NextResponse.json({ url: stripeSession.url });
  } catch (e: any) {
    console.error("Checkout process error:", e.message || e);
    return NextResponse.json(
      { error: e.message || "Erreur de traitement de la commande." },
      { status: 500 }
    );
  }
}
