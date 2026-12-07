import { useMemo, useState } from "react";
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

  return { report };
};

function formatTrend(pct: number | null) {
  if (pct == null || Number.isNaN(pct)) return null;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

const styles = `
  .bd { color: #0f172a; }
  .bd__head {
    display: flex; justify-content: space-between; align-items: center;
    gap: 12px; flex-wrap: wrap; margin-bottom: 20px;
  }
  .bd__title {
    margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.02em;
  }
  .bd__sub { margin: 4px 0 0; font-size: 13px; color: #64748b; font-weight: 500; }
  .bd-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
  .bd-tab {
    border: 1px solid #e2e8f0; background: #fff; border-radius: 8px;
    padding: 8px 12px; font-size: 12px; font-weight: 600; color: #475569;
    cursor: pointer; font-family: inherit;
  }
  .bd-tab.is-active { background: #1e293b; border-color: #1e293b; color: #fff; }
  .bd-kpis {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px;
    margin-bottom: 16px;
  }
  .bd-kpi {
    background: #fff; border: 1px solid #eef2f6; border-radius: 12px;
    padding: 16px 18px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
  }
  .bd-kpi__top { display: flex; justify-content: space-between; align-items: flex-start; }
  .bd-kpi__label { margin: 0; font-size: 13px; color: #64748b; font-weight: 600; }
  .bd-kpi__icon {
    width: 34px; height: 34px; border-radius: 10px; display: flex;
    align-items: center; justify-content: center; font-size: 16px;
  }
  .bd-kpi__icon--blue { background: #eff6ff; color: #2563eb; }
  .bd-kpi__icon--green { background: #ecfdf5; color: #059669; }
  .bd-kpi__icon--violet { background: #f5f3ff; color: #7c3aed; }
  .bd-kpi__icon--amber { background: #fffbeb; color: #d97706; }
  .bd-kpi__value {
    margin: 12px 0 0; font-size: 28px; font-weight: 700; letter-spacing: -0.03em;
  }
  .bd-kpi__trend { margin: 8px 0 0; font-size: 12px; font-weight: 600; }
  .bd-kpi__trend.up { color: #059669; }
  .bd-kpi__trend.down { color: #dc2626; }
  .bd-kpi__muted { color: #94a3b8; font-weight: 500; }
  .bd-mid {
    display: grid; grid-template-columns: 1fr 1.35fr; gap: 14px; margin-bottom: 16px;
  }
  .bd-card {
    background: #fff; border: 1px solid #eef2f6; border-radius: 12px;
    padding: 18px 20px; box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
  }
  .bd-card__title { margin: 0 0 16px; font-size: 15px; font-weight: 700; }
  .bd-donut { display: flex; gap: 20px; align-items: center; flex-wrap: wrap; }
  .bd-donut__svg { width: 168px; height: 168px; flex-shrink: 0; }
  .bd-legend { flex: 1; min-width: 160px; display: flex; flex-direction: column; gap: 14px; }
  .bd-legend__row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .bd-legend__name { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600; color: #334155; }
  .bd-legend__dot { width: 10px; height: 10px; border-radius: 999px; }
  .bd-legend__val { font-size: 13px; font-weight: 700; color: #0f172a; }
  .bd-legend__pct { font-size: 12px; color: #94a3b8; font-weight: 600; margin-left: 4px; }
  .bd-line-wrap { width: 100%; overflow: hidden; }
  .bd-line-svg { width: 100%; height: 240px; display: block; }
  .bd-line-labels {
    display: flex; justify-content: space-between; gap: 4px; margin-top: 8px;
    font-size: 10px; color: #94a3b8; font-weight: 600;
  }
  .bd-line-labels span { flex: 1; text-align: center; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .bd-table-head {
    display: flex; justify-content: space-between; align-items: center;
    gap: 12px; flex-wrap: wrap; margin-bottom: 14px;
  }
  .bd-table-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .bd-filter {
    border: 1px solid #e2e8f0; background: #fff; border-radius: 8px;
    padding: 8px 12px; font-size: 12px; font-weight: 600; color: #334155;
    font-family: inherit; cursor: pointer;
  }
  .bd-export {
    border: 1px solid #e2e8f0; background: #fff; border-radius: 8px;
    padding: 8px 12px; font-size: 12px; font-weight: 600; color: #0f172a;
    font-family: inherit; cursor: pointer;
  }
  .bd-export:hover { background: #f8fafc; }
  .bd-export--primary { background: #1e293b; border-color: #1e293b; color: #fff; }
  .bd-export--primary:hover { background: #334155; }
  .bd-table { width: 100%; border-collapse: collapse; }
  .bd-table th {
    text-align: left; font-size: 11px; font-weight: 700; letter-spacing: 0.03em;
    text-transform: uppercase; color: #94a3b8; padding: 10px 8px; border-bottom: 1px solid #f1f5f9;
  }
  .bd-table td {
    padding: 14px 8px; border-bottom: 1px solid #f8fafc; font-size: 13px;
    vertical-align: middle;
  }
  .bd-table tr:last-child td { border-bottom: none; }
  .bd-table td:last-child, .bd-table th:last-child { text-align: right; }
  .bd-customer { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .bd-avatar {
    width: 32px; height: 32px; border-radius: 999px; background: #e2e8f0;
    color: #475569; font-size: 12px; font-weight: 700; display: flex;
    align-items: center; justify-content: center; flex-shrink: 0;
  }
  .bd-customer__name { font-weight: 600; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bd-item { color: #64748b; font-size: 12px; max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .bd-pill {
    display: inline-flex; padding: 4px 10px; border-radius: 999px;
    font-size: 11px; font-weight: 700; text-transform: capitalize;
  }
  .bd-pill.paid { background: #dcfce7; color: #166534; }
  .bd-pill.pending { background: #ffedd5; color: #9a3412; }
  .bd-pill.cancelled { background: #fee2e2; color: #991b1b; }
  .bd-empty { padding: 32px 16px; text-align: center; color: #64748b; font-size: 14px; }
  @media (max-width: 1024px) {
    .bd-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .bd-mid { grid-template-columns: 1fr; }
  }
  @media (max-width: 560px) {
    .bd-kpis { grid-template-columns: 1fr; }
    .bd-table-wrap { overflow-x: auto; }
    .bd-table { min-width: 720px; }
  }
`;

export default function VendorReportsPage() {
  const { report } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const period = parseReportPeriod(searchParams.get("period"));
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "pending" | "cancelled">(
    "all",
  );

  const filteredOrders = useMemo(() => {
    const base =
      statusFilter === "all"
        ? report.recentOrders
        : report.recentOrders.filter((o) => o.status === statusFilter);
    return base;
  }, [report.recentOrders, statusFilter]);

  const filteredExportOrders = useMemo(() => {
    if (statusFilter === "all") return report.allOrders;
    return report.allOrders.filter((o) => o.status === statusFilter);
  }, [report.allOrders, statusFilter]);

  const mixTotal =
    report.orderMix.paid + report.orderMix.pending + report.orderMix.cancelled;

  function setPeriod(next: string) {
    const params = new URLSearchParams(searchParams);
    params.set("period", next);
    setSearchParams(params, { replace: true });
  }

  return (
    <div className="bd">
      <style dangerouslySetInnerHTML={{ __html: styles }} />

      <header className="bd__head">
        <div>
          <h1 className="bd__title">Business analytics</h1>
          <p className="bd__sub">{report.rangeLabel} · Your attributed sales</p>
        </div>
        <div className="bd-tabs" role="tablist" aria-label="Report period">
          {REPORT_PERIODS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`bd-tab${period === p.id ? " is-active" : ""}`}
              onClick={() => setPeriod(p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </header>

      <div className="bd-kpis">
        <KpiCard
          label="Customers"
          value={String(report.customers)}
          trend={formatTrend(report.customersChangePercent)}
          trendUp={(report.customersChangePercent ?? 0) >= 0}
          iconClass="bd-kpi__icon--blue"
          icon="◎"
        />
        <KpiCard
          label="Revenue"
          value={formatMoney(report.revenue, report.currency)}
          trend={formatTrend(report.salesChangePercent)}
          trendUp={(report.salesChangePercent ?? 0) >= 0}
          iconClass="bd-kpi__icon--green"
          icon="₱"
        />
        <KpiCard
          label="Profit"
          value={`${report.earningsPercent.toFixed(0)}%`}
          trend={formatTrend(report.earningsChangePercent)}
          trendUp={(report.earningsChangePercent ?? 0) >= 0}
          iconClass="bd-kpi__icon--violet"
          icon="%"
          hint={formatMoney(report.earnings, report.currency)}
        />
        <KpiCard
          label="Orders"
          value={String(report.orderCount)}
          trend={formatTrend(report.ordersChangePercent)}
          trendUp={(report.ordersChangePercent ?? 0) >= 0}
          iconClass="bd-kpi__icon--amber"
          icon="◫"
        />
      </div>

      <div className="bd-mid">
        <section className="bd-card">
          <h2 className="bd-card__title">Order statistics</h2>
          <OrderDonut mix={report.orderMix} total={mixTotal || report.orderCount} />
        </section>
        <section className="bd-card">
          <h2 className="bd-card__title">Sales analytics</h2>
          <SalesLineChart series={report.series} currency={report.currency} />
        </section>
      </div>

      <section className="bd-card">
        <div className="bd-table-head">
          <h2 className="bd-card__title" style={{ margin: 0 }}>
            Recent orders
          </h2>
          <div className="bd-table-actions">
            <select
              className="bd-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as typeof statusFilter)
              }
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              className="bd-export bd-export--primary"
              onClick={() =>
                exportOrdersCsv(filteredExportOrders, report.rangeLabel)
              }
            >
              Export CSV / Excel
            </button>
            <button
              type="button"
              className="bd-export"
              onClick={() => exportSummaryCsv(report)}
            >
              Export summary
            </button>
          </div>
        </div>
        {filteredOrders.length === 0 ? (
          <p className="bd-empty">No orders in this period yet.</p>
        ) : (
          <div className="bd-table-wrap">
            <table className="bd-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>#</th>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Price</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((row, index) => (
                  <tr key={row.id}>
                    <td>{index + 1}</td>
                    <td>
                      <Link to="/vendor/orders">{row.orderName}</Link>
                    </td>
                    <td>
                      <div className="bd-customer">
                        <span className="bd-avatar" aria-hidden>
                          {initials(row.customerName)}
                        </span>
                        <span className="bd-customer__name">
                          {row.customerName}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="bd-item" title={row.itemSummary}>
                        {row.itemSummary}
                      </span>
                    </td>
                    <td style={{ color: "#64748b", fontSize: 12 }}>
                      {new Date(row.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <span className={`bd-pill ${row.status}`}>
                        {row.status}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {formatMoney(row.amount, row.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  trend,
  trendUp,
  icon,
  iconClass,
  hint,
}: {
  label: string;
  value: string;
  trend: string | null;
  trendUp: boolean;
  icon: string;
  iconClass: string;
  hint?: string;
}) {
  return (
    <div className="bd-kpi">
      <div className="bd-kpi__top">
        <p className="bd-kpi__label">{label}</p>
        <span className={`bd-kpi__icon ${iconClass}`} aria-hidden>
          {icon}
        </span>
      </div>
      <p className="bd-kpi__value">{value}</p>
      {hint ? (
        <p className="bd-kpi__trend bd-kpi__muted">{hint} earnings</p>
      ) : null}
      {trend ? (
        <p className={`bd-kpi__trend ${trendUp ? "up" : "down"}`}>
          {trend}{" "}
          <span className="bd-kpi__muted">since previous period</span>
        </p>
      ) : (
        <p className="bd-kpi__trend bd-kpi__muted">vs previous period</p>
      )}
    </div>
  );
}

function OrderDonut({
  mix,
  total,
}: {
  mix: { paid: number; pending: number; cancelled: number };
  total: number;
}) {
  const sum = mix.paid + mix.pending + mix.cancelled || 1;
  const paidPct = (mix.paid / sum) * 100;
  const pendingPct = (mix.pending / sum) * 100;
  const cancelledPct = (mix.cancelled / sum) * 100;
  const r = 70;
  const c = 2 * Math.PI * r;
  const paidLen = (paidPct / 100) * c;
  const pendingLen = (pendingPct / 100) * c;
  const cancelledLen = (cancelledPct / 100) * c;

  return (
    <div className="bd-donut">
      <svg className="bd-donut__svg" viewBox="0 0 180 180">
        <g transform="rotate(-90 90 90)">
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="18"
          />
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke="#0f172a"
            strokeWidth="18"
            strokeDasharray={`${paidLen} ${c}`}
            strokeDashoffset={0}
          />
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke="#3b5bff"
            strokeWidth="18"
            strokeDasharray={`${pendingLen} ${c}`}
            strokeDashoffset={-paidLen}
          />
          <circle
            cx="90"
            cy="90"
            r={r}
            fill="none"
            stroke="#cbd5e1"
            strokeWidth="18"
            strokeDasharray={`${cancelledLen} ${c}`}
            strokeDashoffset={-(paidLen + pendingLen)}
          />
        </g>
        <text
          x="90"
          y="84"
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          fill="#0f172a"
        >
          {total}
        </text>
        <text
          x="90"
          y="102"
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fill="#94a3b8"
        >
          Orders
        </text>
      </svg>
      <div className="bd-legend">
        <LegendRow
          color="#0f172a"
          label="Paid"
          count={mix.paid}
          pct={paidPct}
        />
        <LegendRow
          color="#3b5bff"
          label="Pending"
          count={mix.pending}
          pct={pendingPct}
        />
        <LegendRow
          color="#cbd5e1"
          label="Cancelled"
          count={mix.cancelled}
          pct={cancelledPct}
        />
      </div>
    </div>
  );
}

function LegendRow({
  color,
  label,
  count,
  pct,
}: {
  color: string;
  label: string;
  count: number;
  pct: number;
}) {
  return (
    <div className="bd-legend__row">
      <span className="bd-legend__name">
        <span className="bd-legend__dot" style={{ background: color }} />
        {label}
      </span>
      <span>
        <span className="bd-legend__val">{count}</span>
        <span className="bd-legend__pct">{pct.toFixed(1)}%</span>
      </span>
    </div>
  );
}

function SalesLineChart({
  series,
  currency,
}: {
  series: Array<{ label: string; sales: number }>;
  currency: string;
}) {
  if (series.length === 0) {
    return <p className="bd-empty">No sales in this period.</p>;
  }

  const width = 600;
  const height = 220;
  const pad = { top: 16, right: 12, bottom: 8, left: 12 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const maxY = Math.max(...series.map((p) => p.sales), 1);

  const points = series.map((p, i) => {
    const x =
      pad.left + (series.length === 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
    const y = pad.top + innerH - (p.sales / maxY) * innerH;
    return { x, y, ...p };
  });

  const lineD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaD = `${lineD} L ${points[points.length - 1].x.toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`;

  const labels = series.length > 12
    ? series.filter((_, i) => i % Math.ceil(series.length / 8) === 0).map((p) => p.label)
    : series.map((p) => p.label);

  return (
    <div className="bd-line-wrap">
      <svg className="bd-line-svg" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="bdArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b5bff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#3b5bff" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((t) => (
          <line
            key={t}
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + innerH * (1 - t)}
            y2={pad.top + innerH * (1 - t)}
            stroke="#f1f5f9"
            strokeWidth="1"
          />
        ))}
        <path d={areaD} fill="url(#bdArea)" />
        <path
          d={lineD}
          fill="none"
          stroke="#3b5bff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p) => (
          <circle
            key={p.label + p.sales}
            cx={p.x}
            cy={p.y}
            r="4"
            fill="#fff"
            stroke="#3b5bff"
            strokeWidth="2"
          >
            <title>{`${p.label}: ${formatMoney(p.sales, currency)}`}</title>
          </circle>
        ))}
      </svg>
      <div className="bd-line-labels">
        {labels.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

function csvCell(value: string | number) {
  const s = String(value ?? "");
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function downloadCsv(filename: string, rows: Array<Array<string | number>>) {
  const lines = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", lines], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function safeFilenamePart(value: string) {
  return value.replace(/[^\w\-]+/g, "-").replace(/^-+|-+$/g, "") || "export";
}

function exportOrdersCsv(
  orders: Array<{
    orderName: string;
    customerName: string;
    itemSummary: string;
    createdAt: string;
    status: string;
    amount: number;
    currency: string;
  }>,
  rangeLabel: string,
) {
  const rows: Array<Array<string | number>> = [
    [
      "Order",
      "Customer",
      "Items",
      "Order date",
      "Status",
      "Amount",
      "Currency",
    ],
    ...orders.map((o) => [
      o.orderName,
      o.customerName,
      o.itemSummary,
      new Date(o.createdAt).toLocaleString(),
      o.status,
      o.amount.toFixed(2),
      o.currency,
    ]),
  ];
  downloadCsv(
    `analytics-orders-${safeFilenamePart(rangeLabel)}.csv`,
    rows,
  );
}

function exportSummaryCsv(report: {
  rangeLabel: string;
  revenue: number;
  currency: string;
  orderCount: number;
  customers: number;
  earnings: number;
  earningsPercent: number;
  averageOrderValue: number;
  productsActive: number;
  inventoryUnits: number;
  orderMix: { paid: number; pending: number; cancelled: number };
  series: Array<{ label: string; sales: number; orders: number }>;
}) {
  const rows: Array<Array<string | number>> = [
    ["Analytics summary", report.rangeLabel],
    [],
    ["Metric", "Value"],
    ["Revenue", report.revenue.toFixed(2)],
    ["Currency", report.currency],
    ["Orders", report.orderCount],
    ["Customers", report.customers],
    ["Earnings", report.earnings.toFixed(2)],
    ["Profit margin %", report.earningsPercent.toFixed(1)],
    ["Average order value", report.averageOrderValue.toFixed(2)],
    ["Active products", report.productsActive],
    ["Inventory units", report.inventoryUnits],
    ["Orders paid", report.orderMix.paid],
    ["Orders pending", report.orderMix.pending],
    ["Orders cancelled", report.orderMix.cancelled],
    [],
    ["Sales by period", ""],
    ["Period label", "Sales", "Orders"],
    ...report.series.map((p) => [p.label, p.sales.toFixed(2), p.orders]),
  ];
  downloadCsv(
    `analytics-summary-${safeFilenamePart(report.rangeLabel)}.csv`,
    rows,
  );
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}