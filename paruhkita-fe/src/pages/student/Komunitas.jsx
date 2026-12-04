import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crown,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import {
  COMMUNITY_TOPICS,
} from '../../components/student/community/communityConstants';
import CommunityFormModal from '../../components/student/community/CommunityFormModal';
import PostFormModal from '../../components/student/community/PostFormModal';
import CommunityPostCard from '../../components/student/community/CommunityPostCard';
import useCommunityRealtime from '../../components/student/community/useCommunityRealtime';

export default function Komunitas() {
  const { token, user } = useAuth();
  const [communities, setCommunities] = useState([]);
  const [posts, setPosts] = useState([]);
  const [realtimeCommentEvent, setRealtimeCommentEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Filters
  const [activeTopic, setActiveTopic] = useState('Semua Postingan');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  // Modals & toast
  const [communityModalOpen, setCommunityModalOpen] = useState(false);
  const [communityFormError, setCommunityFormError] = useState('');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [postFormError, setPostFormError] = useState('');
  const [toast, setToast] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!toast.text) return undefined;
    const timer = setTimeout(() => setToast({ text: '', type: '' }), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadCommunities = useCallback(async () => {
    try {
      const res = await api.get('/v1/communities');
      if (res.data.status) {
        setCommunities(res.data.data || []);
      }
    } catch (err) {
      console.error('Error loading communities:', err);
    }
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/community-posts', {
        params: {
          topic: activeTopic === 'Semua Postingan' ? undefined : activeTopic,
          visibility: visibilityFilter === 'all' ? undefined : visibilityFilter,
          search: search.trim() || undefined,
          bookmarked: bookmarkedOnly ? 'true' : undefined,
        },
      });
      if (res.data.status) {
        setPosts(res.data.data || []);
      }
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal memuat diskusi komunitas.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [activeTopic, visibilityFilter, search, bookmarkedOnly]);

  useEffect(() => {
    loadCommunities();
  }, [loadCommunities]);

  useEffect(() => {
    const timer = setTimeout(loadPosts, 200);
    return () => clearTimeout(timer);
  }, [loadPosts]);

  useCommunityRealtime(token, {
    onCommentCreated: (event) => {
      setPosts((prev) =>
        prev.map((item) =>
          Number(item.id) === Number(event.post_id)
            ? { ...item, comments_count: event.comments_count }
            : item
        )
      );
      setRealtimeCommentEvent({
        type: 'created',
        postId: event.post_id,
        comment: event.comment,
        ts: Date.now(),
      });
    },
    onCommentDeleted: (event) => {
      setPosts((prev) =>
        prev.map((item) =>
          Number(item.id) === Number(event.post_id)
            ? { ...item, comments_count: event.comments_count }
            : item
        )
      );
      setRealtimeCommentEvent({
        type: 'deleted',
        postId: event.post_id,
        commentId: event.comment_id,
        ts: Date.now(),
      });
    },
    onPostUpdated: (event) => {
      if (event.action === 'liked') {
        setPosts((prev) =>
          prev.map((item) =>
            Number(item.id) === Number(event.post_id)
              ? { ...item, likes_count: event.likes_count }
              : item
          )
        );
      } else if (event.action === 'deleted') {
        setPosts((prev) => prev.filter((item) => Number(item.id) !== Number(event.post_id)));
      } else if (['created', 'updated', 'pinned'].includes(event.action)) {
        loadPosts();
        loadCommunities();
      } else if (['community_created', 'community_updated', 'community_deleted', 'member_changed'].includes(event.action)) {
        loadCommunities();
        if (event.action === 'community_deleted') {
          loadPosts();
        }
      }
    },
  });

  const joinedCommunities = communities.filter((c) => c.is_member);

  const handleCreateCommunity = async (payload) => {
    setBusy(true);
    setCommunityFormError('');
    try {
      const res = await api.post('/v1/communities', payload);
      setCommunityModalOpen(false);
      setToast({ text: res.data.message || 'Komunitas baru berhasil dibuat!', type: 'success' });
      await loadCommunities();
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstErr = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;
      setCommunityFormError(firstErr || err.response?.data?.message || 'Gagal membuat komunitas.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinToggle = async (community) => {
    setBusy(true);
    try {
      const res = community.is_member
        ? await api.delete(`/v1/communities/${community.id}/leave`)
        : await api.post(`/v1/communities/${community.id}/join`);
      setToast({ text: res.data.message || 'Keanggotaan diperbarui.', type: 'success' });
      await loadCommunities();
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal memperbarui keanggotaan komunitas.',
        type: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSavePost = async (payload) => {
    setBusy(true);
    setPostFormError('');
    try {
      if (editingPost?.id) {
        const res = await api.put(`/v1/community-posts/${editingPost.id}`, payload);
        setToast({ text: res.data.message || 'Postingan diperbarui.', type: 'success' });
      } else {
        const res = await api.post('/v1/community-posts', payload);
        setToast({ text: res.data.message || 'Informasi berhasil dibagikan!', type: 'success' });
      }
      setPostModalOpen(false);
      setEditingPost(null);
      await Promise.all([loadPosts(), loadCommunities()]);
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstErr = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;
      setPostFormError(firstErr || err.response?.data?.message || 'Gagal menyimpan postingan.');
    } finally {
      setBusy(false);
    }
  };

  const handleLikePost = async (post) => {
    try {
      const res = await api.post(`/v1/community-posts/${post.id}/like`);
      if (res.data.status) {
        setPosts((prev) =>
          prev.map((item) =>
            item.id === post.id
              ? {
                  ...item,
                  is_liked: res.data.data.is_liked,
                  likes_count: res.data.data.likes_count,
                }
              : item
          )
        );
      }
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  };

  const handleBookmarkPost = async (post) => {
    try {
      const res = await api.post(`/v1/community-posts/${post.id}/bookmark`);
      if (res.data.status) {
        setPosts((prev) =>
          prev.map((item) =>
            item.id === post.id
              ? { ...item, is_bookmarked: res.data.data.is_bookmarked }
              : item
          )
        );
      }
    } catch (err) {
      console.error('Error toggling bookmark:', err);
    }
  };

  const handlePinPost = async (post) => {
    try {
      const res = await api.post(`/v1/community-posts/${post.id}/pin`);
      setToast({ text: res.data.message || 'Status sematan diperbarui.', type: 'success' });
      await loadPosts();
    } catch (err) {
      setToast({ text: err.response?.data?.message || 'Gagal mengubah sematan.', type: 'error' });
    }
  };

  const handleDeletePost = async (post) => {
    if (!window.confirm(`Hapus postingan "${post.title}"?`)) return;
    try {
      const res = await api.delete(`/v1/community-posts/${post.id}`);
      setPosts((prev) => prev.filter((item) => item.id !== post.id));
      setToast({ text: res.data.message || 'Postingan dihapus.', type: 'success' });
      await loadCommunities();
    } catch (err) {
      setToast({ text: err.response?.data?.message || 'Gagal menghapus postingan.', type: 'error' });
    }
  };

  const handleCommentCountChange = (postId, exactCount) => {
    setPosts((prev) =>
      prev.map((item) =>
        item.id === postId
          ? { ...item, comments_count: Math.max(0, exactCount) }
          : item
      )
    );
  };

  return (
    <div className="min-h-screen bg-[#F6F9FC] pb-16">
      {/* Toast */}
      {toast.text && (
        <div
          role="status"
          className="fixed top-6 right-6 z-50 max-w-md bg-white border rounded-2xl shadow-xl p-4 flex items-start gap-3"
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-[#102C4D]">
              {toast.type === 'error' ? 'Perhatian' : 'Berhasil'}
            </p>
            <p className="text-xs text-[#536B82] mt-0.5">{toast.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast({ text: '', type: '' })}
            className="text-slate-400 hover:text-slate-600 p-1"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <section className="bg-white border-b border-[#D8E5EE] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold text-[#00B4D8] uppercase tracking-wider block mb-1">
              DARI MAHASISWA, UNTUK MAHASISWA
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#03045E]">
              Komunitas &amp; Ruang Berbagi Info Part-Time
            </h1>
            <p className="text-xs sm:text-sm text-[#536B82] mt-1.5 leading-relaxed">
              Buat atau bergabung dengan komunitas mahasiswa, bagikan info lowongan dari teman, review tempat kerja, dan diskusikan tips kerja paruh waktu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCommunityFormError('');
                setCommunityModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold shadow-xs transition inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Komunitas</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingPost(null);
                setPostFormError('');
                setPostModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold shadow-xs transition inline-flex items-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Bagikan Info</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main 3-Column Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT SIDEBAR: Komunitas Saya & Topik */}
        <aside className="lg:col-span-3 space-y-5">
          {/* Komunitas Saya */}
          <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold text-[#03045E] uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#00B4D8]" />
                <span>Komunitas Saya ({joinedCommunities.length})</span>
              </h2>
            </div>

            {joinedCommunities.length === 0 ? (
              <p className="text-xs text-[#536B82] leading-relaxed">
                Kamu belum bergabung dengan komunitas mana pun. Buat komunitas baru atau klik Gabung di panel kanan.
              </p>
            ) : (
              <div className="space-y-2">
                {joinedCommunities.map((com) => (
                  <Link
                    key={com.id}
                    to={`/komunitas/${com.id}`}
                    className="block p-2.5 rounded-xl bg-[#F6F9FC] hover:bg-[#CAF0F8]/50 border border-[#D8E5EE] transition group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#03045E] group-hover:text-[#023E8A] truncate">
                        {com.name}
                      </span>
                      {com.is_owner && (
                        <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" title="Pengelola Komunitas" />
                      )}
                    </div>
                    <p className="text-[10px] text-[#536B82] mt-0.5">
                      {com.members_count} anggota · {com.posts_count} diskusi
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Filter Topik */}
          <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs space-y-2">
            <h2 className="text-xs font-extrabold text-[#03045E] uppercase tracking-wider mb-2">
              Topik Diskusi
            </h2>
            {['Semua Postingan', ...COMMUNITY_TOPICS].map((topic) => {
              const active = activeTopic === topic && !bookmarkedOnly;
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setBookmarkedOnly(false);
                    setActiveTopic(topic);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    active
                      ? 'bg-[#023E8A] text-white'
                      : 'text-[#536B82] hover:bg-[#F6F9FC] hover:text-[#03045E]'
                  }`}
                >
                  {topic}
                </button>
              );
            })}

            <div className="pt-2 border-t border-[#D8E5EE]">
              <button
                type="button"
                onClick={() => setBookmarkedOnly((prev) => !prev)}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  bookmarkedOnly
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'text-[#536B82] hover:bg-[#F6F9FC]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-current' : ''}`} />
                <span>Postingan Tersimpan</span>
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER: Feed Diskusi */}
        <main className="lg:col-span-6 space-y-4">
          {/* Search & Quick Share */}
          <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari pengalaman kerja, info lowongan, atau diskusi..."
                className="w-full pl-10 pr-3.5 py-2.5 bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingPost(null);
                setPostFormError('');
                setPostModalOpen(true);
              }}
              className="w-full text-left px-4 py-3 rounded-xl bg-[#F6F9FC] hover:bg-[#CAF0F8]/35 border border-dashed border-[#00B4D8]/60 text-xs text-[#536B82] hover:text-[#023E8A] font-medium transition flex items-center justify-between"
            >
              <span>Punya info part-time, tips wawancara, atau pengalaman kerja? Bagikan di sini...</span>
              <span className="px-2.5 py-1 rounded-lg bg-[#00B4D8] text-white font-bold text-[11px] shrink-0 ml-2">
                Tulis
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-[#536B82]">Tampilkan:</span>
              {[
                { key: 'all', label: 'Semua' },
                { key: 'public', label: 'Publik' },
                { key: 'private', label: 'Khusus Anggota (Private)' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setVisibilityFilter(opt.key)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                    visibilityFilter === opt.key
                      ? 'bg-[#023E8A] text-white'
                      : 'bg-[#F6F9FC] text-[#536B82] border border-[#D8E5EE] hover:border-[#00B4D8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Posts List */}
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center">
              <div className="w-8 h-8 border-4 border-[#00B4D8] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-[#536B82] mt-3">Memuat diskusi mahasiswa...</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#D8E5EE] p-10 text-center space-y-2">
              <MessageSquare className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-[#102C4D]">Belum ada postingan pada filter ini</p>
              <p className="text-xs text-[#536B82]">
                Mulai diskusi pertama atau ubah filter topik di sebelah kiri.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <CommunityPostCard
                  key={post.id}
                  post={post}
                  currentUserId={user?.id}
                  realtimeCommentEvent={realtimeCommentEvent}
                  onLike={handleLikePost}
                  onBookmark={handleBookmarkPost}
                  onPin={handlePinPost}
                  onEdit={(item) => {
                    setEditingPost(item);
                    setPostFormError('');
                    setPostModalOpen(true);
                  }}
                  onDelete={handleDeletePost}
                  onCommentCountChange={handleCommentCountChange}
                />
              ))}
            </div>
          )}
        </main>

        {/* RIGHT SIDEBAR: Jelajah Komunitas & Survei Kelayakan */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="bg-white rounded-2xl border border-[#D8E5EE] p-4 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold text-[#03045E] uppercase tracking-wider flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#00B4D8]" />
              <span>Jelajah Komunitas ({communities.length})</span>
            </h2>

            <div className="space-y-3">
              {communities.map((com) => (
                <div
                  key={com.id}
                  className="p-3 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE] space-y-2"
                >
                  <div>
                    <Link
                      to={`/komunitas/${com.id}`}
                      className="text-xs font-extrabold text-[#03045E] hover:text-[#00B4D8] transition line-clamp-2"
                    >
                      {com.name}
                    </Link>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] text-[#536B82]">
                      <span className="px-2 py-0.5 rounded-full bg-white border border-[#D8E5EE] font-semibold">
                        {com.category}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" />
                        {com.scope_region}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#536B82] line-clamp-2 leading-relaxed">
                    {com.description}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-semibold text-[#536B82]">
                      {com.members_count} anggota
                    </span>

                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/komunitas/${com.id}`}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#D8E5EE] hover:border-[#00B4D8] text-[11px] font-bold text-[#023E8A] transition"
                      >
                        Buka
                      </Link>
                      {!com.is_owner && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleJoinToggle(com)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                            com.is_member
                              ? 'bg-slate-200 text-slate-700 hover:bg-rose-100 hover:text-rose-700'
                              : 'bg-[#00B4D8] hover:bg-[#0096B4] text-white'
                          }`}
                        >
                          {com.is_member ? 'Keluar' : 'Gabung'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Survei Kelayakan Shortcut */}
          <div className="bg-gradient-to-br from-[#03045E] to-[#023E8A] rounded-2xl p-4 text-white space-y-2.5 shadow-sm">
            <div className="flex items-center gap-2 text-[#CAF0F8]">
              <ShieldCheck className="w-4 h-4 text-[#00B4D8]" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Transparansi Kerja</span>
            </div>
            <h3 className="text-sm font-extrabold">Survei Kelayakan Tempat Kerja</h3>
            <p className="text-[11px] text-slate-200 leading-relaxed">
              Bantu mahasiswa lain mengenali merchant yang aman, ramah jadwal kuliah, dan adil dalam pembayaran upah.
            </p>
            <Link
              to="/komunitas/survei"
              className="w-full py-2 px-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition"
            >
              <span>Isi Survei Kelayakan</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      {/* Modals */}
      <CommunityFormModal
        open={communityModalOpen}
        initialData={null}
        busy={busy}
        error={communityFormError}
        onClose={() => setCommunityModalOpen(false)}
        onSubmit={handleCreateCommunity}
      />

      <PostFormModal
        open={postModalOpen}
        initialData={editingPost}
        joinedCommunities={joinedCommunities}
        busy={busy}
        error={postFormError}
        onClose={() => {
          setPostModalOpen(false);
          setEditingPost(null);
        }}
        onSubmit={handleSavePost}
      />
    </div>
  );
}
