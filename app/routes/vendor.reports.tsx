import type { LoaderFunctionArgs } from "react-router";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { requireApprovedVendor } from "../services/vendor-auth.server";
import { unauthenticated } from "../shopify.server";
import { buildVendorReport } from "../services/reports.server";
import {
  REPORT_PERIODS,
  parseReportPeriod,
} from "../utils/report-period";
import { formatMoney } from "../utils/money";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const result = await requireApprovedVendor(request);
  if (result instanceof Response) throw result;
  const { vendor } = result;

  const url = new URL(request.url);
  const period = parseReportPeriod(url.searchParams.get("period"));
  const { admin } = await unauthenticated.admin(vendor.shop);
  const report = await buildVendorReport(
    admin,
    vendor.shop,
    vendor.id,
    period,
  );

  return { report, vendorName: vendor.name };
};

function timeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function formatChange(pct: number | null) {
  if (pct == null || Number.isNaN(pct)) return null;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

const styles = `
  .vx-an { color: #1a1c1e; }
  .vx-an__head {
    display: flex; justify-content: space-between; align-items: flex-start;
    gap: 16px; flex-wrap: wrap; margin-bottom: 20px;
  }
  .vx-an__title {
    font-size: 26px; font-weight: 700; letter-spacing: -0.03em; margin: 0 0 6px;
  }
  .vx-an__sub { margin: 0; color: #6b7280; font-size: 14px; line-height: 1.45; max-width: 42rem; }
  .vx-an__range {
    display: inline-block; margin-top: 6px; font-size: 13px; color: #9aa0a6; font-weight: 600;
  }
  .vx-tabs { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
  .vx-tab {
    border: 1px solid #e4e5e7; background: #fff; padding: 8px 14px; border-radius: 999px;
    font-size: 13px; font-weight: 600; color: #5c5f62; cursor: pointer; font-family: inherit;
    transition: background 0.12s, color 0.12s, border-color 0.12s;
  }
  .vx-tab:hover { background: #f7f8f9; }
  .vx-tab.is-active { background: #111; border-color: #111; color: #fff; }
  .vx-metrics {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px;
  }
  .vx-metric {
    background: #fff; border: 1px solid #e6e8eb; border-radius: 14px;
    padding: 16px 18px; display: flex; flex-direction: column; gap: 4px;
    box-shadow: 0 1px 0 rgba(26, 26, 26, 0.04);
  }
  .vx-metric__top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .vx-metric__label { font-size: 13px; color: #6b7280; margin: 0; font-weight: 600; }
  .vx-metric__icon {
    width: 32px; height: 32px; border-radius: 10px; background: #f3f4f6;
    display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0;
  }
  .vx-metric__value {
    font-size: 26px; font-weight: 700; letter-spacing: -0.03em; margin: 4px 0 0; line-height: 1.15;
  }
  .vx-metric__change { margin: 4px 0 0; font-size: 12px; font-weight: 600; }
  .vx-metric__change.up { color: #0d6b2d; }
  .vx-metric__change.down { color: #8e1f0b; }
  .vx-metric__hint { margin: 0; font-size: 12px; color: #9aa0a6; }
  .vx-grid { display: grid; grid-template-columns: 1.55fr 1fr; gap: 12px; margin-bottom: 12px; }
  .vx-panel {
    background: #fff; border: 1px solid #e6e8eb; border-radius: 14px; padding: 18px 20px;
    box-shadow: 0 1px 0 rgba(26, 26, 26, 0.04);
  }
  .vx-panel__head {
    display: flex; justify-content: space-between; align-items: baseline; gap: 8px;
    margin-bottom: 14px; flex-wrap: wrap;
  }
  .vx-panel__title { margin: 0; font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
  .vx-panel__meta { font-size: 12px; color: #9aa0a6; font-weight: 600; }
  .vx-chart {
    display: flex; align-items: flex-end; gap: 5px; height: 200px; padding: 8px 0 4px;
  }
  .vx-chart__col {
    flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center;
    height: 100%; justify-content: flex-end;
  }
  .vx-chart__track {
    width: 100%; max-width: 40px; height: 100%; display: flex; flex-direction: column;
    justify-content: flex-end; border-radius: 8px 8px 4px 4px; background: #f3f4f6;
  }
  .vx-chart__bar {
    width: 100%; border-radius: 8px 8px 4px 4px; background: linear-gradient(180deg, #2a2a2a 0%, #111 100%);
    min-height: 4px; transition: height 0.2s ease;
  }
  .vx-chart__label {
    margin-top: 8px; font-size: 10px; color: #6b7280; font-weight: 600;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; text-align: center;
  }
  .vx-empty {
    padding: 28px 12px; text-align: center; color: #6b7280; font-size: 14px;
    background: #fafbfb; border-radius: 10px; border: 1px dashed #e0e2e5;
  }
  .vx-table { width: 100%; border-collapse: collapse; }
  .vx-table th {
    text-align: left; font-size: 11px; font-weight: 700; letter-spacing: 0.04em;
    text-transform: uppercase; color: #9aa0a6; padding: 0 0 10px; border-bottom: 1px solid #ececec;
  }
  .vx-table th:last-child, .vx-table td:last-child { text-align: right; }
  .vx-table td {
    padding: 11px 0; border-bottom: 1px solid #f0f1f2; font-size: 13px; font-weight: 600;
  }
  .vx-table tr:last-child td { border-bottom: none; }
  .vx-table td:last-child { color: #1a1c1e; font-variant-numeric: tabular-nums; }
  .vx-donut-wrap { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
  .vx-donut {
    width: 112px; height: 112px; border-radius: 50%; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; position: relative;
  }
  .vx-donut__hole {
    width: 64px; height: 64px; border-radius: 50%; background: #fff;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    font-size: 11px; color: #6b7280; font-weight: 600; line-height: 1.2;
  }
  .vx-donut__hole strong { font-size: 18px; color: #111; font-weight: 700; }
  .vx-legend { flex: 1; min-width: 140px; display: flex; flex-direction: column; gap: 10px; }
  .vx-legend__row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; }
  .vx-legend__label { display: flex; align-items: center; gap: 8px; color: #303336; font-weight: 600; }
  .vx-legend__dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
  .vx-legend__pct { color: #9aa0a6; font-size: 12px; font-weight: 600; }
  .vx-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
  .vx-link {
    display: inline-flex; align-items: center; padding: 8px 12px; border-radius: 8px;
    border: 1px solid #e0e2e5; background: #fff; color: #111; font-size: 13px; font-weight: 600;
    text-decoration: none;
  }
  .vx-link:hover { background: #f7f8f9; }
  .vx-note { margin: 8px 0 0; font-size: 12px; color: #9aa0a6; line-height: 1.45; }
  @media (max-width: 980px) {
    .vx-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .vx-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 520px) {
    .vx-metrics { grid-template-columns: 1fr; }
    .vx-metric__value { font-size: 22px; }
  }
`;

export default function VendorReportsPage() {
  const { report, vendorName } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const period = parseReportPeriod(searchParams.get("period"));
  const maxSales = Math.max(1, ...report.series.map((p) => p.sales));
  const salesChange = formatChange(report.salesChangePercent);
  const firstName = vendorName.split(/\s+/)[0] || vendorName;

  const topDays = [...report.series]
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 5);

  function setPeriod(next: string) {
    const params = new URLSearchParams(searchParams);
    params.set("period", next);
    setSearchParams(params, { replace: true });
  }

  return (
    <div className="vx-an">
      <style dangerouslySetInnerHTML={{ __html: styles }} />

      <header className="vx-an__head">
        <div>
          <h1 className="vx-an__title">
            {timeGreeting()}, {firstName}
          </h1>
          <p className="vx-an__sub">
            Here&apos;s how your shop is performing. Sales and orders are from
            your attributed marketplace orders.
          </p>
          <span className="vx-an__range">{report.rangeLabel}</span>
        </div>
        <div className="vx-tabs" role="tablist" aria-label="Report period">
          {REPORT_PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={period === p.id}
              className={`vx-tab${period === p.id ? " is-active" : ""}`}
              onClick={() => setPeriod(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      <div className="vx-metrics">
        <MetricCard
          icon="₱"
          label="Total sales"
          value={formatMoney(report.revenue, report.currency)}
          change={salesChange}
          changeUp={(report.salesChangePercent ?? 0) >= 0}
          hint={
            salesChange
              ? "vs previous period"
              : "Compared to the previous period"
          }
        />
        <MetricCard
          icon="◫"
          label="Orders"
          value={String(report.orderCount)}
          hint={`Prev: ${report.previousOrderCount}`}
        />
        <MetricCard
          icon="↗"
          label="Average order value"
          value={formatMoney(report.averageOrderValue, report.currency)}
          hint="Per attributed order"
        />
        <MetricCard
          icon="◎"
          label="Customers"
          value={String(report.customers)}
          hint="Unique buyer emails"
        />
      </div>

      <div className="vx-grid">
        <section className="vx-panel">
          <div className="vx-panel__head">
            <h2 className="vx-panel__title">Sales over time</h2>
            <span className="vx-panel__meta">
              {report.series.length > 0
                ? `${report.series.length} data points`
                : report.rangeLabel}
            </span>
          </div>
          {report.series.length === 0 ? (
            <div className="vx-empty">
              No sales in this period yet. When customers buy your products,
              you&apos;ll see daily totals here.
            </div>
          ) : (
            <div className="vx-chart">
              {report.series.map((point) => (
                <div className="vx-chart__col" key={point.label + point.sales}>
                  <div
                    className="vx-chart__track"
                    title={`${point.label}: ${formatMoney(point.sales, report.currency)}${
                      point.orders ? ` · ${point.orders} order(s)` : ""
                    }`}
                  >
                    <div
                      className="vx-chart__bar"
                      style={{
                        height: `${Math.max(6, (point.sales / maxSales) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="vx-chart__label">{point.label}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="vx-panel">
          <h2 className="vx-panel__title" style={{ marginBottom: 12 }}>
            Top selling days
          </h2>
          {topDays.length === 0 ? (
            <p className="vx-metric__hint">No sales days yet.</p>
          ) : (
            <table className="vx-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Sales</th>
                </tr>
              </thead>
              <tbody>
                {topDays.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{formatMoney(row.sales, report.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2
            className="vx-panel__title"
            style={{ marginTop: 22, marginBottom: 12 }}
          >
            Shop snapshot
          </h2>
          <div
            className="vx-metrics"
            style={{
              marginBottom: 0,
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            }}
          >
            <div className="vx-metric" style={{ padding: "14px 16px" }}>
              <p className="vx-metric__label">Active products</p>
              <p className="vx-metric__value" style={{ fontSize: 22 }}>
                {report.productsActive}
              </p>
            </div>
            <div className="vx-metric" style={{ padding: "14px 16px" }}>
              <p className="vx-metric__label">Units in stock</p>
              <p className="vx-metric__value" style={{ fontSize: 22 }}>
                {report.inventoryUnits.toLocaleString()}
              </p>
            </div>
          </div>
          <p className="vx-note">
            Inventory is the total units across your listings.
          </p>
        </section>
      </div>

      <section className="vx-panel">
        <h2 className="vx-panel__title" style={{ marginBottom: 12 }}>
          Quick links
        </h2>
        <div className="vx-actions">
          <Link className="vx-link" to="/vendor/orders">
            View orders
          </Link>
          <Link className="vx-link" to="/vendor/sales">
            Sales detail
          </Link>
          <Link className="vx-link" to="/vendor/products">
            Manage products
          </Link>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  change,
  changeUp,
  hint,
}: {
  icon: string;
  label: string;
  value: string;
  change?: string | null;
  changeUp?: boolean;
  hint?: string;
}) {
  return (
    <div className="vx-metric">
      <div className="vx-metric__top">
        <p className="vx-metric__label">{label}</p>
        <span className="vx-metric__icon" aria-hidden>
          {icon}
        </span>
      </div>
      <p className="vx-metric__value">{value}</p>
      {change ? (
        <p
          className={`vx-metric__change ${changeUp ? "up" : "down"}`}
        >
          {change} {hint}
        </p>
      ) : hint ? (
        <p className="vx-metric__hint">{hint}</p>
      ) : null}
    </div>
  );
}
