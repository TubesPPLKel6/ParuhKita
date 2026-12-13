import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Ban, Bell, Bookmark, BookOpen, BriefcaseBusiness, ChevronLeft, ChevronRight, ClipboardList, GraduationCap, Headphones, History, LogOut, MessageCircle, NotebookPen, ShieldAlert, Search, Star, Users, X, HelpCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Footer from '../Footer';
import BrandMark from '../BrandMark';
import useSidebarCollapsed from '../../hooks/useSidebarCollapsed';
import RankPill from './RankPill';
import { getShared } from '../../api/axios';

const NAV_GROUPS = [
  {
    label: 'Peluang kerja',
    items: [
      { key: 'Cari lowongan', icon: Search, to: '/lowongan' },
      { key: 'Lowongan tersimpan', icon: Bookmark, to: '/lowongan/tersimpan' },
    ],
  },
  {
    label: 'Karier & pembelajaran',
    items: [
      { key: 'Kesiapan karier', icon: GraduationCap, to: '/kesiapan-karier' },
      { key: 'Materi edukasi', icon: BookOpen, to: '/materi-edukasi' },
      { key: 'Riwayat kinerja', icon: Star, to: '/riwayat-kinerja' },
      { key: 'Logbook kerja', icon: NotebookPen, to: '/logbook-kerja' },
      { key: 'Penawaran jasa', icon: BriefcaseBusiness, to: '/student/service-offers' },
    ],
  },
  {
    label: 'Aktivitas & komunikasi',
    items: [
      { key: 'Notifikasi', icon: Bell, to: '/notifikasi' },
      { key: 'Lamaran saya', icon: ClipboardList, to: '/lamaran' },
      { key: 'Pesanan jasa', icon: ClipboardList, to: '/student/service-orders' },
      { key: 'Pesan', icon: MessageCircle, to: '/pesan' },
      { key: 'Daftar blokir', icon: Ban, to: '/daftar-blokir' },
      { key: 'Komunitas', icon: Users, to: '/komunitas' },
      { key: 'Log Aktivitas', icon: History, to: '/log-aktivitas' },
    ],
  },
  {
    label: 'Bantuan',
    items: [
      { key: 'Lapor masalah', icon: ShieldAlert, to: '/lapor-masalah' },
      { key: 'Pusat bantuan', icon: HelpCircle, to: '/pusat-bantuan' },
    ],
  },
];
const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

