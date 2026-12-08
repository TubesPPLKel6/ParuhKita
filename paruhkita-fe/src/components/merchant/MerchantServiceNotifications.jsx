import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';

function getErrorMessage(error) {
  return error.response?.data?.message
    || (error.request ? 'Tidak dapat memuat notifikasi.' : error.message);
}

export default function MerchantServiceNotifications() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let active = true;
    const loadNotifications = () => {
      api.get('/v1/merchant/notifications/inbox')
        .then(({ data }) => {
          if (active) {
            setNotifications(data.data || []);
            setErrorMessage('');
          }
        })
        .catch((error) => {
          if (active) setErrorMessage(getErrorMessage(error));
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    loadNotifications();
    const refreshId = window.setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      window.clearInterval(refreshId);
    };
  }, []);

  const openNotification = async (notification) => {
    if (!notification.is_read) {
      try {
        await api.patch(`/v1/merchant/notifications/inbox/${notification.id}/read`);
        setNotifications((current) => current.map((item) => (
          item.id === notification.id ? { ...item, is_read: true } : item
        )));
      } catch (error) {
        setErrorMessage(getErrorMessage(error));
        return;
      }
    }

    setOpen(false);
    navigate('/merchant/service-orders');
  };

  const unreadCount = notifications.filter((notification) => !notification.is_read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="relative rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
        title="Notifikasi pesanan jasa"
        aria-label="Notifikasi pesanan jasa"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pk-gold px-1 text-[9px] font-black text-pk-navy">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-pk-border bg-white text-pk-navy shadow-xl">
          <div className="border-b border-pk-border px-4 py-3">
            <p className="text-xs font-extrabold">Notifikasi Pesanan Jasa</p>
            <p className="mt-1 text-[10px] text-pk-muted">{unreadCount} belum dibaca</p>
          </div>
          {loading && <p role="status" className="px-4 py-5 text-xs text-pk-muted">Memuat notifikasi...</p>}
          {!loading && errorMessage && <p role="alert" className="px-4 py-5 text-xs text-rose-700">{errorMessage}</p>}
          {!loading && !errorMessage && notifications.length === 0 && (
            <p className="px-4 py-5 text-xs text-pk-muted">Belum ada notifikasi pesanan jasa.</p>
          )}
          {!loading && notifications.length > 0 && (
            <div className="max-h-80 overflow-y-auto">
              {notifications.map((notification) => (
                <button
                  type="button"
                  key={notification.id}
                  onClick={() => openNotification(notification)}
                  className={`block w-full border-b border-pk-border px-4 py-3 text-left transition last:border-b-0 hover:bg-pk-soft ${notification.is_read ? 'bg-white' : 'bg-[#EAF6FB]'}`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-xs font-bold">{notification.title}</span>
                    {!notification.is_read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-pk-cyan" />}
                  </span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-pk-muted">{notification.message}</span>
                  <span className="mt-1 block text-[10px] text-pk-muted">{notification.created_at_label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
