"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { fetchApplications } from "@/store/slices/applicationsSlice";
import { getJob } from "@/services/jobsService"; // detail fetching moved to ApplicationDetails
import { useSearchParams, usePathname, useRouter } from "next/navigation";

// Status text + color (inline so we don't touch your CSS)
const STATUS_LABEL = { p: "Pending", a: "Accepted", r: "Rejected" };
const STATUS_COLOR = { p: "#F59E0B", a: "#16A34A", r: "#EF4444" }; // amber, green, red

// Inline SVG placeholder (never 404s)
const DEFAULT_LOGO_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='50' height='49'>
      <rect width='100%' height='100%' rx='8' ry='8' fill='#EEF2FF'/>
      <text x='50%' y='55%' text-anchor='middle' font-size='22' fill='#6366F1'>🏢</text>
    </svg>`
  );

// Same filter control you had before (range select)
const RANGE_OPTIONS = [
  { label: "Last 6 Months", value: "6m", months: 6 },
  { label: "Last 12 Months", value: "12m", months: 12 },
  { label: "Last 16 Months", value: "16m", months: 16 },
  { label: "Last 24 Months", value: "24m", months: 24 },
  { label: "Last 5 year", value: "5y", months: 60 },
];

const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

export default function JobListingsTable() {
  const dispatch = useDispatch();
  const { list, loading, error } = useSelector((s) => s.applications) || {
    list: { results: [], count: 0, next: null, previous: null },
    loading: false,
    error: null,
  };

  // client-side range filter (inherits your previous select UI)
  const [range, setRange] = useState(RANGE_OPTIONS[0].value);

  // Cache job details so we can show location/logo without backend changes
  const [jobCache, setJobCache] = useState({});

  // open inline detail by setting query param
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  // Initial fetch – backend scopes to logged-in cleaner
  useEffect(() => {
    dispatch(fetchApplications());
  }, [dispatch]);

  // Fetch missing jobs to fill location/logo
  useEffect(() => {
    const items = Array.isArray(list?.results) ? list.results : [];
    const missing = [];
    for (const a of items) {
      const jobId = a?.job;
      if (!jobId) continue;
      if (!jobCache[jobId]) missing.push(jobId);
    }
    if (!missing.length) return;

    (async () => {
      try {
        const unique = [...new Set(missing)];
        const results = await Promise.all(
          unique.map((id) => getJob(id).then(({ data }) => ({ id, data })).catch(() => null))
        );
        const next = {};
        for (const r of results) if (r?.id) next[r.id] = r.data;
        if (Object.keys(next).length) setJobCache((c) => ({ ...c, ...next }));
      } catch {
        /* non-fatal */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);

  const openDetail = (id) => {
    const qs = new URLSearchParams(search.toString());
    qs.set("application", String(id));
    router.push(`${pathname}?${qs.toString()}`);
  };

  const rows = useMemo(() => {
    const items = Array.isArray(list?.results) ? list.results : [];
    const selected = RANGE_OPTIONS.find((o) => o.value === range) || RANGE_OPTIONS[0];
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - selected.months);

    return items
      .map((a, idx) => {
        const id = a.application_id || a.id || `row-${idx}`;
        const jobId = a.job;
        const job = jobId ? jobCache[jobId] : null;

        const title = a.job_title || job?.title || "—";
        const where = a.job_location || job?.location || "—";

        const logoUrl =
          a.employer_logo ||
          job?.employer_logo ||
          job?.employer?.user?.profile_picture ||
          "";
        const logo = logoUrl || DEFAULT_LOGO_SVG;

        const date = a.date_applied || a.created_at || a.updated_at || null;
        const statusCode = String(a.status || "p").toLowerCase();
        const statusText = STATUS_LABEL[statusCode] || a.status || "Pending";

        return { id, jobId, logo, title, where, date, statusCode, statusText };
      })
      .filter((r) => {
        if (!r.date) return true;
        const d = new Date(r.date);
        if (isNaN(d.getTime())) return true;
        return d >= cutoff;
      });
  }, [list, jobCache, range]);

  return (
    <div className="tabs-box">
      <div className="widget-title">
        <h4>My Applied Jobs</h4>

        {/* ← same top-right filter control as before */}
        <div className="chosen-outer">
          <select
            className="chosen-single form-select"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            {RANGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="widget-content">
        <div className="table-outer">
          <table className="default-table manage-job-table">
            <thead>
              <tr>
                <th>Job Title</th>
                <th>Date Applied</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading && (
                <tr>
                  <td colSpan={4}>Loading…</td>
                </tr>
              )}

              {!loading && error && (
                <tr>
                  <td colSpan={4} style={{ color: "#b91c1c" }}>{error}</td>
                </tr>
              )}

              {!loading && !error && rows.length === 0 && (
                <tr>
                  <td colSpan={4}>No applications found.</td>
                </tr>
              )}

              {!loading &&
                !error &&
                rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="job-block">
                        <div className="inner-box">
                          <div className="content">
                            <span className="company-logo">
                              <img
                                src={r.logo}
                                width={50}
                                height={49}
                                alt="logo"
                                onError={(e) => {
                                  try { e.currentTarget.src = DEFAULT_LOGO_SVG; } catch {}
                                }}
                              />
                            </span>

                            <h4>
                              {r.jobId ? (
                                <Link href={`/job-single-v3/${r.jobId}`}>{r.title}</Link>
                              ) : (
                                r.title
                              )}
                            </h4>

                            <ul className="job-info">
                              <li>
                                <span className="icon flaticon-map-locator"></span>
                                {r.where || "—"}
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>{fmtDate(r.date)}</td>

                    <td className="status">
                      <span style={{ color: STATUS_COLOR[r.statusCode] || "inherit" }}>
                        {r.statusText}
                      </span>
                    </td>

                    <td>
                      <div className="option-box">
                        <ul className="option-list">
                          <li>
                            <button
                              type="button"
                              data-text="View Application"
                              onClick={() => openDetail(r.id)}
                            >
                              <span className="la la-eye"></span>
                            </button>
                          </li>
                        </ul>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
