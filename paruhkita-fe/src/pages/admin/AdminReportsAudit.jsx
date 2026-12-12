import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, BarChart3, Download, FileClock, FileText, History, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import AdminAuditExports from './AdminAuditExports';

const EMPTY_DASHBOARD = {
  summary_trend: [],
};

const PERIOD_LABELS = {
  month: 'Bulan ini',
  week: 'Minggu ini',
  '30-days': '30 hari terakhir',
};

function getErrorMessage(error) {
  return error.response?.data?.message
    || (error.request ? 'Tidak dapat terhubung ke server.' : error.message);
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString('id-ID');
}

function formatDateTime(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function SummaryTrendChart({ data }) {
  const width = 900;
  const height = 265;
  const padding = { top: 20, right: 40, bottom: 32, left: 42 };
  const countSeries = [
    { key: 'users', color: '#00B4D8' },
    { key: 'jobs', color: '#FBB02D' },
    { key: 'applications', color: '#023E8A' },
  ];
  const maxCount = Math.max(1, ...data.flatMap((item) => countSeries.map(({ key }) => item[key])));
  const x = (index) => padding.left
    + (index * (width - padding.left - padding.right)) / Math.max(1, data.length - 1);
  const yCount = (value) => height - padding.bottom
    - (value / maxCount) * (height - padding.top - padding.bottom);
  const yRate = (value) => height - padding.bottom
    - (Math.min(100, Math.max(0, value)) / 100) * (height - padding.top - padding.bottom);
  const points = (key, y) => data.map((item, index) => `${x(index)},${y(item[key])}`).join(' ');
  const labelInterval = Math.max(1, Math.ceil(data.length / 8));
  const rateSegments = [];
  let rateSegment = [];
  data.forEach((item, index) => {
    if (item.acceptance_rate === null || item.acceptance_rate === undefined) {
      if (rateSegment.length) rateSegments.push(rateSegment);
      rateSegment = [];
      return;
    }

    rateSegment.push(`${x(index)},${yRate(item.acceptance_rate)}`);
  });
  if (rateSegment.length) rateSegments.push(rateSegment);

  return (
    <div className="admin-chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Grafik tren kinerja platform">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <g key={ratio}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={yCount(maxCount * ratio)}
              y2={yCount(maxCount * ratio)}
              stroke="#D8E5EE"
              strokeDasharray="3 4"
            />
            <text x="2" y={yCount(maxCount * ratio) + 4} fill="#536B82" fontSize="10">
              {formatNumber(Math.round(maxCount * ratio))}
            </text>
            <text
              x={width - 2}
              y={yRate(ratio * 100) + 4}
              textAnchor="end"
              fill="#536B82"
              fontSize="10"
            >
              {Math.round(ratio * 100)}%
            </text>
          </g>
        ))}
        {data.map((item, index) => (
          (index % labelInterval === 0 || index === data.length - 1) && (
            <text
              key={`${item.label}-${index}`}
              x={x(index)}
              y={height - 5}
              textAnchor="middle"
              fill="#536B82"
              fontSize="10"
            >
              {item.label}
            </text>
          )
        ))}
        {countSeries.map(({ key, color }) => (
          <g key={key}>
            <polyline
              points={points(key, yCount)}
              fill="none"
              stroke={color}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {data.map((item, index) => (
              <circle key={`${key}-${index}`} cx={x(index)} cy={yCount(item[key])} r="3" fill={color} />
            ))}
          </g>
        ))}
        {rateSegments.map((segment, index) => (
          <polyline
            key={`acceptance-rate-segment-${index}`}
            points={segment.join(' ')}
            fill="none"
            stroke="#7C3AED"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {data.map((item, index) => (
          item.acceptance_rate !== null && item.acceptance_rate !== undefined && (
            <circle
              key={`acceptance-rate-${index}`}
              cx={x(index)}
              cy={yRate(item.acceptance_rate)}
              r="3"
              fill="#7C3AED"
            />
          )
        ))}
      </svg>
    </div>
  );
}

export default function AdminReportsAudit() {
  const [period, setPeriod] = useState('month');
  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditTotal, setAuditTotal] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingReports, setLoadingReports] = useState(true);
  const [loadingAudit, setLoadingAudit] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const [reportsError, setReportsError] = useState('');
  const [auditError, setAuditError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/v1/admin/dashboard', { params: { period } })
      .then(({ data }) => {
        if (active) setDashboard({ ...EMPTY_DASHBOARD, ...data.data });
      })
      .catch((error) => {
        if (active) setDashboardError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoadingDashboard(false);
      });

    return () => { active = false; };
  }, [period]);

  useEffect(() => {
    let active = true;
    api.get('/v1/admin/reports')
      .then(({ data }) => {
        if (active) setReports(data.data || []);
      })
      .catch((error) => {
        if (active) setReportsError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoadingReports(false);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    api.get('/v1/activity-logs', { params: { page: 1 } })
      .then(({ data }) => {
        if (active) {
          setAuditLogs(data.data || []);
          setAuditTotal(data.meta?.total ?? null);
        }
      })
      .catch((error) => {
        if (active) setAuditError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoadingAudit(false);
      });

    return () => { active = false; };
  }, []);

  const pendingReports = reports.filter((report) => (
    report.status === 'submitted' || report.status === 'investigating'
  )).length;
  const handlePeriodChange = (event) => {
    setLoadingDashboard(true);
    setDashboardError('');
    setPeriod(event.target.value);
  };

  return (
    <section className="admin-page admin-dashboard-page">
      <header className="admin-hero-card">
        <div>
          <span className="admin-eyebrow">Pengawasan platform</span>
          <h1>Laporan &amp; Audit</h1>
          <p><ShieldCheck size={14} /> Ringkasan kinerja, pengaduan, dan jejak aktivitas admin.</p>
        </div>
        <div className="admin-dashboard-actions">
          <label className="sr-only" htmlFor="reports-audit-period">Periode laporan</label>
          <select
            id="reports-audit-period"
            value={period}
            onChange={handlePeriodChange}
          >
            <option value="month">Bulan ini</option>
            <option value="week">Minggu ini</option>
            <option value="30-days">30 hari terakhir</option>
          </select>
          <Link className="admin-button admin-button-primary" to="/admin/laporan-audit#ekspor-audit">
            <Download size={15} /> Ekspor laporan audit
          </Link>
        </div>
      </header>

      {dashboardError && (
        <div className="admin-alert admin-alert-error" role="alert">
          <AlertTriangle size={16} /> Gagal memuat ringkasan laporan: {dashboardError}
        </div>
      )}

      <section className="admin-dashboard-panel" aria-label="Grafik ringkasan laporan">
        <div className="admin-panel-heading">
          <div>
            <h2><BarChart3 size={18} /> Tren Kinerja Platform</h2>
            <p>Pengguna baru, lowongan baru, lamaran, dan tingkat penerimaan per hari — {PERIOD_LABELS[period]}.</p>
          </div>
          <div className="admin-legend" aria-label="Legenda grafik">
            <span><i className="cyan" /> Pengguna baru</span>
            <span><i className="amber" /> Lowongan baru</span>
            <span><i className="navy" /> Lamaran</span>
            <span><i className="purple" /> Penerimaan</span>
          </div>
        </div>
        {loadingDashboard ? (
          <div className="admin-chart-empty">Memuat grafik ringkasan...</div>
        ) : dashboardError ? (
          <div className="admin-chart-empty">Grafik tidak tersedia karena data gagal dimuat.</div>
        ) : dashboard.summary_trend?.length ? (
          <SummaryTrendChart data={dashboard.summary_trend} />
        ) : (
          <div className="admin-chart-empty">Belum ada data untuk ditampilkan pada periode ini.</div>
        )}
      </section>

      <section className="admin-dashboard-chart-grid">
        <article className="admin-dashboard-panel">
          <div className="admin-panel-heading">
            <div>
              <h2><FileText size={18} /> Pengaduan Mahasiswa</h2>
              <p>Ringkasan laporan masalah yang masuk ke tim admin.</p>
            </div>
            <Link className="admin-button admin-button-outline" to="/admin/reports">
              Kelola pengaduan <ArrowRight size={14} />
            </Link>
          </div>
          {reportsError ? (
            <p className="admin-inline-error" role="alert">Gagal memuat pengaduan: {reportsError}</p>
          ) : loadingReports ? (
            <div className="admin-loading-line"><span /> Memuat data pengaduan...</div>
          ) : (
            <div className="admin-report-summary">
              <div><span>Total pengaduan</span><strong>{formatNumber(reports.length)}</strong></div>
              <div><span>Perlu ditindaklanjuti</span><strong>{formatNumber(pendingReports)}</strong></div>
              <div><span>Selesai / ditutup</span><strong>{formatNumber(reports.length - pendingReports)}</strong></div>
            </div>
          )}
        </article>

        <article className="admin-dashboard-panel">
          <div className="admin-panel-heading">
            <div>
              <h2><History size={18} /> Audit Aktivitas Admin</h2>
              <p>Jejak tindakan admin yang tercatat di sistem.</p>
            </div>
            <Link className="admin-button admin-button-outline" to="/admin/log-aktivitas">
              Buka log <ArrowRight size={14} />
            </Link>
          </div>
          <div className="admin-audit-count">
            <FileClock size={23} />
            <div>
              <strong>{auditTotal === null ? '—' : formatNumber(auditTotal)}</strong>
              <span>catatan audit tersimpan</span>
            </div>
            <Link to="/admin/laporan-audit#ekspor-audit" aria-label="Buka ekspor audit">
              <Download size={17} />
            </Link>
          </div>
          {auditError ? (
            <p className="admin-inline-error" role="alert">Gagal memuat audit: {auditError}</p>
          ) : loadingAudit ? (
            <div className="admin-loading-line"><span /> Memuat aktivitas audit...</div>
          ) : auditLogs.length === 0 ? (
            <p className="admin-report-empty">Belum ada aktivitas admin yang tercatat.</p>
          ) : (
            <div className="admin-audit-list">
              {auditLogs.slice(0, 5).map((log) => (
                <article key={log.id}>
                  <span className={`admin-audit-action is-${log.action_type}`}>{log.action_type}</span>
                  <div><strong>{log.description}</strong><time>{formatDateTime(log.created_at)}</time></div>
                </article>
              ))}
            </div>
          )}
        </article>
      </section>

      <section className="admin-dashboard-panel admin-audit-export-callout">
        <div>
          <h2>Buat laporan audit yang dapat diunduh</h2>
          <p>Pilih periode, kategori aktivitas, jenis aksi, role pelaku, dan format CSV, Excel, atau PDF.</p>
        </div>
        <Link className="admin-button admin-button-primary" to="/admin/laporan-audit#ekspor-audit">
          <Download size={15} /> Buka ekspor audit
        </Link>
      </section>

      <AdminAuditExports />
    </section>
  );
}
