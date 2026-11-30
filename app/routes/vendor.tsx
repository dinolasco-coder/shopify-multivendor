import type { LinksFunction, LoaderFunctionArgs } from "react-router";
import {
  Link,
  Outlet,
  redirect,
  useLoaderData,
  useLocation,
} from "react-router";
import { useEffect, useState } from "react";
import { AppProvider } from "@shopify/polaris";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import {
  authenticateVendor,
  endVendorSession,
} from "../services/vendor-auth.server";
import { resolveVendorPortalShop } from "../services/portal-shop.server";
import { vendorPortalStyles } from "../styles/vendor-portal";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: polarisStyles },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const path = url.pathname;

  if (
    path === "/vendor/login" ||
    path === "/vendor/register" ||
    path.startsWith("/vendor/login") ||
    path.startsWith("/vendor/register") ||
    path.startsWith("/vendor/auth/") ||
    path.startsWith("/vendor/u/")
  ) {
    return { vendor: null, publicRoute: true, unreadNotifications: 0 };
  }

  const result = await authenticateVendor(request);
  if (result instanceof Response) {
    throw result;
  }

  const portalShop = await resolveVendorPortalShop();
  if (portalShop && result.vendor.shop !== portalShop) {
    const clearCookie = await endVendorSession(request);
    throw redirect(
      "/vendor/login?error=" +
        encodeURIComponent(
          "This account belongs to a different store. Sign in with the email registered for this marketplace, or contact the admin.",
        ),
      {
        headers: { "Set-Cookie": clearCookie },
      },
    );
  }

  if (
    result.vendor.status !== "approved" &&
    !path.startsWith("/vendor/pending") &&
    !path.startsWith("/vendor/logout")
  ) {
    throw redirect("/vendor/pending");
  }

  let unreadNotifications = 0;
  if (result.vendor.status === "approved") {
    try {
      const { countUnreadNotifications } = await import(
        "../models/notifications.server"
      );
      unreadNotifications = await countUnreadNotifications(result.vendor.id);
    } catch {
      unreadNotifications = 0;
    }
  }

  return {
    vendor: result.vendor,
    publicRoute: false,
    shopLabel: result.vendor.shop.replace(/\.myshopify\.com$/i, ""),
    unreadNotifications,
  };
};

function NavLink({
  to,
  label,
  active,
  onNavigate,
  nested,
  badge,
}: {
  to: string;
  label: string;
  active: boolean;
  onNavigate?: () => void;
  nested?: boolean;
  badge?: number;
}) {
  return (
    <Link
      to={to}
      className={`${nested ? "sx-nav__sublink" : ""}${active ? " is-active" : ""}`.trim()}
      onClick={onNavigate}
    >
      <span>{label}</span>
      {badge && badge > 0 ? (
        <span className="sx-nav__badge">{badge > 99 ? "99+" : badge}</span>
      ) : null}
    </Link>
  );
}

