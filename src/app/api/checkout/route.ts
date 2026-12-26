import { NextResponse } from "next/server";
import { syncOrderToManager } from "@/lib/managerSync";
import { prisma } from "@/lib/prisma";
import { fetchProjectedProductImagesMap } from "@/lib/serverProducts";
import {
  getPackByIdFromDbStrict,
  getPackBySlugFromDbStrict,
} from "@/lib/serverPacks";
import {
  CheckoutRepository,
  CheckoutValidationError,
  DatabaseUnavailableError,
  DB_UNAVAILABLE_MESSAGE,
  parseShippingConfigFromPageContent,
  PriceMismatchError,
  resolveCheckoutOrder,
} from "@/lib/checkoutPricing";
import fs from "fs";
import path from "path";

function createPrismaCheckoutRepository(): CheckoutRepository {
  return {
    async findProductsByIds(ids: number[]) {
      const products = await prisma.product.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          regularPrice: true,
          salePrice: true,
          onSale: true,
          status: true,
          stock: true,
          productType: true,
          attributes: true,
        },
      });
      const imagesMap =
        products.length > 0
          ? await fetchProjectedProductImagesMap(products.map((p) => p.id))
          : new Map();

      return products.map((p) => ({
        ...p,
        images: (imagesMap.get(p.id) || []).map((img: { src: string }) => ({
          src: img.src,
        })),
      }));
    },

    async findProductById(id: number) {
      const product = await prisma.product.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          slug: true,
          price: true,
          regularPrice: true,
          salePrice: true,
          onSale: true,
          status: true,
          stock: true,
          productType: true,
          attributes: true,
        },
      });
      if (!product) return null;
      const imagesMap = await fetchProjectedProductImagesMap([product.id]);
      return {
        ...product,
        images: (imagesMap.get(product.id) || []).map((img: { src: string }) => ({
          src: img.src,
        })),
      };
    },

    async findPackById(id: string) {
      return getPackByIdFromDbStrict(id);
    },

    async findPackBySlug(slug: string) {
      return getPackBySlugFromDbStrict(slug);
    },

    async findShippingConfig() {
      const page = await prisma.page.findUnique({
        where: { slug: "config-shipping" },
      });
      if (!page || !page.content) {
        throw new DatabaseUnavailableError("config-shipping introuvable en base.");
      }
      return parseShippingConfigFromPageContent(page.content);
    },

    async findPromoCode(code: string) {
      const promo = await prisma.promoCode.findUnique({
        where: { code: code.toUpperCase() },
      });
      if (!promo) return null;
      return {
        id: promo.id,
        code: promo.code,
        description: promo.description,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        minOrderAmount: promo.minOrderAmount,
        maxUses: promo.maxUses,
        usedCount: promo.usedCount,
        startDate: promo.startDate,
        endDate: promo.endDate,
        isActive: promo.isActive,
      };
    },

    async findGiftCard(code: string) {
      const card = await prisma.giftCard.findUnique({
        where: { code: code.toUpperCase() },
      });
      if (!card) return null;
      return {
        id: card.id,
        code: card.code,
        initialAmount: card.initialAmount,
        remainingAmount: card.remainingAmount,
        isPaid: card.isPaid,
        isActive: card.isActive,
        expiresAt: card.expiresAt,
      };
    },

    async findLoyaltyCard(id: string) {
      const card = await prisma.loyaltyCard.findUnique({
        where: { id },
        select: { id: true, points: true },
      });
      return card;
    },

    async findActiveTombola() {
      const tombola = await prisma.tombola.findFirst({
        where: { status: "active" },
        orderBy: { createdAt: "desc" },
      });
      if (!tombola) return null;
      return {
        status: tombola.status,
        title: tombola.title,
        ticketPrice: tombola.ticketPrice,
        totalCases: tombola.totalCases,
        reservedTickets: tombola.reservedTickets,
      };
    },
  };
}

