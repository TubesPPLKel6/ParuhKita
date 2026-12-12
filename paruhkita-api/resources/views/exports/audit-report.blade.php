<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Laporan Audit ParuhKita</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 9px; color: #172b4d; }
        h1 { font-size: 18px; margin-bottom: 4px; }
        p { margin: 3px 0; color: #52657a; }
        table { width: 100%; border-collapse: collapse; margin-top: 16px; }
        th, td { border: 1px solid #d6e0ea; padding: 5px; text-align: left; vertical-align: top; }
        th { background: #eaf3f8; }
        tr { page-break-inside: avoid; }
    </style>
</head>
<body>
    <h1>Laporan Audit ParuhKita</h1>
    <p>Periode: {{ $request->start_date->format('d/m/Y') }} - {{ $request->end_date->format('d/m/Y') }}</p>
    <p>Kategori: {{ \App\Exports\AuditLogExport::CATEGORIES[$request->category] ?? $request->category }}</p>
    <p>Jenis aksi: {{ $request->action_type ?: 'Semua' }} | Role pelaku: {{ $request->actor_role ?: 'Semua' }}</p>
    <p>Total aktivitas: {{ $logs->count() }}</p>

    <table>
        <thead>
            <tr>
                <th>ID</th>
                <th>Waktu</th>
                <th>Nama pelaku</th>
                <th>Email</th>
                <th>Role</th>
                <th>Kategori</th>
                <th>Jenis aksi</th>
                <th>Keterangan</th>
                <th>Subjek</th>
                <th>ID subjek</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($logs as $log)
                <tr>
                    <td>{{ $log->id }}</td>
                    <td>{{ $log->created_at?->format('Y-m-d H:i:s') }}</td>
                    <td>{{ $log->user?->name ?? 'Pengguna dihapus' }}</td>
                    <td>{{ $log->user?->email ?? '' }}</td>
                    <td>{{ $log->role }}</td>
                    <td>{{ \App\Exports\AuditLogExport::categoryLabelFor($log->role, $log->subject_type) }}</td>
                    <td>{{ $log->action_type }}</td>
                    <td>{{ $log->description }}</td>
                    <td>{{ $log->subject_type }}</td>
                    <td>{{ $log->subject_id }}</td>
                </tr>
            @empty
                <tr><td colspan="10">Tidak ada aktivitas pada filter yang dipilih.</td></tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>
