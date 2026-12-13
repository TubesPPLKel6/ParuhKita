import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Briefcase,
  Users,
  ClipboardList,
  CalendarDays,
  Ban,
  MessageCircle,
  History,
  Settings,
  UserRound,
  Headphones,
  ArrowRight,
  LogOut,
  NotebookPen,
  Search,
  Star,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import useSidebarCollapsed from '../../hooks/useSidebarCollapsed';
import BrandMark from '../BrandMark';
import MerchantServiceNotifications from './MerchantServiceNotifications';

const NAV_GROUPS = [
  {
    label: 'Utama',
    items: [
      { key: 'Ringkasan', icon: LayoutGrid, to: '/merchant/dashboard' },
    ],
  },
  {
    label: 'Rekrutmen',
    items: [
      { key: 'Lowongan', icon: Briefcase, to: '/merchant/jobs', badgeKey: 'jobs' },
      { key: 'Kandidat', icon: Users, to: '/merchant/candidates', badgeKey: 'candidates' },
      { key: 'Cari Talenta', icon: Search, to: '/merchant/talent-search' },
      { key: 'Riwayat Pekerja', icon: Star, to: '/merchant/work-history' },
      { key: 'Jadwal', icon: CalendarDays, to: '/merchant/jadwal' },
    ],
  },
  {
    label: 'Layanan jasa',
    items: [
      { key: 'Katalog jasa', icon: Briefcase, to: '/merchant/services' },
      { key: 'Pesanan jasa', icon: ClipboardList, to: '/merchant/service-orders' },
    ],
  },
  {
    label: 'Komunikasi',
    items: [
      { key: 'Pesan', icon: MessageCircle, to: '/merchant/messages', badgeKey: 'messages' },
      { key: 'Daftar blokir', icon: Ban, to: '/daftar-blokir' },
      { key: 'Survei Kelayakan', icon: ClipboardList, to: '/merchant/surveys' },
    ],
  },
  {
    label: 'Pengaturan',
    items: [
      { key: 'Log Aktivitas', icon: History, to: '/merchant/log-aktivitas' },
      { key: 'Logbook kerja', icon: NotebookPen, to: '/merchant/logbook-kerja' },
      { key: 'Pengaturan', icon: Settings, to: '/merchant/settings' },
      { key: 'Profil', icon: UserRound, to: '/merchant/profile' },
      { key: 'Pusat bantuan', icon: HelpCircle, to: '/merchant/pusat-bantuan' },
    ],
  },
];
const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