function ProductsNavDropdown({
  path,
  onNavigate,
}: {
  path: string;
  onNavigate?: () => void;
}) {
  const productsActive =
    path.startsWith("/vendor/products") || path.startsWith("/vendor/inventory");
  const [expanded, setExpanded] = useState(false);
  const open = productsActive || expanded;

  return (
    <div className={`sx-nav__group${open ? " is-open" : ""}`}>
      <button
        type="button"
        className={`sx-nav__toggle${productsActive ? " is-active" : ""}`}
        aria-expanded={open}
        onClick={() => setExpanded((v) => !v)}
      >
        <span>Products</span>
        <span className="sx-nav__chevron" aria-hidden>
          ▾
        </span>
      </button>
      {open ? (
        <div className="sx-nav__submenu">
          <NavLink
            to="/vendor/products"
            label="All products"
            active={
              path.startsWith("/vendor/products") &&
              !path.startsWith("/vendor/inventory")
            }
            nested
            onNavigate={onNavigate}
          />
          <NavLink
            to="/vendor/inventory"
            label="Inventory"
            active={path.startsWith("/vendor/inventory")}
            nested
            onNavigate={onNavigate}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function VendorLayout() {
  const data = useLoaderData<typeof loader>();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  if (data.publicRoute || !data.vendor) {
    return (
      <AppProvider i18n={{}}>
        <Outlet />
      </AppProvider>
    );
  }

  if (location.pathname.startsWith("/vendor/invoice")) {
    return (
      <AppProvider i18n={{}}>
        <Outlet />
      </AppProvider>
    );
  }

  // Pending sellers keep a simple shell
  if (data.vendor.status !== "approved") {
    return (
      <AppProvider i18n={{}}>
        <Outlet />
      </AppProvider>
    );
  }

  const vendor = data.vendor;
  const path = location.pathname;
  const initial = (vendor.name || "?").charAt(0).toUpperCase();
  const statusClass =
    vendor.status === "approved"
      ? "ok"
      : vendor.status === "pending"
        ? "warn"
        : "bad";
  const closeMenu = () => setMenuOpen(false);

  return (
    <AppProvider i18n={{}}>
      <style
        dangerouslySetInnerHTML={{
          __html: `${vendorPortalStyles}
            html, body { margin: 0; background: #f3f4f6; }
          `,
        }}
      />
      <div className="sx-shell">
        <button
          type="button"
          className={`sx-backdrop${menuOpen ? " is-open" : ""}`}
          aria-label="Close menu"
          onClick={closeMenu}
        />
        <aside className={`sx-sidebar${menuOpen ? " is-open" : ""}`}>
          <div className="sx-brand">
            <div>
              <p className="sx-brand__name">Seller portal</p>
              <p className="sx-brand__sub">{data.shopLabel}</p>
            </div>
            <button
              type="button"
              className="sx-sidebar__close"
              aria-label="Close menu"
              onClick={closeMenu}
            >
              ×
            </button>
          </div>
          <nav className="sx-nav">
            <div className="sx-nav__section">
              <p className="sx-nav__label">Main</p>
            <NavLink
              to="/vendor"
              label="Home"
              active={path === "/vendor"}
              onNavigate={closeMenu}
            />
              <NavLink
                to="/vendor/orders"
                label="Orders"
                active={path.startsWith("/vendor/orders")}
                onNavigate={closeMenu}
              />
              <NavLink
                to="/vendor/notifications"
                label="Notifications"
                active={path.startsWith("/vendor/notifications")}
                onNavigate={closeMenu}
                badge={data.unreadNotifications || 0}
              />
            </div>
            <div className="sx-nav__section">
              <p className="sx-nav__label">Shop</p>
              <ProductsNavDropdown path={path} onNavigate={closeMenu} />
              <NavLink
                to="/vendor/customers"
                label="Customers"
                active={path.startsWith("/vendor/customers")}
                onNavigate={closeMenu}
              />
              <NavLink
                to="/vendor/customized"
                label="AI custom"
                active={path.startsWith("/vendor/customized")}
                onNavigate={closeMenu}
              />
            </div>
            <div className="sx-nav__section">
              <p className="sx-nav__label">Money</p>
              <NavLink
                to="/vendor/earnings"
                label="Payouts"
                active={path.startsWith("/vendor/earnings")}
                onNavigate={closeMenu}
              />
              <NavLink
                to="/vendor/sales"
                label="Sales"
                active={path.startsWith("/vendor/sales")}
                onNavigate={closeMenu}
              />
              <NavLink
                to="/vendor/reports"
                label="Analytics"
                active={path.startsWith("/vendor/reports")}
                onNavigate={closeMenu}
              />
            </div>
            <div className="sx-nav__bottom">
              <NavLink
                to="/vendor/account"
                label="Account"
                active={path.startsWith("/vendor/account")}
                onNavigate={closeMenu}
              />
              <Link to="/vendor/logout" onClick={closeMenu}>
                Log out
              </Link>
            </div>
          </nav>
        </aside>

        <div className="sx-main">
          <header className="sx-top">
            <div className="sx-top__user">
              <button
                type="button"
                className="sx-menu-btn"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <span />
              </button>
              <div className="sx-avatar">{initial}</div>
              <div className="sx-top__meta">
                <p className="sx-top__name">{vendor.name}</p>
                <p className="sx-top__email">{vendor.email}</p>
              </div>
            </div>
            <span className={`sx-badge ${statusClass}`}>{vendor.status}</span>
          </header>
          <div className="sx-content">
            <Outlet />
          </div>
        </div>
      </div>
    </AppProvider>
  );
}
