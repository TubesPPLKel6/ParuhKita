import React, { useCallback, useEffect, useState } from 'react';
import { Ban, Search, UserRoundX } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import MerchantShell from '../components/merchant/MerchantShell';
import StudentShell from '../components/student/StudentShell';

function roleLabel(role) {
  return role === 'merchant' ? 'Merchant' : 'Mahasiswa';
}

function BlockedUsersContent() {
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadBlockedUsers = useCallback(async () => {
    try {
      const response = await api.get('/v1/blocks');
      setBlockedUsers(response.data.data || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Gagal memuat daftar blokir.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBlockedUsers();
  }, [loadBlockedUsers]);

  const searchUsers = async (event) => {
    event.preventDefault();
    const query = search.trim();
    if (query.length < 2) return;

    setSearching(true);
    setError('');
    setNotice('');
    try {
      const response = await api.get('/v1/blocks/search', { params: { q: query } });
      setResults(response.data.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Pencarian akun gagal.');
    } finally {
      setSearching(false);
    }
  };

  const blockUser = async (target) => {
    if (!window.confirm(`Blokir ${target.name}? Pesan baru di antara kalian akan dicegah, tetapi riwayat percakapan tetap tersimpan.`)) {
      return;
    }

    setError('');
    setNotice('');
    try {
      await api.post('/v1/blocks', { user_id: target.id });
      setNotice(`${target.name} ditambahkan ke daftar blokir.`);
      setResults((current) => current.filter((user) => user.id !== target.id));
      await loadBlockedUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Akun gagal diblokir.');
    }
  };

  const unblockUser = async (target) => {
    setError('');
    setNotice('');
    try {
      await api.delete(`/v1/blocks/${target.id}`);
      setNotice(`${target.name} dihapus dari daftar blokir.`);
      await loadBlockedUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Akun gagal dibuka blokirnya.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <p className="text-[11px] font-medium text-pk-muted">Pengaturan akun</p>
        <h1 className="mt-1 text-2xl font-extrabold text-pk-navy">Daftar Blokir Personal</h1>
        <p className="mt-1 text-[12px] text-pk-muted">
          Pilih akun mahasiswa atau merchant yang ingin Anda blokir. Pemblokiran hanya berlaku pada akun Anda.
        </p>
      </header>

      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[12px] text-emerald-700">{notice}</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-pk-border bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <Search className="h-4 w-4 text-pk-primary" />
            <h2 className="text-[14px] font-bold text-pk-navy">Tambah akun ke daftar blokir</h2>
          </div>
          <form onSubmit={searchUsers} className="flex gap-2">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama akun (min. 2 karakter)"
              aria-label="Cari akun untuk diblokir"
              className="h-10 min-w-0 flex-1 rounded-lg border border-pk-border bg-pk-canvas px-3 text-[12px] outline-none focus:border-pk-cyan"
            />
            <button
              type="submit"
              disabled={searching || search.trim().length < 2}
              className="inline-flex items-center gap-1.5 rounded-lg bg-pk-primary px-3.5 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              {searching ? 'Mencari...' : 'Cari'}
            </button>
          </form>

          <div className="mt-4 divide-y divide-pk-border/70">
            {searching ? (
              <p className="py-6 text-center text-[11px] text-pk-muted">Mencari akun...</p>
            ) : results.length > 0 ? (
              results.map((target) => (
                <div key={target.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-pk-navy">{target.name}</p>
                    <p className="mt-0.5 text-[10px] text-pk-muted">{roleLabel(target.role)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => blockUser(target)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-[10px] font-bold text-rose-600 hover:bg-rose-50"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Blokir
                  </button>
                </div>
              ))
            ) : search.trim().length >= 2 ? (
              <p className="py-6 text-center text-[11px] text-pk-muted">Tidak ada akun yang cocok atau semua hasil sudah diblokir.</p>
            ) : (
              <p className="py-6 text-center text-[11px] text-pk-muted">Cari nama akun untuk menambahkannya ke daftar blokir.</p>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-pk-border bg-white p-5">
          <div className="mb-4 flex items-center gap-2">
            <UserRoundX className="h-4 w-4 text-pk-primary" />
            <h2 className="text-[14px] font-bold text-pk-navy">Akun yang diblokir</h2>
            <span className="rounded bg-pk-soft px-1.5 py-0.5 text-[10px] font-semibold text-pk-muted">{blockedUsers.length}</span>
          </div>
          {loading ? (
            <p className="py-6 text-center text-[11px] text-pk-muted">Memuat daftar blokir...</p>
          ) : blockedUsers.length === 0 ? (
            <p className="py-6 text-center text-[11px] text-pk-muted">Belum ada akun yang diblokir.</p>
          ) : (
            <ul className="divide-y divide-pk-border/70">
              {blockedUsers.map((target) => (
                <li key={target.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-pk-navy">{target.name}</p>
                    <p className="mt-0.5 text-[10px] text-pk-muted">{roleLabel(target.role)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => unblockUser(target)}
                    className="shrink-0 rounded-lg border border-pk-border px-3 py-2 text-[10px] font-bold text-pk-primary hover:bg-pk-soft"
                  >
                    Buka blokir
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default function BlockedUsers() {
  const { user } = useAuth();
  const isMerchant = user?.role === 'merchant';
  const [merchant, setMerchant] = useState(null);

  useEffect(() => {
    if (!isMerchant) return;
    api.get('/v1/merchant/profile')
      .then((response) => setMerchant(response.data.data))
      .catch(() => setMerchant(null));
  }, [isMerchant]);

  if (isMerchant) {
    return (
      <MerchantShell
        active="Daftar blokir"
        merchant={merchant}
        showTips={false}
        contentClassName="px-6 py-7 lg:px-8"
      >
        <BlockedUsersContent />
      </MerchantShell>
    );
  }

  return (
    <StudentShell active="Daftar blokir">
      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <BlockedUsersContent />
      </div>
    </StudentShell>
  );
}