function initialsOf(name) {
  if (!name) return 'KS';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export default function MerchantShell({
  active = 'Jadwal',
  activeTopNav,
  merchant,
  counts = {},
  headerActions,
  showTips = false,
  contentClassName = 'px-6 py-7 lg:px-8',
  children,
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarCollapsed, toggleSidebar] = useSidebarCollapsed('merchant');

  const merchantProfile = merchant ?? user?.merchant_profile;
  const merchantName = merchantProfile?.merchant_name || user?.name || 'Ruang Merchant';
  const address = merchantProfile?.address || user?.phone || '';
  const isVerified = merchantProfile?.is_verified === true;
  const merchantInitials = initialsOf(merchantName);
  const selectedTopNav = activeTopNav || ({
    Ringkasan: 'Dashboard',
    Lowongan: 'Lowongan',
    Kandidat: 'Kandidat',
    'Cari Talenta': 'Talenta',
    'Survei Kelayakan': 'Ulasan',
    Pesan: 'Pesan',
  }[active] || '');

  const badgeFor = (key) => counts?.[key] ?? 0;
  const handleLogout = () => {
    void logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-pk-canvas">
      {/* Header utama */}
      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between bg-pk-navy px-3 text-white shadow-sm sm:px-6">
        <div className="z-10 flex items-center gap-1">
          <button
            type="button"
            onClick={() => navigate('/merchant/dashboard')}
            className="flex items-center gap-1.5 sm:gap-2.5"
          >
            <BrandMark />
            <span className={`${sidebarCollapsed ? 'lg:hidden' : ''} text-base font-extrabold tracking-tight sm:text-lg`}>ParuhKita</span>
          </button>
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

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 text-[13px] font-semibold md:flex">
          <button
            type="button"
            onClick={() => navigate('/merchant/dashboard')}
            className={`transition ${selectedTopNav === 'Dashboard' ? 'text-pk-pastel' : 'text-white hover:text-pk-pastel'}`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/merchant/candidates')}
            className={`transition ${selectedTopNav === 'Kandidat' ? 'text-pk-pastel' : 'text-white/80 hover:text-white'}`}
          >
            Kandidat
          </button>
          <button
            type="button"
            onClick={() => navigate('/merchant/talent-search')}
            className={`transition ${selectedTopNav === 'Talenta' ? 'text-pk-pastel' : 'text-white/80 hover:text-white'}`}
          >
            Talenta
          </button>
          <button
            type="button"
            onClick={() => navigate('/merchant/jobs')}
            className={`transition ${selectedTopNav === 'Lowongan' ? 'text-pk-pastel' : 'text-white/80 hover:text-white'}`}
          >
            Lowongan
          </button>
          <button
            type="button"
            onClick={() => navigate('/merchant/surveys')}
            className={`transition ${selectedTopNav === 'Ulasan' ? 'text-pk-pastel' : 'text-white/80 hover:text-white'}`}
          >
            Ulasan
          </button>
          <button
            type="button"
            onClick={() => navigate('/merchant/messages')}
            className={`transition ${selectedTopNav === 'Pesan' ? 'text-pk-pastel' : 'text-white/80 hover:text-white'}`}
          >
            Pesan
          </button>
        </nav>

        <div className="z-10 flex items-center gap-2 sm:gap-4">
          {headerActions}
          <MerchantServiceNotifications />
          <button
            type="button"
            onClick={() => navigate('/merchant/profile')}
            className="flex items-center gap-2.5 rounded-full px-1 py-1.5 transition hover:bg-white/10"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[11px] font-bold text-pk-navy">
              {merchantInitials}
            </span>
            <span className="hidden text-[13px] font-semibold text-white sm:block">{merchantName}</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar dari akun"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-2 py-2 text-xs font-semibold text-white/85 transition hover:border-white/50 hover:text-white lg:hidden sm:px-3 sm:py-1.5"
            title="Keluar dari akun"
          >
            <LogOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      <nav aria-label="Navigasi merchant" className="flex gap-2 overflow-x-auto border-b border-pk-border bg-white px-4 py-2 text-xs lg:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.key === active;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigate(item.to)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 font-semibold transition ${
                isActive ? 'bg-pk-primary text-white' : 'text-pk-muted hover:bg-pk-soft hover:text-pk-navy'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.key}
            </button>
          );
        })}
      </nav>

      <div className="flex min-h-0 flex-1">
        {/* Sidebar */}
        <aside className={`hidden shrink-0 flex-col border-r border-pk-border bg-white transition-[width] duration-200 lg:flex ${sidebarCollapsed ? 'w-[72px]' : 'w-[221px]'}`}>
          {!sidebarCollapsed && (
            <div className="border-b border-pk-border px-5 py-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-pk-muted">Ruang Merchant</p>
              <h2 className="mt-1 text-base font-bold leading-tight text-pk-navy">{merchantName}</h2>
              <p className="mt-0.5 text-[11px] text-pk-muted">{address}</p>
              <span
                className={`mt-3 inline-flex items-center rounded-md px-2 py-1 text-[10px] font-bold ${
                  isVerified ? 'bg-pk-cyan text-pk-navy' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isVerified ? 'Usaha terverifikasi!' : 'Menunggu verifikasi'}
              </span>
            </div>
          )}

          <nav aria-label="Menu merchant" className={`min-h-0 flex-1 overflow-y-auto py-3 ${sidebarCollapsed ? 'px-2' : 'px-3'}`}>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="mb-3 last:mb-0">
                {!sidebarCollapsed && <p className="px-3 pb-1.5 pt-2 text-[9px] font-extrabold uppercase tracking-[0.12em] text-pk-muted">{group.label}</p>}
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = item.key === active;
                    const badge = item.badgeKey ? badgeFor(item.badgeKey) : 0;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => navigate(item.to)}
                        title={sidebarCollapsed ? item.key : undefined}
                        aria-label={sidebarCollapsed ? item.key : undefined}
                        className={`flex w-full items-center rounded-lg py-2.5 text-left text-[13px] font-semibold transition ${
                          sidebarCollapsed ? 'justify-center px-0' : 'gap-3 px-3'
                        } ${
                          isActive
                            ? 'bg-pk-primary text-white shadow-xs'
                            : 'text-pk-muted hover:bg-pk-soft hover:text-pk-navy'
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-pk-muted'}`} />
                        {!sidebarCollapsed && <span className="flex-1">{item.key}</span>}
                        {!sidebarCollapsed && badge > 0 && (
                          <span className="rounded-full bg-pk-gold px-1.5 py-0.5 text-[10px] font-bold leading-none text-pk-navy">
                            {badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && <div className="px-3 pb-4">
            <div className="rounded-xl bg-pk-pastel px-4 py-4">
              <Headphones className="h-5 w-5 text-pk-primary" />
              <p className="mt-2 text-[12px] font-bold text-pk-navy">Butuh bantuan?</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-pk-muted">
                Tim ParuhKita siap membantu rekrutmenmu.
              </p>
              <button type="button" className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-pk-primary">
                Hubungi kami <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {showTips && (
              <div className="mt-4 rounded-xl bg-pk-soft px-4 py-3">
                <p className="text-[11px] font-bold text-pk-navy">Tips Seleksi</p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-pk-muted">
                  Berikan feedback maksimal 3 hari setelah wawancara agar kandidat tetap terhubung.
                </p>
              </div>
            )}
          </div>}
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

        {/* Kolom konten + footer */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className={`min-w-0 flex-1 ${contentClassName}`}>
            <div className="merchant-page mx-auto w-full max-w-[1440px]">{children}</div>
          </main>

          <footer className="flex flex-col items-center justify-between gap-3 bg-pk-navy px-6 py-5 text-white sm:flex-row lg:px-8">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-pk-cyan">
                <svg className="h-3.5 w-3.5 fill-current text-white" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z" opacity="0.3" />
                  <circle cx="16.5" cy="14.5" r="3.2" fill="#FBB02D" />
                </svg>
              </span>
              <div>
                <p className="text-[12px] font-bold leading-none">ParuhKita</p>
                <p className="mt-1 text-[10px] text-white/70">Langkah kecil, masa depan besar. &copy; 2026 ParuhKita</p>
              </div>
            </div>
            <nav className="flex items-center gap-6 text-[11px] font-medium text-white/80">
              <button type="button" className="transition hover:text-white">Pusat bantuan</button>
              <button type="button" className="transition hover:text-white">Privasi</button>
              <button type="button" className="transition hover:text-white">Ketentuan</button>
            </nav>
          </footer>
        </div>
      </div>
    </div>
  );
}
