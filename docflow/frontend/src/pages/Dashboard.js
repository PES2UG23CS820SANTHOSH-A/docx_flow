import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { getDashboard } from "../utils/api";

const COLORS = ["#e8ff47", "#47ffe8", "#ff4747", "#ffaa47", "#8847ff"];

export default function Dashboard({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard()
      .then((r) => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /><div>Loading dashboard...</div></div>;

  if (!data) return (
    <div>
      <div className="page-header">
        <div className="page-title">Dashboard</div>
        <div className="page-sub">No data yet — upload your first document</div>
      </div>
      <button className="btn btn-primary" onClick={() => onNavigate("upload")}>↑ Upload Document</button>
    </div>
  );

  const { summary, shift_summary, machine_summary, recent_uploads } = data;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Dashboard</div>
        <div className="page-sub">Manufacturing OCR operational overview</div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Uploads</div>
          <div className="stat-value accent">{summary.total_documents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Processed</div>
          <div className="stat-value ok">{summary.processed_documents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Failed</div>
          <div className="stat-value danger">{summary.failed_documents}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Validation Errors</div>
          <div className="stat-value warn">{summary.records_with_errors}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Reviewed</div>
          <div className="stat-value">{summary.reviewed_records}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Qty Produced</div>
          <div className="stat-value accent" style={{ fontSize: 28 }}>{summary.total_quantity_produced.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pass Rate</div>
          <div className="stat-value ok">{summary.validation_pass_rate}%</div>
        </div>
      </div>

      <div className="chart-grid">
        {shift_summary.length > 0 && (
          <div className="card">
            <div className="section-title">Shift-wise Production</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={shift_summary} barSize={32}>
                <XAxis dataKey="shift" stroke="#444" tick={{ fill: "#666", fontSize: 12, fontFamily: "Space Mono" }} />
                <YAxis stroke="#444" tick={{ fill: "#666", fontSize: 11, fontFamily: "Space Mono" }} />
                <Tooltip
                  contentStyle={{ background: "#111", border: "1px solid #2a2a2a", borderRadius: 4, fontFamily: "Space Mono", fontSize: 12 }}
                  labelStyle={{ color: "#e8ff47" }}
                />
                <Bar dataKey="total_qty" fill="#e8ff47" radius={[2, 2, 0, 0]} name="Total Qty" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {machine_summary.length > 0 && (
          <div className="card">
            <div className="section-title">Machine-wise Output</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={machine_summary.slice(0, 8)} barSize={28} layout="vertical">
                <XAxis type="number" stroke="#444" tick={{ fill: "#666", fontSize: 11, fontFamily: "Space Mono" }} />
                <YAxis dataKey="machine_number" type="category" stroke="#444" tick={{ fill: "#aaa", fontSize: 11, fontFamily: "Space Mono" }} width={60} />
                <Tooltip
                  contentStyle={{ background: "#111", border: "1px solid #2a2a2a", borderRadius: 4, fontFamily: "Space Mono", fontSize: 12 }}
                />
                <Bar dataKey="total_qty" fill="#47ffe8" radius={[0, 2, 2, 0]} name="Total Qty" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {shift_summary.length > 0 && (
          <div className="card">
            <div className="section-title">Shift Distribution</div>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={shift_summary} dataKey="count" nameKey="shift" cx="50%" cy="50%" outerRadius={80} label={({ shift, percent }) => `${shift} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {shift_summary.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: "#111", border: "1px solid #2a2a2a", fontFamily: "Space Mono", fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="card">
          <div className="section-title">Recent Uploads</div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>File</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent_uploads.length === 0 && (
                  <tr><td colSpan={3} style={{ color: "var(--muted)", fontFamily: "Space Mono", fontSize: 12 }}>No uploads yet</td></tr>
                )}
                {recent_uploads.map((d) => (
                  <tr key={d.id}>
                    <td style={{ fontFamily: "Space Mono", fontSize: 11, color: "var(--muted)" }}>#{d.id}</td>
                    <td style={{ maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13 }}>{d.filename}</td>
                    <td><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    uploaded: ["badge-muted", "UPLOADED"],
    processing: ["badge-warn", "PROCESSING"],
    extracted: ["badge-ok", "EXTRACTED"],
    reviewed: ["badge-accent", "REVIEWED"],
    failed: ["badge-danger", "FAILED"],
  };
  const [cls, label] = map[status] || ["badge-muted", status];
  return <span className={`badge ${cls}`}>{label}</span>;
}
