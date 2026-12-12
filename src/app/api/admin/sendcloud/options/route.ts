import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  isSendcloudConfigured,
  getSendcloudShippingOptionsV3,
  findSendcloudServicePoint,
  parseOrderRecipientAddress,
} from "@/lib/sendcloud";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("spoolio_admin_session")?.value;
    const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";

    if (!token || !(await verifySession(token, secret))) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    }

    if (!isSendcloudConfigured()) {
      return NextResponse.json(
        {
          configured: false,
          error: "Clés API Sendcloud non configurées (SENDCLOUD_PUBLIC_KEY / SENDCLOUD_SECRET_KEY).",
        },
        { status: 200 }
      );
    }

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get("orderId");
    const weightKg = parseFloat(searchParams.get("weightKg") || "0.25") || 0.25;

    if (!orderId) {
      return NextResponse.json({ error: "orderId requis." }, { status: 400 });
    }

    let order: any = null;
    try {
      if (prisma) {
        order = await prisma.order.findUnique({ where: { id: orderId } });
      }
    } catch {}

    if (!order) {
      const jsonPath = path.join(process.cwd(), "src/data/orders.json");
      if (fs.existsSync(jsonPath)) {
        try {
          const localOrders = JSON.parse(fs.readFileSync(jsonPath, "utf-8") || "[]");
          order = localOrders.find((o: any) => o.id === orderId) || null;
        } catch {}
      }
    }

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }

    let relayObj: any = null;
    if (order.relayDetails) {
      try {
        relayObj =
          typeof order.relayDetails === "string"
            ? JSON.parse(order.relayDetails)
            : order.relayDetails;
      } catch {}
    }

    const recipient = parseOrderRecipientAddress(order);
    const isRelay = order.shippingMethod === "relay";

    // Extract relay postal code for Sendcloud service point search
    let servicePoint = null;
    let isLocker = false;
    if (isRelay) {
      const relayAddrStr = String(relayObj?.address || order.shippingAddress || "");
      const relayZipMatch = relayAddrStr.match(/\b(\d{4,5})\b/);
      const relayPostalCode = relayObj?.cp || relayObj?.zip || relayZipMatch?.[1] || recipient.postalCode;
      const relayName = String(relayObj?.name || "");
      isLocker = relayName.toLowerCase().includes("locker");

      if (relayPostalCode) {
        servicePoint = await findSendcloudServicePoint({
          country: recipient.country,
          postalCode: relayPostalCode,
          relayCode: relayObj?.id || relayObj?.code || null,
          relayName,
        });
      }
    }

    const { methods, recommendedOptionCode } = await getSendcloudShippingOptionsV3({
      toCountry: recipient.country,
      weightKg,
      isServicePoint: isRelay,
      isLocker,
    });

    return NextResponse.json({
      configured: true,
      orderId: order.id,
      shippingMethod: order.shippingMethod,
      recipient,
      servicePoint,
      methods,
      recommendedOptionCode,
    });
  } catch (e: any) {
    console.error("[Sendcloud Options Error]:", e);
    return NextResponse.json(
      { error: e.message || "Erreur lors du chargement des options Sendcloud." },
      { status: 500 }
    );
  }
}
