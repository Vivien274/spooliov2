import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOrderShippedEmail } from "@/lib/email";
import {
  verifySendcloudSignature,
  mapSendcloudStatusToOrderStatus,
  shouldAdvanceOrderStatus,
} from "@/lib/sendcloudWebhook";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signatureHeader = request.headers.get("sendcloud-signature");

    // Utilise le secret webhook dédié si défini, sinon la clé secrète Sendcloud existante
    const webhookSecret =
      process.env.SENDCLOUD_WEBHOOK_SECRET?.trim() ||
      process.env.SENDCLOUD_SECRET_KEY?.trim() ||
      "";

    if (webhookSecret && signatureHeader) {
      const valid = verifySendcloudSignature(rawBody, signatureHeader, webhookSecret);
      if (!valid) {
        console.warn("[Sendcloud Webhook] Signature HMAC invalide.");
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    } else if (webhookSecret && !signatureHeader) {
      console.warn("[Sendcloud Webhook] En-tête Sendcloud-Signature manquant.");
      return NextResponse.json({ error: "Missing signature" }, { status: 401 });
    }

    let payload: any;
    try {
      payload = JSON.parse(rawBody || "{}");
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const action = String(payload?.action || "");

    // Répondre OK immédiatement aux pings de test Sendcloud
    if (action === "integration_connected" || action === "ping" || !payload?.parcel) {
      return NextResponse.json({ ok: true, ignored: true, action });
    }

    const parcel = payload.parcel;
    const trackingNumber = String(parcel?.tracking_number || "").trim();
    const orderNumber = String(parcel?.order_number || "").trim();
    const statusId =
      typeof parcel?.status?.id === "number" ? parcel.status.id : null;
    const statusMessage = String(parcel?.status?.message || "").trim();

    const mappedStatus = mapSendcloudStatusToOrderStatus(statusId, statusMessage);

    // Retrouver la commande (priorité à order_number = Order.id, sinon par trackingNumber)
    let order = null;
    if (orderNumber) {
      order = await prisma.order.findUnique({ where: { id: orderNumber } });
    }
    if (!order && trackingNumber) {
      order = await prisma.order.findFirst({ where: { trackingNumber } });
    }

    if (!order) {
      console.info(
        `[Sendcloud Webhook] Aucune commande trouvée pour order_number=${orderNumber} tracking=${trackingNumber}`
      );
      return NextResponse.json({
        ok: true,
        matched: false,
        statusId,
        statusMessage,
      });
    }

    const previousStatus = order.status;
    const canAdvance = shouldAdvanceOrderStatus(previousStatus, mappedStatus);

    const updateData: { status?: string; trackingNumber?: string } = {};
    if (canAdvance && mappedStatus) {
      updateData.status = mappedStatus;
    }
    if (trackingNumber && !order.trackingNumber) {
      updateData.trackingNumber = trackingNumber;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.order.update({
        where: { id: order.id },
        data: updateData,
      });
    }

    // Envoyer l'e-mail client "Commande expédiée" uniquement lors du passage en "expedie"
    // (évite tout doublon si la commande était déjà "expedie" ou "livre")
    let emailSent = false;
    const effectiveTracking = trackingNumber || order.trackingNumber || "";
    if (
      canAdvance &&
      mappedStatus === "expedie" &&
      previousStatus !== "expedie" &&
      previousStatus !== "livre" &&
      order.email &&
      effectiveTracking
    ) {
      let parsedRelay = null;
      if (order.relayDetails) {
        try {
          parsedRelay = JSON.parse(order.relayDetails);
        } catch {
          parsedRelay = null;
        }
      }

      try {
        emailSent = await sendOrderShippedEmail({
          orderId: order.id,
          customerName: order.customerName || "Client Spoolio",
          customerEmail: order.email,
          shippingMethod: order.shippingMethod,
          relayDetails: parsedRelay,
          trackingNumber: effectiveTracking,
        });
      } catch (emailErr: any) {
        console.error(
          "[Sendcloud Webhook] Erreur envoi email expédié:",
          emailErr?.message || emailErr
        );
      }
    }

    console.info(
      `[Sendcloud Webhook] order=${order.id} ${previousStatus} -> ${updateData.status || previousStatus} (sendcloud: ${statusId} "${statusMessage}") emailSent=${emailSent}`
    );

    return NextResponse.json({
      ok: true,
      matched: true,
      orderId: order.id,
      previousStatus,
      nextStatus: updateData.status || previousStatus,
      emailSent,
    });
  } catch (err: any) {
    console.error("[Sendcloud Webhook] Error:", err?.message || err);
    return NextResponse.json(
      { error: err?.message || "Webhook error" },
      { status: 500 }
    );
  }
}
