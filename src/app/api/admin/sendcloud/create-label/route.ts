import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  isSendcloudConfigured,
  createSendcloudShipmentV3,
  parseOrderRecipientAddress,
} from "@/lib/sendcloud";
import { sendOrderShippedEmail } from "@/lib/email";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("spoolio_admin_session")?.value;
    const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";

    if (!token || !(await verifySession(token, secret))) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    }

    if (!isSendcloudConfigured()) {
      return NextResponse.json(
        { error: "Clés API Sendcloud non configurées." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const {
      orderId,
      shippingOptionCode,
      weightKg = 0.25,
      servicePointId = null,
      markAsPacked = true,
      markAsShipped = false,
      sendEmail = false,
    } = body;

    if (!orderId || !shippingOptionCode) {
      return NextResponse.json(
        { error: "orderId et shippingOptionCode sont requis." },
        { status: 400 }
      );
    }

    let order: any = null;
    try {
      if (prisma) {
        order = await prisma.order.findUnique({ where: { id: orderId } });
      }
    } catch {}

    const jsonPath = path.join(process.cwd(), "src/data/orders.json");
    if (!order && fs.existsSync(jsonPath)) {
      try {
        const localOrders = JSON.parse(fs.readFileSync(jsonPath, "utf-8") || "[]");
        order = localOrders.find((o: any) => o.id === orderId) || null;
      } catch {}
    }

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }

    let parsedRelay: any = null;
    if (order.relayDetails) {
      try {
        parsedRelay =
          typeof order.relayDetails === "string"
            ? JSON.parse(order.relayDetails)
            : order.relayDetails;
      } catch {}
    }

    const recipient = parseOrderRecipientAddress(order);

    const created = await createSendcloudShipmentV3({
      orderId: order.id,
      recipient,
      shippingOptionCode: String(shippingOptionCode),
      weightKg: parseFloat(String(weightKg)) || 0.25,
      servicePointId: servicePointId ? Number(servicePointId) : null,
    });

    // Persist tracking number (and mark as packed "emballe" by default)
    const updateData: Record<string, any> = {};
    if (created.trackingNumber) {
      updateData.trackingNumber = created.trackingNumber;
    }
    if (markAsPacked) {
      updateData.status = "emballe";
    } else if (markAsShipped) {
      updateData.status = "expedie";
    }

    if (Object.keys(updateData).length > 0) {
      try {
        if (prisma) {
          await prisma.order.update({
            where: { id: order.id },
            data: updateData,
          });
        }
      } catch (dbErr: any) {
        console.warn("[Sendcloud] DB update warning:", dbErr?.message);
      }

      if (fs.existsSync(jsonPath)) {
        try {
          const localOrders = JSON.parse(fs.readFileSync(jsonPath, "utf-8") || "[]");
          const idx = localOrders.findIndex((o: any) => o.id === order.id);
          if (idx !== -1) {
            Object.assign(localOrders[idx], updateData);
            fs.writeFileSync(jsonPath, JSON.stringify(localOrders, null, 2), "utf-8");
          }
        } catch {}
      }
    }

    // Optionally send shipped email to customer with real tracking number
    let emailSent = false;
    if (markAsShipped && sendEmail && order.email && created.trackingNumber) {
      try {
        emailSent = await sendOrderShippedEmail({
          orderId: order.id,
          customerName: order.customerName || "Client Spoolio",
          customerEmail: order.email,
          shippingMethod: order.shippingMethod,
          relayDetails: parsedRelay,
          trackingNumber: created.trackingNumber,
        });
      } catch (emailErr: any) {
        console.error("[Sendcloud] Shipped email error:", emailErr?.message);
      }
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      parcelId: created.parcelId,
      trackingNumber: created.trackingNumber,
      trackingUrl: created.trackingUrl,
      carrierCode: created.carrierCode,
      labelUrlA4: `/api/admin/sendcloud/label?parcelId=${created.parcelId}&format=a4`,
      labelUrlA6: `/api/admin/sendcloud/label?parcelId=${created.parcelId}&format=a6`,
      emailSent,
    });
  } catch (e: any) {
    console.error("[Sendcloud Create Label Error]:", e);
    return NextResponse.json(
      { error: e.message || "Impossible de créer l'étiquette Sendcloud." },
      { status: 500 }
    );
  }
}
