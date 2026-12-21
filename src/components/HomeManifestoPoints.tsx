import { MapPin, Layers, PackageCheck } from "lucide-react";

const ATELIER_POINTS = [
  {
    lead: "Fait à Comines :",
    text: "conçu, imprimé et vérifié dans notre atelier du Nord.",
    Icon: MapPin,
  },
  {
    lead: "En petites séries :",
    text: "à la commande ou en éditions limitées, zéro stock qui dort.",
    Icon: Layers,
  },
  {
    lead: "Bien emballé :",
    text: "envoi suivi en France et en Belgique.",
    Icon: PackageCheck,
  },
];

export default function HomeManifestoPoints() {
  return (
    <section
      aria-labelledby="home-manifesto-title"
      className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 font-be-vietnam"
    >
      <div className="mb-6 sm:mb-8">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF5500] block mb-2">
          ATELIER SPOOLIO
        </span>
        <h2
          id="home-manifesto-title"
          className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-[-0.03em] text-[#0D0D0D] leading-tight"
        >
          Fabriqué ici, pensé pour durer.
        </h2>
      </div>

      <ul className="divide-y divide-[#E4E4E0] border-y border-[#E4E4E0]">
        {ATELIER_POINTS.map(({ lead, text, Icon }) => (
          <li
            key={lead}
            className="py-4 flex items-start sm:items-center gap-3.5 text-sm sm:text-base text-zinc-700 leading-relaxed"
          >
            <Icon className="w-4 h-4 text-[#FF5500] shrink-0 mt-1 sm:mt-0" aria-hidden="true" />
            <p>
              <strong className="font-bold text-[#0D0D0D]">{lead}</strong>{" "}
              {text}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
