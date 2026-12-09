import type { ReactNode } from "react";
import { ChevronRight, Home } from "lucide-react";
import { Link } from "@tanstack/react-router";
export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} | EQSOFT` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | EQSOFT` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <>
      <div className="breadcrumb">
        <Link to="/">
          <Home size={13} /> Inicio
        </Link>
        <ChevronRight size={12} />
        <span>{title === "Inicio" ? "Dashboard" : title}</span>
      </div>
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="page-actions">{actions}</div>
      </div>
    </>
  );
}