function initialsOf(name) {
  if (!name) return 'NA';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function deadlineStage(job) {
  if (!job.application_deadline) return null;
  const deadline = new Date(`${job.application_deadline}T23:59:59`);
  const minutes = (deadline - new Date()) / 60000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const deadlineDay = new Date(`${job.application_deadline}T00:00:00`);
  const daysUntilDeadline = Math.round((deadlineDay - today) / 86400000);
  if (minutes > 0 && minutes <= 60) return { key: 'h-1-jam', label: 'akan ditutup dalam kurang dari 1 jam' };
  if (daysUntilDeadline === 1) return { key: 'h-1', label: 'akan ditutup besok' };
  if (daysUntilDeadline === 7) return { key: 'h-7', label: 'akan ditutup dalam 7 hari' };
  return null;
}

export default function StudentShell({ active, children, searchValue = '', onSearchChange }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarCollapsed, toggleSidebar] = useSidebarCollapsed('student');
  const [savedCount, setSavedCount] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pk_bookmarked_jobs') || '[]').length;
    } catch {
      return 0;
    }
  });
  const updateSavedCount = React.useCallback(() => {
    try {
      setSavedCount(JSON.parse(localStorage.getItem('pk_bookmarked_jobs') || '[]').length);
    } catch {
      setSavedCount(0);
    }
  }, []);
  const [notificationCount, setNotificationCount] = React.useState(0);
  const [popupNotification, setPopupNotification] = React.useState(null);
  const [searchHistory, setSearchHistory] = React.useState(() => {
    try {
      const history = JSON.parse(localStorage.getItem('pk_search_history') || '[]');
      return Array.isArray(history) ? history : [];
    } catch {
      return [];
    }
  });
  const [searchHistoryRouteKey, setSearchHistoryRouteKey] = React.useState(null);
  const firstName = user?.name ? user.name.split(' ')[0] : 'Mahasiswa';
  const activeItem = active
    || NAV_ITEMS.find((item) => location.pathname === item.to)?.key
    || NAV_ITEMS.find((item) => location.pathname.startsWith(`${item.to}/`))?.key;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get('search') || '').trim();
    if (query) {
      const nextHistory = [query, ...searchHistory.filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 8);
      setSearchHistory(nextHistory);
      localStorage.setItem('pk_search_history', JSON.stringify(nextHistory));
    }
    setSearchHistoryRouteKey(null);
    navigate(query ? `/lowongan?q=${encodeURIComponent(query)}` : '/lowongan');
  };

  React.useEffect(() => {
    const loadNotifications = () => {
      let savedIds = [];
      try {
        const bookmarks = JSON.parse(localStorage.getItem('pk_bookmarked_jobs') || '[]');
        savedIds = Array.isArray(bookmarks) ? bookmarks.map(Number).filter(Number.isInteger) : [];
      } catch {
        savedIds = [];
      }

      Promise.all([
        getShared('/v1/student/notifications', { params: { bookmark_ids: savedIds } }),
        getShared('/v1/student/notifications/inbox'),
      ])
        .then(([{ data }, inboxResponse]) => {
          const notifications = (data.data || []).map((job) => {
            const stage = deadlineStage(job);
            return stage ? { id: `${job.id}-${stage.key}`, job, stage, isApplied: job.is_applied } : null;
          }).filter(Boolean);
          const dismissed = JSON.parse(sessionStorage.getItem('pk_dismissed_notifications') || '[]');
          const read = JSON.parse(localStorage.getItem('pk_read_notifications') || '[]');
          const activeNotifications = notifications.filter((notification) => (
            !dismissed.includes(notification.id) && !read.includes(notification.id)
          ));
          const unreadInbox = (inboxResponse.data.data || []).filter((notification) => !notification.is_read);
          setNotificationCount(activeNotifications.length + unreadInbox.length);
          if (unreadInbox.length > 0) {
            setPopupNotification({ type: 'inbox', notification: unreadInbox[0] });
          } else if (activeNotifications.length > 0) {
            setPopupNotification({ type: 'deadline', ...activeNotifications[0] });
          } else {
            setPopupNotification(null);
          }
        })
        .catch(() => setNotificationCount(0));
    };
    loadNotifications();
    window.addEventListener('pk-bookmarks-changed', updateSavedCount);
    window.addEventListener('pk-bookmarks-changed', loadNotifications);
    window.addEventListener('pk-notifications-changed', loadNotifications);
    return () => {
      window.removeEventListener('pk-bookmarks-changed', updateSavedCount);
      window.removeEventListener('pk-bookmarks-changed', loadNotifications);
      window.removeEventListener('pk-notifications-changed', loadNotifications);
    };
  }, [updateSavedCount]);

  const dismissPopupNotification = () => {
    if (!popupNotification) return;
    if (popupNotification.type === 'deadline') {
      const dismissed = JSON.parse(sessionStorage.getItem('pk_dismissed_notifications') || '[]');
      const nextDismissed = [...new Set([...dismissed, popupNotification.id])];
      sessionStorage.setItem('pk_dismissed_notifications', JSON.stringify(nextDismissed));
      setNotificationCount((count) => Math.max(0, count - 1));
    }
    setPopupNotification(null);
  };

  React.useEffect(() => {
    if (!popupNotification) return undefined;
    const timeoutId = window.setTimeout(() => setPopupNotification(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [popupNotification]);

  return (
    <div className="flex min-h-screen flex-col bg-pk-canvas print:min-h-0 print:bg-white">
      <header className="sticky top-0 z-40 h-16 shrink-0 bg-pk-navy text-white shadow-sm print:hidden">
        <div className="flex h-full w-full items-center justify-start px-6">
          <div className="flex shrink-0 items-center gap-1">
            <Link to="/lowongan" className="flex items-center gap-2.5">
              <BrandMark />
              <span className={`${sidebarCollapsed ? 'lg:hidden' : ''} text-[19px] font-extrabold tracking-tight`}>ParuhKita</span>
            </Link>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? 'Buka sidebar' : 'Tutup sidebar'}
              className="hidden h-8 w-8 place-items-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-white lg:grid"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          <div className="ml-auto flex items-center gap-3 sm:gap-4">
            <form onSubmit={submitSearch} className="relative hidden w-[232px] items-center gap-2 rounded-full border border-[#4C7FB8] bg-[#0B3C8A]/40 px-3.5 py-2 sm:flex">
              <button type="submit" aria-label="Cari lowongan" className="text-white/70 transition hover:text-white">
                <Search className="h-3.5 w-3.5 shrink-0" />
              </button>
              <input
                key={`${location.pathname}${location.search}`}
                type="text"
                name="search"
                defaultValue={searchValue || new URLSearchParams(location.search).get('q') || ''}
                onFocus={() => setSearchHistoryRouteKey(searchHistory.length > 0 ? location.key : null)}
                onChange={(event) => {
                  onSearchChange?.(event.target.value);
                }}
                placeholder="Cari posisi atau nama usaha"
                className="w-full bg-transparent text-[12px] text-white placeholder:text-white/60 focus:outline-none"
              />
              {location.pathname === '/lowongan' && searchHistoryRouteKey === location.key && searchHistory.length > 0 && (
                <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-pk-border bg-white text-pk-navy shadow-xl">
                  <div className="flex items-center justify-between border-b border-pk-border px-3 py-2">
                    <span className="text-[10px] font-bold text-pk-muted">Riwayat pencarian</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchHistory([]);
                        localStorage.removeItem('pk_search_history');
                      }}
                      className="text-[10px] font-bold text-rose-500 hover:underline"
                    >
                      Hapus semua
                    </button>
                  </div>
                  {searchHistory.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setSearchHistoryRouteKey(null);
                        navigate(`/lowongan?q=${encodeURIComponent(item)}`);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11px] hover:bg-pk-soft"
                    >
                      <Search className="h-3 w-3 text-pk-muted" />
                      <span className="truncate">{item}</span>
                    </button>
                  ))}
                </div>
              )}
            </form>

            <div className="relative">
              <button type="button" onClick={() => navigate('/notifikasi')} className="relative text-white/85 transition hover:text-white" title="Pemberitahuan" aria-label="Pemberitahuan">
                <Bell className="h-5 w-5" />
                {notificationCount > 0 && <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-pk-gold px-1 text-[9px] font-black text-pk-navy">{notificationCount > 9 ? '9+' : notificationCount}</span>}
              </button>
              {popupNotification && (
                <div className="absolute right-0 top-9 z-[60] w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-pk-border bg-white p-4 text-pk-navy shadow-2xl">
                  <div className="flex items-start gap-3">
                    <span className="rounded-xl bg-pk-soft p-2 text-pk-primary"><Bell className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-pk-primary">Pemberitahuan baru</p>
                      {popupNotification.type === 'inbox' ? (
                        <>
                          <p className="mt-1 text-sm font-bold">{popupNotification.notification.title}</p>
                          <p className="mt-1 text-xs leading-relaxed text-pk-muted">{popupNotification.notification.message}</p>
                          <button type="button" onClick={() => { setPopupNotification(null); navigate('/notifikasi'); }} className="mt-3 text-[11px] font-bold text-pk-primary hover:underline">
                            Lihat notifikasi
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="mt-1 text-sm font-bold">{popupNotification.job.title}</p>
                          <p className="mt-1 text-xs leading-relaxed text-pk-muted">
                            {popupNotification.isApplied
                              ? `Lamaranmu ${popupNotification.stage.label}.`
                              : `Lowongan tersimpan ini ${popupNotification.stage.label}. Silakan apply sekarang.`}
                          </p>
                          <button type="button" onClick={() => { dismissPopupNotification(); navigate(`/lowongan/${popupNotification.job.id}${popupNotification.isApplied ? '' : '/lamar'}`); }} className="mt-3 text-[11px] font-bold text-pk-primary hover:underline">
                            {popupNotification.isApplied ? 'Lihat lowongan' : 'Apply sekarang'}
                          </button>
                        </>
                      )}
                    </div>
                    <button type="button" onClick={dismissPopupNotification} aria-label="Tutup notifikasi" className="rounded-lg p-1 text-pk-muted hover:bg-pk-soft hover:text-pk-navy"><X className="h-4 w-4" /></button>
                  </div>
                </div>
              )}
            </div>

            <Link to="/profil" className="flex items-center gap-2.5" title="Profil">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#023E8A] text-[11px] font-bold text-white ring-1 ring-white/25">
                {initialsOf(user?.name)}
              </span>
              <span className="hidden items-center gap-2 sm:flex">
                <span className="text-[12.5px] font-semibold leading-tight text-white">{firstName}</span>
                <RankPill rank={user?.current_rank} size="xs" showName={false} solid />
              </span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-2 py-1.5 text-xs font-semibold text-white/85 transition hover:border-white/50 hover:text-white lg:hidden sm:px-3"
              title="Keluar dari akun"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className={`hidden shrink-0 flex-col border-r border-pk-border bg-white transition-[width] duration-200 lg:flex print:hidden ${sidebarCollapsed ? 'w-[72px]' : 'w-[221px]'}`}>
          {!sidebarCollapsed && (
            <div className="border-b border-pk-border px-5 py-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-pk-muted">Ruang Mahasiswa</p>
              <h2 className="mt-1 text-base font-bold leading-tight text-pk-navy">{firstName}</h2>
              <RankPill rank={user?.current_rank} size="xs" showName={false} solid className="mt-2" />
              <p className="mt-2 text-[11px] leading-relaxed text-pk-muted">Jelajahi peluang dan persiapkan kariermu.</p>
            </div>
          )}

          <nav aria-label="Navigasi mahasiswa" className={`min-h-0 flex-1 overflow-y-auto py-3 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="mb-3 last:mb-0">
                {!sidebarCollapsed && <p className="px-3 pb-1.5 pt-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-pk-muted">{group.label}</p>}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.key === activeItem;
                    const label = `${item.key}${item.key === 'Lowongan tersimpan' && savedCount > 0 ? ` (${savedCount})` : ''}${item.key === 'Notifikasi' && notificationCount > 0 ? ` (${notificationCount})` : ''}`;
                    return (
                      <Link
                        key={item.key}
                        to={item.to}
                        aria-current={isActive ? 'page' : undefined}
                        title={sidebarCollapsed ? label : undefined}
                        aria-label={sidebarCollapsed ? label : undefined}
                        className={`flex items-center rounded-lg py-2.5 text-[13px] font-semibold transition ${
                          sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
                        } ${
                          isActive
                            ? 'bg-pk-primary text-white shadow-xs'
                            : 'text-pk-muted hover:bg-pk-soft hover:text-pk-navy'
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-pk-muted'}`} />
                        {!sidebarCollapsed && <span>{label}</span>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <div className="px-3 pb-4">
              <div className="rounded-xl bg-pk-pastel px-4 py-4">
                <Headphones className="h-5 w-5 text-pk-primary" />
                <p className="mt-2 text-[12px] font-bold text-pk-navy">Butuh bantuan?</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-pk-muted">
                  Tim ParuhKita siap membantu perjalanan kariermu.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/lapor-masalah')}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-pk-primary hover:underline"
                >
                  Hubungi kami <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          )}
          <div className={`border-t border-pk-border p-3 ${sidebarCollapsed ? 'px-2' : ''}`}>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar dari akun"
              title={sidebarCollapsed ? 'Keluar dari akun' : undefined}
              className={`flex w-full items-center rounded-lg py-2.5 text-[13px] font-semibold text-pk-muted transition hover:bg-rose-50 hover:text-rose-700 ${
                sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && <span>Keluar</span>}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <nav aria-label="Navigasi mahasiswa" className="flex gap-2 overflow-x-auto border-b border-pk-border bg-white px-4 py-2 text-xs lg:hidden print:hidden">
            {NAV_ITEMS.map((item) => {
              const isActive = item.key === activeItem;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={`shrink-0 rounded-lg px-3 py-2 font-semibold transition ${
                    isActive ? 'bg-pk-primary text-white' : 'text-pk-muted hover:bg-pk-soft hover:text-pk-navy'
                  }`}
                >
                  {item.key}
                </Link>
              );
            })}
          </nav>

          <main className="flex-1 print:m-0 print:block print:p-0">{children}</main>
          <div className="print:hidden">
            <Footer />
          </div>
        </div>
      </div>
    </div>
  );
}