export async function POST(request: Request) {
  try {
    let payload: any;
    try {
      payload = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Requête de paiement invalide." },
        { status: 400 }
      );
    }

    const { selectedRelay, pickupSlot } = payload || {};

    const repo = createPrismaCheckoutRepository();
    const order = await resolveCheckoutOrder(
      {
        items: payload?.items,
        shippingMethod: payload?.shippingMethod,
        selectedRelay,
        pickupSlot,
        promoCode: payload?.promoCode,
        giftCardCode: payload?.giftCardCode,
      },
      repo
    );

    const {
      resolvedItems,
      checkoutPackIds,
      isPureDonation,
      shippingMethod,
      appliedPromo,
      discountAmount,
      appliedGiftCard,
      giftCardDiscount,
      totalDiscountAmount,
      shippingCost,
      finalTotal,
    } = order;

    let stripeKey = process.env.STRIPE_SECRET_KEY;
    if (stripeKey) {
      // Clean any whitespaces, tabs, carriage returns or formatting glyphs from copy-paste
      stripeKey = stripeKey.trim().replace(/[\s\r\n↵\u2195]/g, "");
    }

    // Fallback simulation in dev mode if Stripe keys are missing
    if (!stripeKey) {
      console.log("[Dev Mode] Stripe API keys are missing. Creating simulated order...");

      const orderId = `SP-${Math.floor(10000 + Math.random() * 90000)}`;

      const purchasedItems = resolvedItems.map((item, idx) => {
        const optionsText = Object.entries(item.selectedOptions || {})
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
        const name = optionsText ? `${item.name} (${optionsText})` : item.name;
        return {
          name,
          quantity: item.quantity,
          price: item.price,
          slug: item.slug || null,
          isPack: Boolean(item.isPack),
          packId: item.packId || null,
          packComponents: item.packComponents || null,
          ...(idx === 0 && appliedPromo
            ? { promoCode: appliedPromo.code, discountAmount }
            : {}),
          ...(idx === 0 && appliedGiftCard
            ? { giftCardCode: appliedGiftCard.code, giftCardDiscount }
            : {}),
        };
      });

      const newOrderData = {
        id: orderId,
        stripeSession: `sim_${orderId}`,
        email: "client-demo@spoolio.fr",
        customerName: "Jean Demo",
        items: JSON.stringify(purchasedItems),
        total: finalTotal,
        shippingCost,
        shippingMethod: isPureDonation ? "don_soutien" : shippingMethod,
        status: isPureDonation ? "don_soutien" : "attente_impression",
        relayDetails:
          !isPureDonation && shippingMethod === "relay" && selectedRelay
            ? JSON.stringify(selectedRelay)
            : null,
        pickupSlotRequested:
          !isPureDonation && shippingMethod === "pickup" ? pickupSlot : null,
        pickupStatus:
          !isPureDonation && shippingMethod === "pickup" ? "pending" : null,
        createdAt: new Date().toISOString(),
      };

      try {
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

        try {
          await syncOrderToManager(newOrderData);
        } catch (syncErr) {
          console.error("Manager sync error in simulated checkout:", syncErr);
        }
      } catch (err) {
        console.error("Failed to create simulated order in Prisma:", err);
      }

      try {
        const jsonPath = path.join(process.cwd(), "src/data/orders.json");
        let localOrders = [];
        if (fs.existsSync(jsonPath)) {
          try {
            localOrders = JSON.parse(fs.readFileSync(jsonPath, "utf-8") || "[]");
          } catch {
            localOrders = [];
          }
        }
        localOrders.unshift(newOrderData);
        fs.writeFileSync(jsonPath, JSON.stringify(localOrders, null, 2), "utf-8");
      } catch (jsonErr: any) {
        console.error("Failed to write local orders.json:", jsonErr.message);
      }

      await new Promise((resolve) => setTimeout(resolve, 800));
      return NextResponse.json({
        url: `/success?session_id=sim_${orderId}&simulated=true`,
      });
    }

    // Build Stripe line items strictly from server-resolved items & prices
    const lineItems = resolvedItems.map((item) => {
      const optionsText = Object.entries(item.selectedOptions || {})
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");

      const name = optionsText ? `${item.name} (${optionsText})` : item.name;

      return {
        price_data: {
          currency: "eur",
          product_data: {
            name,
            images: item.image && item.image.startsWith("http") ? [item.image] : [],
          },
          unit_amount: Math.round(item.unitPrice * 100), // cents from server unitPrice
        },
        quantity: item.quantity,
      };
    });

    // Add server-computed shipping cost line item if > 0
    if (!isPureDonation && shippingCost > 0) {
      const shippingLabel =
        shippingMethod === "relay"
          ? "Frais de livraison - Point Relais Mondial Relay"
          : shippingMethod === "pickup"
            ? "Frais de préparation - Retrait atelier Comines"
            : "Frais de livraison - Colissimo Domicile";

      lineItems.push({
        price_data: {
          currency: "eur",
          product_data: {
            name: shippingLabel,
            images: [],
          },
          unit_amount: Math.round(shippingCost * 100),
        },
        quantity: 1,
      });
    }

    const body = new URLSearchParams();
    body.append("mode", "payment");
    body.append(
      "success_url",
      new URL("/success?session_id={CHECKOUT_SESSION_ID}", request.url).href
    );
    body.append("cancel_url", new URL("/boutique", request.url).href);

    // Dynamic Stripe Coupon application for server-verified promo + gift card discounts
    let stripeCouponId: string | null = null;
    if (totalDiscountAmount > 0) {
      const discountLabels: string[] = [];
      if (appliedPromo && discountAmount > 0) {
        discountLabels.push(`Code ${appliedPromo.code}`);
      }
      if (appliedGiftCard && giftCardDiscount > 0) {
        discountLabels.push(`Carte ${appliedGiftCard.code}`);
      }

      const couponBody = new URLSearchParams();
      couponBody.append("duration", "once");
      couponBody.append(
        "name",
        (discountLabels.join(" + ") || "Remise Spoolio").slice(0, 40)
      );
      couponBody.append("amount_off", String(Math.round(totalDiscountAmount * 100)));
      couponBody.append("currency", "eur");

      const couponRes = await fetch("https://api.stripe.com/v1/coupons", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: couponBody.toString(),
      });

      if (!couponRes.ok) {
        console.error(
          "[Stripe Coupon Creation] Failed to create dynamic coupon:",
          await couponRes.text()
        );
        return NextResponse.json(
          { error: DB_UNAVAILABLE_MESSAGE },
          { status: 502 }
        );
      }

      const couponData = await couponRes.json();
      stripeCouponId = couponData.id;
    }

    if (stripeCouponId) {
      body.append("discounts[0][coupon]", stripeCouponId);
    } else if (!appliedPromo && !appliedGiftCard) {
      body.append("allow_promotion_codes", "true");
    }

    if (!isPureDonation) {
      if (shippingMethod !== "pickup") {
        body.append("shipping_address_collection[allowed_countries][0]", "FR");
        body.append("shipping_address_collection[allowed_countries][1]", "BE");
      }
      body.append("phone_number_collection[enabled]", "true");
    }

    // Metadata for Stripe / Boxtal / Manager webhook processing
    body.append("metadata[shipping_method]", isPureDonation ? "don_soutien" : shippingMethod);
    body.append("metadata[shipping_cost]", shippingCost.toFixed(2));
    if (appliedPromo) {
      body.append("metadata[promo_code]", appliedPromo.code);
      body.append("metadata[discount_amount]", discountAmount.toFixed(2));
    }
    if (appliedGiftCard) {
      body.append("metadata[gift_card_code]", appliedGiftCard.code);
      body.append("metadata[gift_card_discount]", giftCardDiscount.toFixed(2));
    }
    if (checkoutPackIds.length > 0) {
      body.append(
        "metadata[pack_ids]",
        Array.from(new Set(checkoutPackIds)).join(",").slice(0, 500)
      );
    }

    if (!isPureDonation) {
      if (shippingMethod === "relay" && selectedRelay) {
        body.append("metadata[relay_id]", selectedRelay.id || "");
        body.append("metadata[relay_name]", selectedRelay.name || "");
        body.append(
          "metadata[relay_address]",
          `${selectedRelay.address || ""}, ${selectedRelay.cp || ""} ${selectedRelay.ville || ""}`
        );
      }
      if (shippingMethod === "pickup" && pickupSlot) {
        body.append("metadata[pickup_slot]", String(pickupSlot));
      }
    }

    lineItems.forEach((li, index) => {
      body.append(`line_items[${index}][price_data][currency]`, li.price_data.currency);
      body.append(
        `line_items[${index}][price_data][product_data][name]`,
        li.price_data.product_data.name
      );
      if (li.price_data.product_data.images.length > 0) {
        body.append(
          `line_items[${index}][price_data][product_data][images][0]`,
          li.price_data.product_data.images[0]
        );
      }
      body.append(
        `line_items[${index}][price_data][unit_amount]`,
        li.price_data.unit_amount.toString()
      );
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
        {
          error:
            stripeSession.error?.message ||
            "Erreur Stripe lors de l'initialisation du paiement.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ url: stripeSession.url });
  } catch (e: any) {
    if (e instanceof DatabaseUnavailableError) {
      console.error("[Checkout] Database unavailable:", e.cause || e.message);
      return NextResponse.json(
        { error: DB_UNAVAILABLE_MESSAGE, code: e.code },
        { status: 503 }
      );
    }
    if (e instanceof PriceMismatchError) {
      return NextResponse.json(
        {
          error: e.message,
          code: e.code,
          priceChanged: true,
          updatedItems: e.updatedItems,
        },
        { status: 409 }
      );
    }
    if (e instanceof CheckoutValidationError) {
      return NextResponse.json(
        { error: e.message, code: e.code },
        { status: 400 }
      );
    }
    console.error("Checkout process error:", e?.message || e);
    return NextResponse.json(
      { error: DB_UNAVAILABLE_MESSAGE },
      { status: 500 }
    );
  }
}
