import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import {
  isSendcloudConfigured,
  findExistingSendcloudParcel,
} from "@/lib/sendcloud";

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
      return NextResponse.json({ found: false });
    }

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get("orderId");
    const trackingNumber = searchParams.get("trackingNumber");

    if (!orderId && !trackingNumber) {
      return NextResponse.json({ found: false });
    }

    const parcel = await findExistingSendcloudParcel({ orderId, trackingNumber });
    if (!parcel) {
      return NextResponse.json({ found: false });
    }

    return NextResponse.json({
      found: true,
      parcelId: parcel.parcelId,
      trackingNumber: parcel.trackingNumber,
      trackingUrl: parcel.trackingUrl,
      statusMessage: parcel.statusMessage,
      labelUrlA4: `/api/admin/sendcloud/label?parcelId=${parcel.parcelId}&format=a4`,
      labelUrlA6: `/api/admin/sendcloud/label?parcelId=${parcel.parcelId}&format=a6`,
    });
  } catch (e: any) {
    console.error("[Sendcloud Lookup Error]:", e);
    return NextResponse.json({ found: false });
  }
}
