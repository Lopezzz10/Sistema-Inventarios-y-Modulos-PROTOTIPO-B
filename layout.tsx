import { activeInvoices } from "./model"; // NUEVO
import { useEffect, useRef, useState } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  Menu,
  ChevronDown,
  Search,
  Bell,
  CircleHelp,
  ChevronRight,
  ShieldCheck,
  X,
  Check,
  LogOut,
  ShieldAlert,
} from "lucide-react"; // NUEVO: LogOut y ShieldAlert
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { navigation, slugify } from "./navigation";
import { entryPath, searchEntries, type SearchEntry } from "./search-index"; // búsqueda global
import { useEqsoft, useModules } from "./store"; // NUEVO: useModules
import { isMenuLabelEnabled, isSlugEnabled } from "./modules"; // NUEVO
import { canAccess, guardForLabel, guardForPath, initialsOf, ROLE_INFO, useAuth } from "./auth"; // NUEVO
import { FirmaDialog } from "./screens";
import { AppBanner } from "./extras-remote-screens";
import type { ReactNode } from "react";
export function AppLayout({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { storageError, ready, data } = useEqsoft();
  const { user, logout } = useAuth(); // NUEVO
  const modules = useModules(); // NUEVO: módulos activos
  const allowed = canAccess(user, guardForPath(path)); // NUEVO: bloquea módulos sin permiso
  // NUEVO: el mesero entra directo a sus mesas en lugar del dashboard de ventas.
  useEffect(() => {
    if (user?.role === "mesero" && path === "/")
      navigate({ to: "/modulo/$slug", params: { slug: "restaurante-mesas" } });
  }, [user, path, navigate]);
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [dialog, setDialog] = useState("");
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeResult, setActiveResult] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);
  // Solo resultados a los que el usuario puede entrar y cuyo módulo está activo.
  const results = searchEntries(query, 8, (e) => {
    const p = entryPath(e);
    return canAccess(user, guardForPath(p)) && (!e.slug || isSlugEnabled(modules.state, e.slug));
  });
  const openResult = (r: SearchEntry) => {
    if (r.slug) navigate({ to: "/modulo/$slug", params: { slug: r.slug } });
    else navigate({ to: r.to as "/" });
    setQuery("");
    setSearchOpen(false);
    close();
  };
  useEffect(() => {
    const onDown = (ev: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(ev.target as Node)) setSearchOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);
  const [firma, setFirma] = useState(false);
  const toggle = () => {
    if (window.innerWidth < 641) setMobile(!mobile);
    else setCollapsed(!collapsed);
  };
  const close = () => setMobile(false);
  const target = (parent: string, child: string) => {
    if (parent === "Clientes" && child === "Clientes")
      return (
        <Link to="/clientes" onClick={close}>
          {child}
        </Link>
      );
    if (parent === "Ventas" && child === "Facturar")
      return (
        <Link to="/ventas" onClick={close}>
          {child}
        </Link>
      );
    if (parent === "Almacén" && child === "Existencia")
      return (
        <Link to="/productos" onClick={close}>
          {child}
        </Link>
      );
    if (
      (parent === "Ventas" || parent === "Reportes Inteligentes") &&
      (child === "Reportes" || child === "Inventario Valorado")
    )
      return (
        <Link to="/reportes" onClick={close}>
          {child}
        </Link>
      );
    return (
      <Link to="/modulo/$slug" params={{ slug: slugify(`${parent} ${child}`) }} onClick={close}>
        {child}
      </Link>
    );
  };
  return (
    <div className={`${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}>
      {mobile && <div className="mobile-scrim" onClick={close} />}
      <aside className="app-sidebar" aria-label="Menú principal">
        <Link to="/" className="brand" onClick={close} aria-label="EQSOFT Inicio">
          <div className="brand-symbol" />
          <div className="brand-text">
            <div className="brand-name">
              E<b>Q</b>SOFT
            </div>
            <div className="brand-caption">FACTURACIÓN · INVENTARIO · CONTABILIDAD</div>
          </div>
        </Link>
        <nav className="sidebar-scroll">
          <div className="nav-caption">MENÚ PRINCIPAL</div>
          {navigation.filter((item) => canAccess(user, guardForLabel(item.label)) && isMenuLabelEnabled(modules.state, item.label)).map((item) => { // NUEVO: menú según permisos y módulos activos
            const hasChildren = "children" in item && item.children;
            const isOpen = expanded.includes(item.label);
            const active =
              ("path" in item && item.path === path) ||
              (item.label === "Ventas" && (path === "/ventas" || path === "/modulo/ventas")) ||
              (item.label === "Compras" && path === "/modulo/compras") ||
              (item.label === "Tesorería" && path === "/modulo/tesoreria") ||
              (item.label === "Menú Digital" && path === "/modulo/menu-digital") ||
              (item.label === "Almacén" && path === "/modulo/almacen") ||
              (item.label === "Contabilidad" && path === "/modulo/contabilidad") ||
              (item.label === "Producción" && path === "/modulo/produccion") ||
              (item.label === "Recursos Humanos" && path === "/modulo/recursos-humanos") ||
              (item.label === "Reportes Inteligentes" && path === "/modulo/reportes-inteligentes") ||
              (item.label === "Respaldo" && path === "/modulo/respaldo") ||
              (item.label === "Herramientas" && path === "/modulo/herramientas") ||
              (item.label === "Configuración" && path === "/modulo/configuracion") ||
              (item.label === "Extras" && path === "/modulo/extras") ||
              (item.label === "Clientes" && path === "/clientes") ||
              (item.label === "Documentos SRI" && path === "/documentos");
            const cls = `nav-row ${"highlight" in item && item.highlight ? "highlight" : ""} ${"special" in item && item.special ? "special" : ""} ${active ? "active" : ""}`;
            const contents = (
              <>
                <item.icon />
                <span className="nav-label">{item.label}</span>
                {hasChildren && (
                  <ChevronDown className={`nav-chevron ${isOpen ? "rotate-180" : ""}`} />
                )}
              </>
            );
            return (
              <div key={item.label}>
                {item.label === "Obtén tu firma!" ? (
                  <Button
                    variant="ghost"
                    className={cls}
                    title={item.label}
                    onClick={() => {
                      close();
                      setFirma(true);
                    }}
                  >
                    {contents}
                  </Button>
                ) : hasChildren ? (
                  <Button
                    variant="ghost"
                    className={cls}
                    title={item.label}
                    aria-expanded={isOpen}
                    onClick={() => {
                      if (collapsed) setCollapsed(false);
                      if (["Ventas", "Compras", "Tesorería", "Menú Digital", "Almacén", "Contabilidad", "Producción", "Recursos Humanos", "Reportes Inteligentes", "Respaldo", "Herramientas", "Configuración", "Extras"].includes(item.label))
                        navigate({ to: "/modulo/$slug", params: { slug: slugify(item.label) } });
                      setExpanded((prev) =>
                        prev.includes(item.label)
                          ? prev.filter((x) => x !== item.label)
                          : [...prev, item.label],
                      );
                    }}
                  >
                    {contents}
                  </Button>
                ) : "path" in item && (item.path === "/" || item.path === "/productos") ? (
                  <Link to={item.path} className={cls} title={item.label} onClick={close}>
                    {contents}
                  </Link>
                ) : (
                  <Link
                    to="/modulo/$slug"
                    params={{ slug: slugify(item.label) }}
                    className={cls}
                    title={item.label}
                    onClick={close}
                  >
                    {contents}
                  </Link>
                )}
                {hasChildren && isOpen && (
                  <div className="nav-children">
                    {item.children?.filter((child) => canAccess(user, guardForPath(`/modulo/${slugify(`${item.label} ${child}`)}`)) && isSlugEnabled(modules.state, slugify(`${item.label} ${child}`))).map((child) => ( // NUEVO: submenús según permisos y módulos activos
                      <div key={child}>{target(item.label, child)}</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <span>Versión 2026</span>
          <ShieldCheck size={13} />
        </div>
      </aside>
      <div className="app-main">
        <AppBanner />
        <header className="app-topbar">
          <div className="topbar-left">
            <Button
              variant="ghost"
              size="icon"
              className="topbar-button"
              onClick={toggle}
              aria-label="Alternar menú"
              title="Alternar menú"
            >
              {mobile ? <X /> : <Menu />}
            </Button>
            <span className="business-name">
              COMERCIAL DEMO <ChevronDown className="inline ml-2" size={12} />
            </span>
            <div className="relative" ref={searchRef}>
              <form
                className="topbar-search"
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  const r = results[activeResult] ?? results[0];
                  if (r) openResult(r);
                }}
              >
                <Search size={15} />
                <Input
                  aria-label="Buscar módulo"
                  placeholder="Buscar en EQSOFT…"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveResult(0);
                    setSearchOpen(true);
                  }}
                  onFocus={() => setSearchOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setQuery("");
                      setSearchOpen(false);
                    } else if (e.key === "ArrowDown" && results.length) {
                      e.preventDefault();
                      setActiveResult((i) => (i + 1) % results.length);
                    } else if (e.key === "ArrowUp" && results.length) {
                      e.preventDefault();
                      setActiveResult((i) => (i - 1 + results.length) % results.length);
                    }
                  }}
                />
              </form>
              {searchOpen && query.trim() && (
                <ul
                  role="listbox"
                  className="absolute left-0 top-full z-50 mt-1 max-h-80 w-[min(24rem,90vw)] overflow-auto rounded-md border bg-background text-foreground shadow-lg"
                >
                  {results.length === 0 && (
                    <li className="px-3 py-2 text-sm text-muted-foreground">Sin resultados</li>
                  )}
                  {results.map((r, i) => (
                    <li key={r.label + entryPath(r)} role="option" aria-selected={i === activeResult}>
                      <button
                        type="button"
                        className={`w-full px-3 py-2 text-left hover:bg-accent ${i === activeResult ? "bg-accent" : ""}`}
                        onMouseEnter={() => setActiveResult(i)}
                        onClick={() => openResult(r)}
                      >
                        <div className="text-sm font-medium">{r.label}</div>
                        {r.description && (
                          <div className="text-xs text-muted-foreground line-clamp-2">{r.description}</div>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="topbar-right">
            <Button
              variant="ghost"
              size="icon"
              className="topbar-button"
              aria-label="Centro de ayuda"
              title="Centro de ayuda"
              onClick={() => setDialog("ayuda")}
            >
              <CircleHelp />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="topbar-button relative"
              aria-label="Notificaciones"
              title="Notificaciones"
              onClick={() => setDialog("notificaciones")}
            >
              <Bell />
              <span className="absolute top-1 right-2 w-1.5 h-1.5 rounded-full bg-highlight" />
            </Button>
            <div className="h-7 border-l border-primary-foreground/25" />
            <div className="user-avatar">{initialsOf(user?.name ?? "")}</div>
            {/* NUEVO: nombre y rol del usuario que inició sesión */}
            <div className="user-details">
              {user?.name ?? ""}
              <small>{user ? ROLE_INFO[user.role].label : ""}</small>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="topbar-button"
              onClick={logout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut />
            </Button>
          </div>
        </header>
        <main className="page-content">
          {storageError && (
            <p role="alert" className="mb-4 text-destructive text-sm">
              No fue posible guardar en este navegador. Los cambios solo estarán disponibles durante
              esta sesión.
            </p>
          )}
          {!ready && (
            <p className="sr-only" role="status">
              Cargando datos locales
            </p>
          )}
          {allowed ? (
            children
          ) : (
            // NUEVO: aviso cuando el usuario no tiene acceso al módulo
            <div className="empty-state">
              <ShieldAlert />
              <h3>Sin permisos para este módulo</h3>
              <p>Pide al administrador que te asigne este acceso.</p>
            </div>
          )}
          <footer className="app-footer">
            <span>
              © 2026 <b>EQSOFT</b>. Todos los derechos reservados.
            </span>
            <span>
              Hecho para hacer crecer tu negocio <span className="text-primary">♥</span>
            </span>
          </footer>
        </main>
      </div>
      <FirmaDialog open={firma} onOpenChange={setFirma} />
      <Dialog open={!!dialog} onOpenChange={(open) => !open && setDialog("")}>
        <DialogContent>
          <DialogTitle>{dialog === "ayuda" ? "Centro de ayuda" : "Notificaciones"}</DialogTitle>
          <DialogDescription>
            {dialog === "ayuda" ? "EQSOFT · Cuenta de demostración" : "Actividad de tu negocio"}
          </DialogDescription>
          {dialog === "ayuda" ? (
            <div className="space-y-3 text-sm">
              <p>Para soporte, consulta al administrador de tu empresa.</p>
              <p className="text-muted-foreground">
                Las facturas de esta cuenta son simuladas y no se envían al SRI. Los datos se
                guardan únicamente en este navegador.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <p className="flex gap-2">
                <Check className="text-primary" size={16} /> {activeInvoices(data).length} facturas
                simuladas registradas.
              </p>
              <p>{data.products.filter((p) => p.stock <= (p.minStock ?? 5)).length} productos con stock bajo.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
