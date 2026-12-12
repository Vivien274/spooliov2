import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import { fetchSendcloudLabelPdf, isSendcloudConfigured } from "@/lib/sendcloud";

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
      return NextResponse.json({ error: "Sendcloud non configuré." }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const parcelId = parseInt(searchParams.get("parcelId") || "", 10);
    const format = searchParams.get("format") === "a6" ? "a6" : "a4";

    if (!parcelId || isNaN(parcelId)) {
      return NextResponse.json({ error: "parcelId invalide." }, { status: 400 });
    }

    const pdfBuffer = await fetchSendcloudLabelPdf(parcelId, format);

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="etiquette-sendcloud-${parcelId}-${format}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e: any) {
    console.error("[Sendcloud Label PDF Error]:", e);
    return NextResponse.json(
      { error: e.message || "Erreur lors du téléchargement du PDF." },
      { status: 500 }
    );
  }
}
