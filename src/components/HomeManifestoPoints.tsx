import { Leaf, MapPin, Layers, PackageCheck } from "lucide-react";

const PILLARS = [
  {
    tag: "01",
    bg: "#37F785",
    ink: "#0D0D0D",
    tilt: "motion-safe:hover:-rotate-1",
    title: "Biosourcé",
    description: "Imprimé en PLA issu d'amidon de maïs, sans pétrole et sélectionné pour sa finition nette.",
    Icon: Leaf,
  },
  {
    tag: "02",
    bg: "#FF5500",
    ink: "#FFFFFF",
    tilt: "motion-safe:hover:rotate-1",
    title: "Fait à Comines",
    description: "Conçu, imprimé, assemblé et contrôlé pièce par pièce dans notre atelier du Nord.",
    Icon: MapPin,
  },
  {
    tag: "03",
    bg: "#2F3CD9",
    ink: "#FFFFFF",
    tilt: "motion-safe:hover:-rotate-1",
    title: "Petites séries",
    description: "Fabriqué à la commande ou en éditions limitées, sans stock dormant ni surproduction.",
    Icon: Layers,
  },
  {
    tag: "04",
    bg: "#F4A9C7",
    ink: "#0D0D0D",
    tilt: "motion-safe:hover:rotate-1",
    title: "Expédition soignée",
    description: "Emballage kraft protecteur et envoi suivi partout en France et en Belgique.",
    Icon: PackageCheck,
  },
];

export default function HomeManifestoPoints() {
  return (
    <section
      aria-labelledby="home-manifesto-title"
      className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 font-be-vietnam"
    >
      <div className="mb-8 sm:mb-10">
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {PILLARS.map(({ tag, bg, ink, tilt, title, description, Icon }) => (
          <div
            key={tag}
            className={`bg-[#FAF9F6] border border-[#E4E4E0] hover:border-[#0D0D0D] rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 ${tilt}`}
          >
            {/* Fin bandeau couleur signature en haut de la fiche */}
            <div className="h-1.5 w-full shrink-0" style={{ backgroundColor: bg }} />

            <div className="p-6 flex flex-col justify-between gap-5 flex-1">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#E4E4E0] flex items-center justify-center text-[#0D0D0D]">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <span
                  className="no-invert font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: bg, color: ink }}
                >
                  {tag}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-be-vietnam font-extrabold text-lg text-[#0D0D0D] tracking-tight">
                  {title}
                </h3>
                <p className="font-be-vietnam font-normal text-sm text-zinc-600 leading-relaxed">
                  {description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
