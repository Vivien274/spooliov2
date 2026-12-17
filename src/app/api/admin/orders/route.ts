import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { cookies } from "next/headers";
import { sendOrderShippedEmail, sendPickupSlotConfirmedEmail, sendPickupSlotProposedEmail } from "@/lib/email";
import { fetchStripeSessionAddress } from "@/lib/stripeAddress";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

// GET: Retrieve all orders (Admin only)
export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("spoolio_admin_session")?.value;
    const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";
    
    if (!token || !(await verifySession(token, secret))) {
      return NextResponse.json(
        { error: "Accès refusé. Veuillez vous connecter." },
        { status: 401 }
      );
    }

    const jsonPath = path.join(process.cwd(), 'src/data/orders.json');
    let orders: any[] = [];

    // Timeout Promise at 2500ms
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Prisma Query Timeout (2500ms)")), 2500)
    );

    try {
      console.log("Fetching orders from Prisma Database...");
      orders = await Promise.race([
        prisma.order.findMany({
          orderBy: {
            createdAt: "desc"
          }
        }),
        timeoutPromise
      ]);

      // Cache to local JSON async
      try {
        fs.writeFileSync(jsonPath, JSON.stringify(orders, null, 2), 'utf-8');
      } catch (err) {
        console.warn("Could not cache orders to local JSON:", err);
      }
    } catch (dbErr: any) {
      console.warn("Database failed or timed out. Falling back to local orders.json:", dbErr.message);
      
      if (fs.existsSync(jsonPath)) {
        try {
          const fileData = fs.readFileSync(jsonPath, 'utf-8');
          orders = JSON.parse(fileData || "[]");
        } catch (jsonErr: any) {
          console.error("Failed to parse local orders.json:", jsonErr.message);
          orders = [];
        }
      } else {
        orders = [];
      }
    }

    // Auto-recover missing shipping addresses from Stripe for existing orders
    let hasRecoveredAddress = false;
    for (const o of orders) {
      if ((!o.shippingAddress || o.shippingAddress === "aucune adresse enregistrée...") && o.stripeSession && o.shippingMethod !== "pickup") {
        try {
          const recovered = await fetchStripeSessionAddress(o.stripeSession, o.customerName, o.shippingMethod);
          if (recovered) {
            console.log(`[Admin Order Fix] Auto-recovered shipping address for order ${o.id}:`, recovered);
            o.shippingAddress = recovered;
            hasRecoveredAddress = true;

            // Update database async
            try {
              await prisma.order.update({
                where: { id: o.id },
                data: { shippingAddress: recovered }
              });
            } catch (dbUpdateErr) {
              console.warn("Could not update recovered address in DB:", dbUpdateErr);
            }
          }
        } catch (recoverErr) {
          console.warn(`Could not recover address for order ${o.id} from Stripe:`, recoverErr);
        }
      }
    }

    if (hasRecoveredAddress) {
      try {
        fs.writeFileSync(jsonPath, JSON.stringify(orders, null, 2), 'utf-8');
      } catch (err) {
        console.warn("Could not cache updated orders with recovered addresses to local JSON:", err);
      }
    }

    // Parse the items summary before sending
    const parsedOrders = orders.map((o) => {
      let parsedItems = [];
      let parsedRelay = null;
      try {
        parsedItems = typeof o.items === 'string' ? JSON.parse(o.items || "[]") : (o.items || []);
      } catch (e) {
        parsedItems = [];
      }
      try {
        parsedRelay = o.relayDetails ? (typeof o.relayDetails === 'string' ? JSON.parse(o.relayDetails) : o.relayDetails) : null;
      } catch (e) {
        parsedRelay = null;
      }

      return {
        ...o,
        items: parsedItems,
        relayDetails: parsedRelay
      };
    });

    return NextResponse.json({ success: true, orders: parsedOrders });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Erreur de chargement des commandes." },
      { status: 500 }
    );
  }
}

