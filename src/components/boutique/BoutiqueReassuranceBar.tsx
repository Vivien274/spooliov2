"use client";

interface BoutiqueReassuranceBarProps {
  freeShippingThreshold?: number;
}

export default function BoutiqueReassuranceBar({
  freeShippingThreshold = 35,
}: BoutiqueReassuranceBarProps) {
  const items = [
    {
      title: "Atelier à Comines",
      desc: "Fabrication locale dans le Nord (59)",
    },
    {
      title: "Production artisanale",
      desc: "Impression 3D précise au 0,16 mm",
    },
    {
      title: "PLA biosourcé",
      desc: "Matière biosourcée, finition soignée",
    },
    {
      title: "Livraison offerte",
      desc: `Dès ${freeShippingThreshold} € d'achats`,
    },
  ];

  return (
    <section
      aria-label="Engagements de l'atelier Spoolio"
      className="mt-14 mb-4 p-5 sm:p-6 bg-white border-2 border-[#0D0D0D] font-be-vietnam"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((item, idx) => (
          <div key={idx} className="flex flex-col gap-1">
            <span className="text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D] leading-tight">
              {item.title}
            </span>
            <span className="text-xs font-medium text-[#0D0D0D]/80 leading-snug">
              {item.desc}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
