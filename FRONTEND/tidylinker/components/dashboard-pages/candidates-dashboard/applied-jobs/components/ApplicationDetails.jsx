"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getApplication } from "@/services/jobsService";

// SVG fallback (no 404s)
const FALLBACK_LOGO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'>
      <rect width='100%' height='100%' rx='10' ry='10' fill='#EEF2FF'/>
      <text x='50%' y='58%' font-size='26' text-anchor='middle' fill='#4F46E5'>🏢</text>
    </svg>`
  );

const STATUS_LABEL = { p: "Pending", a: "Accepted", r: "Rejected" };
const STATUS_COLOR = { p: "#6b7280", a: "#059669", r: "#dc2626" }; // gray, green, red
const STATUS_BG = { p: "#F3F4F6", a: "#ECFDF5", r: "#FEE2E2" }; // soft backgrounds

const fmtDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return (
    d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) +
    " · " +
    d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
  );
};

export default function ApplicationDetails() {
  const router = useRouter();
  const search = useSearchParams();
  const id = search.get("application");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError("");
    (async () => {
      try {
        const { data } = await getApplication(id);
        setData(data);
        // eslint-disable-next-line no-console
        console.debug("[ApplicationDetails] payload:", data);
      } catch (e) {
        setError(e?.response?.data?.detail || e?.message || "Failed to load application");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const statusKey = String(data?.status || "p").toLowerCase();
  const statusColor = STATUS_COLOR[statusKey] || STATUS_COLOR.p;
  const statusBg = STATUS_BG[statusKey] || STATUS_BG.p;
  const statusText = STATUS_LABEL[statusKey] || "Pending";

  // Try multiple keys for applied date (your payloads vary)
  const appliedAt =
    data?.applied_at || data?.date_applied || data?.created || data?.created_at || null;

  const back = () => router.push("/candidates-dashboard/applied-jobs");
  if (!id) return null;

  return (
    <div className="tabs-box">
      <div
        className="widget-title"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
      >
        <h4>Application Details</h4>
        <button className="theme-btn btn-style-three" onClick={back}>
          ← Back to list
        </button>
      </div>

      <div className="widget-content">
        {loading && <p>Loading…</p>}
        {error && !loading && <p style={{ color: "#b91c1c" }}>{String(error)}</p>}

        {!loading && !error && data && (
          <>
            {/* Header card */}
            <div
              className="job-block"
              style={{
                background: "#fff",
                border: "1px solid #eef0f4",
                borderRadius: 12,
                padding: 14,
                marginBottom: 12,
              }}
            >
              <div className="inner-box" style={{ padding: 0 }}>
                <div
                  className="content"
                  style={{ display: "flex", alignItems: "center", gap: 14 }}
                >
                  <span className="company-logo" style={{ flex: "0 0 auto" }}>
                    <img
                      src={data.company_logo || data.employer_logo || FALLBACK_LOGO}
                      width={64}
                      height={64}
                      alt="logo"
                      style={{ borderRadius: 12 }}
                      onError={(e) => {
                        try {
                          e.currentTarget.src = FALLBACK_LOGO;
                        } catch {}
                      }}
                    />
                  </span>

                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ margin: 0 }}>
                      {data.job ? (
                        <Link href={`/job-single-v3/${data.job}`}>
                          {data.job_title || `Job #${data.job}`}
                        </Link>
                      ) : (
                        data.job_title || "—"
                      )}
                    </h4>

                    <ul className="job-info" style={{ marginTop: 4 }}>
                      <li>
                        <span className="icon flaticon-map-locator"></span>
                        {data.job_location || data.location || "—"}
                      </li>
                    </ul>
                  </div>

                  <div style={{ marginLeft: "auto" }}>
                    <span
                      className="status"
                      style={{
                        display: "inline-block",
                        padding: "6px 10px",
                        borderRadius: 20,
                        fontWeight: 600,
                        color: statusColor,
                        background: statusBg,
                      }}
                    >
                      {statusText}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Meta row */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr",
                gap: 8,
                marginBottom: 12,
                color: "#6b7280",
              }}
            >
              <div>
                <span style={{ fontWeight: 600, color: "#111827" }}>Applied:</span>{" "}
                {fmtDateTime(appliedAt)}
              </div>
              {data?.application_id ? (
                <div>
                  <span style={{ fontWeight: 600, color: "#111827" }}>Application ID:</span>{" "}
                  {data.application_id}
                </div>
              ) : null}
              {data?.job ? (
                <div>
                  <span style={{ fontWeight: 600, color: "#111827" }}>Job ID:</span>{" "}
                  {data.job}
                </div>
              ) : null}
            </div>

            {/* Cover letter */}
            <div>
              <h5 style={{ marginBottom: 8 }}>Cover letter</h5>
              <div
                style={{
                  border: "1px solid #eef0f4",
                  borderRadius: 12,
                  padding: 14,
                  background: "#fff",
                  minHeight: 90,
                  whiteSpace: "pre-wrap",
                }}
              >
                {data.cover_letter || "—"}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