// POST: Update order status (Admin only)
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("spoolio_admin_session")?.value;
    const secret = process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";
    
    if (!token || !(await verifySession(token, secret))) {
      return NextResponse.json(
        { error: "Accès refusé. Veuillez vous connecter." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { id, status, pickupSlotConfirmed, pickupStatus, trackingNumber, shippingAddress, archived } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Identifiant de commande manquant." },
        { status: 400 }
      );
    }

    const updateData: any = {};
    if (status) {
      const allowedStatuses = ["attente_impression", "impression", "emballe", "expedie", "livre"];
      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          { error: "Statut de commande invalide." },
          { status: 400 }
        );
      }
      updateData.status = status;
    }
    if (archived !== undefined) {
      updateData.archived = Boolean(archived);
    }
    if (pickupSlotConfirmed !== undefined) {
      updateData.pickupSlotConfirmed = pickupSlotConfirmed;
    }
    if (pickupStatus !== undefined) {
      updateData.pickupStatus = pickupStatus;
    }
    if (trackingNumber !== undefined) {
      updateData.trackingNumber = trackingNumber;
    }
    if (shippingAddress !== undefined) {
      updateData.shippingAddress = shippingAddress;
    }

    let updatedOrder: any = null;

    try {
      updatedOrder = await prisma.order.update({
        where: { id: id },
        data: updateData
      });
    } catch (dbErr: any) {
      console.warn("Database failed to update status. Synchronizing locally in orders.json...", dbErr.message);
    }

    // Synchronize local JSON file
    const jsonPath = path.join(process.cwd(), 'src/data/orders.json');
    if (fs.existsSync(jsonPath)) {
      try {
        const fileData = fs.readFileSync(jsonPath, 'utf-8');
        const orders = JSON.parse(fileData || "[]");
        const idx = orders.findIndex((o: any) => o.id === id);
        if (idx !== -1) {
          if (status) orders[idx].status = status;
          if (archived !== undefined) orders[idx].archived = Boolean(archived);
          if (pickupSlotConfirmed !== undefined) orders[idx].pickupSlotConfirmed = pickupSlotConfirmed;
          if (pickupStatus !== undefined) orders[idx].pickupStatus = pickupStatus;
          if (trackingNumber !== undefined) orders[idx].trackingNumber = trackingNumber;
          if (shippingAddress !== undefined) orders[idx].shippingAddress = shippingAddress;
          
          fs.writeFileSync(jsonPath, JSON.stringify(orders, null, 2), 'utf-8');
          if (!updatedOrder) {
            updatedOrder = orders[idx];
          }
        }
      } catch (jsonErr) {
        console.error("Failed to update status in local orders.json:", jsonErr);
      }
    }

    if (!updatedOrder) {
      updatedOrder = { id, ...updateData };
    }

    console.log(`[Admin Update] Commande ${id} mise à jour:`, updateData);

    // Click & Collect email notifications
    if (pickupStatus === "confirmed" && updatedOrder.pickupSlotConfirmed) {
      try {
        await sendPickupSlotConfirmedEmail({
          orderId: updatedOrder.id,
          customerName: updatedOrder.customerName || "Client Spoolio",
          customerEmail: updatedOrder.email,
          pickupSlot: updatedOrder.pickupSlotConfirmed
        });
      } catch (err: any) {
        console.error("Failed to send slot confirmed email:", err.message);
      }
    }

    if (pickupStatus === "proposed" && updatedOrder.pickupSlotConfirmed) {
      try {
        await sendPickupSlotProposedEmail({
          orderId: updatedOrder.id,
          customerName: updatedOrder.customerName || "Client Spoolio",
          customerEmail: updatedOrder.email,
          pickupSlot: updatedOrder.pickupSlotConfirmed
        });
      } catch (err: any) {
        console.error("Failed to send slot proposed email:", err.message);
      }
    }

    // Shipping shipped notifications
    if (status === "expedie" && updatedOrder) {
      try {
        const parsedRelay = updatedOrder.relayDetails 
          ? (typeof updatedOrder.relayDetails === 'string' ? JSON.parse(updatedOrder.relayDetails) : updatedOrder.relayDetails)
          : null;

        await sendOrderShippedEmail({
          orderId: updatedOrder.id,
          customerName: updatedOrder.customerName || "Client Spoolio",
          customerEmail: updatedOrder.email,
          shippingMethod: updatedOrder.shippingMethod,
          relayDetails: parsedRelay,
          trackingNumber: updatedOrder.trackingNumber
        });
      } catch (emailErr: any) {
        console.error("[Admin Order Shipped Email Error] Failed to send email:", emailErr.message);
      }
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Erreur lors de la mise à jour du statut." },
      { status: 500 }
    );
  }
}
