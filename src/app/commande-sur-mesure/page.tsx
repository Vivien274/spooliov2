import Link from "next/link";
import { verifyCustomOrderToken } from "@/lib/customOrderToken";
import CustomOrderClient from "./CustomOrderClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Commande sur-mesure | Spoolio",
  robots: { index: false, follow: false },
};

export default async function CustomOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const resolvedParams = await searchParams;
  const token = resolvedParams?.t || "";
  const payload = token ? verifyCustomOrderToken(token) : null;

  if (!payload) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] text-zinc-900 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-white border border-[#E4E4E0] rounded-3xl p-8 text-center shadow-xs space-y-4">
          <div className="text-4xl">🔗</div>
          <h1 className="text-xl font-black uppercase tracking-tight text-zinc-950">
            Lien de commande invalide
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Ce lien de commande sur-mesure est incomplet ou expiré. Contactez-nous pour recevoir un nouveau lien.
          </p>
          <Link
            href="/boutique"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#FF5500] hover:bg-[#e64a00] text-white text-xs font-extrabold uppercase tracking-wider transition-colors"
          >
            Découvrir la boutique
          </Link>
        </div>
      </div>
    );
  }

  return <CustomOrderClient payload={payload} token={token} />;
}
