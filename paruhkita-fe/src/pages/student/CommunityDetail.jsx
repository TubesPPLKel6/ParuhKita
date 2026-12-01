import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Crown,
  Edit3,
  Globe,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import CommunityFormModal from '../../components/student/community/CommunityFormModal';
import PostFormModal from '../../components/student/community/PostFormModal';
import CommunityPostCard from '../../components/student/community/CommunityPostCard';
import useCommunityRealtime from '../../components/student/community/useCommunityRealtime';

export default function CommunityDetail() {
  const { communityId } = useParams();
  const navigate = useNavigate();
  const { token, user } = useAuth();

  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [visibilityTab, setVisibilityTab] = useState('all');
  const [realtimeCommentEvent, setRealtimeCommentEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editError, setEditError] = useState('');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [postError, setPostError] = useState('');
  const [toast, setToast] = useState({ text: '', type: '' });

  useEffect(() => {
    if (!toast.text) return undefined;
    const timer = setTimeout(() => setToast({ text: '', type: '' }), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [comRes, postRes] = await Promise.all([
        api.get(`/v1/communities/${communityId}`),
        api.get('/v1/community-posts', {
          params: {
            community_id: communityId,
            visibility: visibilityTab === 'all' ? undefined : visibilityTab,
          },
        }),
      ]);
      if (comRes.data.status) setCommunity(comRes.data.data);
      if (postRes.data.status) setPosts(postRes.data.data || []);
    } catch (err) {
      setToast({
        text: err.response?.data?.message || 'Gagal memuat detail komunitas.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  }, [communityId, visibilityTab]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useCommunityRealtime(token, {
    onCommentCreated: (event) => {
      if (Number(event.community_id) !== Number(communityId)) return;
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
      if (Number(event.community_id) !== Number(communityId)) return;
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
      if (Number(event.community_id) !== Number(communityId)) return;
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
      } else if (event.action === 'community_deleted') {
        navigate('/komunitas');
      } else if (['created', 'updated', 'pinned', 'community_updated', 'member_changed'].includes(event.action)) {
        loadAll();
      }
    },
  });

  const handleJoinOrLeave = async () => {
    if (!community) return;
    setBusy(true);
    try {
      const res = community.is_member
        ? await api.delete(`/v1/communities/${community.id}/leave`)
        : await api.post(`/v1/communities/${community.id}/join`);
      setToast({ text: res.data.message || 'Keanggotaan diperbarui.', type: 'success' });
      await loadAll();
    } catch (err) {
      setToast({ text: err.response?.data?.message || 'Aksi gagal.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateCommunity = async (payload) => {
    setBusy(true);
    setEditError('');
    try {
      const res = await api.put(`/v1/communities/${community.id}`, payload);
      setCommunity(res.data.data);
      setEditModalOpen(false);
      setToast({ text: res.data.message || 'Komunitas diperbarui.', type: 'success' });
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstErr = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;
      setEditError(firstErr || err.response?.data?.message || 'Gagal memperbarui komunitas.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCommunity = async () => {
    if (!community) return;
    if (!window.confirm(`Hapus komunitas "${community.name}" beserta seluruh postingannya?`)) return;
    setBusy(true);
    try {
      await api.delete(`/v1/communities/${community.id}`);
      navigate('/komunitas');
    } catch (err) {
      setToast({ text: err.response?.data?.message || 'Gagal menghapus komunitas.', type: 'error' });
      setBusy(false);
    }
  };

  const handleRemoveMember = async (member) => {
    if (!window.confirm(`Keluarkan ${member.name} dari komunitas ini?`)) return;
    setBusy(true);
    try {
      const res = await api.delete(`/v1/communities/${community.id}/members/${member.user_id}`);
      setToast({ text: res.data.message || 'Anggota dikeluarkan.', type: 'success' });
      await loadAll();
    } catch (err) {
      setToast({ text: err.response?.data?.message || 'Gagal mengeluarkan anggota.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleSavePost = async (payload) => {
    setBusy(true);
    setPostError('');
    try {
      if (editingPost?.id) {
        const res = await api.put(`/v1/community-posts/${editingPost.id}`, payload);
        setToast({ text: res.data.message || 'Postingan diperbarui.', type: 'success' });
      } else {
        const res = await api.post('/v1/community-posts', {
          ...payload,
          community_id: Number(communityId),
        });
        setToast({ text: res.data.message || 'Postingan dibagikan!', type: 'success' });
      }
      setPostModalOpen(false);
      setEditingPost(null);
      await loadAll();
    } catch (err) {
      const validationErrors = err.response?.data?.errors;
      const firstErr = validationErrors ? Object.values(validationErrors)[0]?.[0] : null;
      setPostError(firstErr || err.response?.data?.message || 'Gagal menyimpan postingan.');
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
      console.error(err);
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
      console.error(err);
    }
  };

  const handlePinPost = async (post) => {
    try {
      const res = await api.post(`/v1/community-posts/${post.id}/pin`);
      setToast({ text: res.data.message || 'Status sematan diperbarui.', type: 'success' });
      await loadAll();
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
    } catch (err) {
      setToast({ text: err.response?.data?.message || 'Gagal menghapus postingan.', type: 'error' });
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#00B4D8] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-[#536B82] mt-4">Memuat ruang komunitas...</p>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="text-base font-bold text-[#102C4D]">Komunitas tidak ditemukan.</p>
        <Link to="/komunitas" className="text-xs font-bold text-[#00B4D8] hover:underline">
          &larr; Kembali ke Komunitas
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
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

      {/* Community Header */}
      <section className="bg-gradient-to-r from-[#03045E] via-[#023E8A] to-[#102C4D] rounded-2xl p-6 sm:p-8 text-white shadow-lg space-y-4">
        <Link
          to="/komunitas"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#CAF0F8] hover:text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Daftar Komunitas</span>
        </Link>

        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#00B4D8]/25 text-[#CAF0F8] border border-[#00B4D8]/40">
                {community.category}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white/15 text-white inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {community.scope_region}
              </span>
              {community.is_owner && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/20 text-amber-200 border border-amber-300/40 inline-flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  Pengelola Komunitas
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">{community.name}</h1>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{community.description}</p>
            <p className="text-[11px] text-slate-300">
              Dibuat oleh <strong>{community.creator?.name}</strong> · {community.members_count} anggota · {posts.length} diskusi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {community.is_member && (
              <button
                type="button"
                onClick={() => {
                  setEditingPost(null);
                  setPostError('');
                  setPostModalOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>Tulis Postingan</span>
              </button>
            )}

            {community.is_owner ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditError('');
                    setEditModalOpen(true);
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Komunitas</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDeleteCommunity}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={handleJoinOrLeave}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  community.is_member
                    ? 'bg-white/15 hover:bg-rose-600 text-white'
                    : 'bg-[#00B4D8] hover:bg-[#0096B4] text-white'
                }`}
              >
                {community.is_member ? (
                  <>
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar Komunitas</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Gabung Komunitas</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Feed */}
        <div className="lg:col-span-8 space-y-4">
          {community.is_member ? (
            <div className="bg-white rounded-2xl border border-[#D8E5EE] p-2.5 shadow-xs flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVisibilityTab('all')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                  visibilityTab === 'all'
                    ? 'bg-[#023E8A] text-white'
                    : 'bg-[#F6F9FC] text-[#536B82] hover:text-[#03045E]'
                }`}
              >
                Semua ({(community.public_posts_count ?? 0) + (community.private_posts_count ?? 0)})
              </button>
              <button
                type="button"
                onClick={() => setVisibilityTab('public')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  visibilityTab === 'public'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#F6F9FC] text-[#536B82] hover:text-emerald-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Postingan Publik ({community.public_posts_count ?? 0})</span>
              </button>
              <button
                type="button"
                onClick={() => setVisibilityTab('private')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
                  visibilityTab === 'private'
                    ? 'bg-amber-600 text-white'
                    : 'bg-[#F6F9FC] text-[#536B82] hover:text-amber-800'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Khusus Anggota / Private ({community.private_posts_count ?? 0})</span>
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#CAF0F8]/45 border border-[#00B4D8]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs text-[#023E8A] font-bold flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-[#00B4D8] shrink-0" />
                  <span>
                    Kamu sedang melihat postingan Publik ({community.public_posts_count ?? posts.length}).
                    {(community.private_posts_count ?? 0) > 0 &&
                      ` Ada ${community.private_posts_count} postingan khusus anggota (private) yang terkunci.`}
                  </span>
                </p>
                <p className="text-[11px] text-[#536B82]">
                  Bergabunglah ke komunitas ini untuk melihat postingan private, menulis postingan, dan ikut berkomentar.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleJoinOrLeave}
                className="px-4 py-2 rounded-xl bg-[#023E8A] hover:bg-[#03045E] text-white text-xs font-bold shrink-0 transition"
              >
                Gabung Sekarang
              </button>
            </div>
          )}

          {posts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#D8E5EE] p-12 text-center space-y-2">
              <MessageSquare className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-[#102C4D]">Belum ada diskusi di komunitas ini</p>
              <p className="text-xs text-[#536B82]">
                Mulai berbagi pengalaman atau informasi pekerjaan part-time pertama di sini.
              </p>
            </div>
          ) : (
            posts.map((post) => (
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
                  setPostError('');
                  setPostModalOpen(true);
                }}
                onDelete={handleDeletePost}
                onCommentCountChange={(postId, exactCount) =>
                  setPosts((prev) =>
                    prev.map((item) =>
                      item.id === postId
                        ? { ...item, comments_count: Math.max(0, exactCount) }
                        : item
                    )
                  )
                }
              />
            ))
          )}
        </div>

        {/* Right Panel: Rules & Members */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Aturan */}
          <div className="bg-white rounded-2xl border border-[#D8E5EE] p-5 shadow-xs space-y-2.5">
            <h2 className="text-xs font-extrabold text-[#03045E] uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#00B4D8]" />
              <span>Aturan Komunitas</span>
            </h2>
            <p className="text-xs text-[#536B82] leading-relaxed whitespace-pre-line">
              {community.rules || 'Saling menghargai, berbagi informasi part-time yang valid, dan hindari spam.'}
            </p>
          </div>

          {/* Anggota */}
          <div className="bg-white rounded-2xl border border-[#D8E5EE] p-5 shadow-xs space-y-3">
            <h2 className="text-xs font-extrabold text-[#03045E] uppercase tracking-wider flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#00B4D8]" />
              <span>Daftar Anggota ({community.members?.length || community.members_count})</span>
            </h2>

            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {(community.members || []).map((member) => (
                <div
                  key={member.id}
                  className="p-2.5 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#03045E] truncate">{member.name}</span>
                      {member.role === 'owner' && (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          Owner
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#536B82] truncate">
                      {member.university || 'Mahasiswa ParuhKita'}
                    </p>
                  </div>

                  {community.is_owner && member.role !== 'owner' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRemoveMember(member)}
                      title={`Keluarkan ${member.name}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Edit Community Modal */}
      <CommunityFormModal
        open={editModalOpen}
        initialData={community}
        busy={busy}
        error={editError}
        onClose={() => setEditModalOpen(false)}
        onSubmit={handleUpdateCommunity}
      />

      {/* Post Modal */}
      <PostFormModal
        open={postModalOpen}
        initialData={editingPost}
        lockedCommunityId={Number(communityId)}
        busy={busy}
        error={postError}
        onClose={() => {
          setPostModalOpen(false);
          setEditingPost(null);
        }}
        onSubmit={handleSavePost}
      />
    </div>
  );
}
