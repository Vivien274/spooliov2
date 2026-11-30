import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ADMIN | Drops",
};

export default function DropsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
