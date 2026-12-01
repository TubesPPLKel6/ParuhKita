import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Globe,
  Lock,
  MessageSquare,
  Pin,
  Send,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import api from '../../../api/axios';
import { formatRelativeDate } from './communityConstants';

export default function CommunityPostCard({
  post,
  currentUserId,
  realtimeCommentEvent,
  onLike,
  onBookmark,
  onPin,
  onEdit,
  onDelete,
  onCommentCountChange,
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  useEffect(() => {
    if (!realtimeCommentEvent || Number(realtimeCommentEvent.postId) !== Number(post.id)) {
      return;
    }

    if (realtimeCommentEvent.type === 'created' && realtimeCommentEvent.comment) {
      const incoming = {
        ...realtimeCommentEvent.comment,
        can_delete:
          Number(realtimeCommentEvent.comment.author?.id) === Number(currentUserId) ||
          Boolean(post.can_pin),
      };
      setComments((prev) =>
        prev.some((item) => item.id === incoming.id) ? prev : [...prev, incoming]
      );
    } else if (realtimeCommentEvent.type === 'deleted' && realtimeCommentEvent.commentId) {
      setComments((prev) =>
        prev.filter((item) => Number(item.id) !== Number(realtimeCommentEvent.commentId))
      );
    }
  }, [realtimeCommentEvent, post.id, post.can_pin, currentUserId]);

  const toggleComments = async () => {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen) {
      setLoadingComments(true);
      try {
        const res = await api.get(`/v1/community-posts/${post.id}/comments`);
        if (res.data.status) {
          setComments(res.data.data || []);
        }
      } catch (err) {
        console.error('Error loading comments:', err);
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const handleSendComment = async (event) => {
    event.preventDefault();
    if (!commentText.trim()) return;
    setSendingComment(true);
    try {
      const res = await api.post(`/v1/community-posts/${post.id}/comments`, {
        content: commentText.trim(),
      });
      if (res.data.status) {
        const created = res.data.data;
        setComments((prev) =>
          prev.some((item) => item.id === created.id) ? prev : [...prev, created]
        );
        setCommentText('');
        if (typeof res.data.comments_count === 'number') {
          onCommentCountChange?.(post.id, res.data.comments_count);
        }
      }
    } catch (err) {
      console.error('Error posting comment:', err);
    } finally {
      setSendingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      const res = await api.delete(`/v1/community-posts/${post.id}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      if (typeof res.data?.comments_count === 'number') {
        onCommentCountChange?.(post.id, res.data.comments_count);
      }
    } catch (err) {
      console.error('Error deleting comment:', err);
    }
  };

  const initials = (post.author?.name || 'M')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <article className="bg-white rounded-2xl border border-[#D8E5EE] p-5 shadow-xs space-y-3.5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#CAF0F8] text-[#023E8A] font-extrabold text-xs flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-[#03045E] truncate">
                {post.author?.name || 'Mahasiswa'}
              </span>
              {post.author?.is_verified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#00B4D8] shrink-0" title="Mahasiswa Terverifikasi" />
              )}
              {post.is_pinned && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                  <Pin className="w-2.5 h-2.5" />
                  Disematkan
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#536B82] truncate">
              {post.author?.university || 'Mahasiswa ParuhKita'} · {formatRelativeDate(post.created_at)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {post.can_pin && (
            <button
              type="button"
              onClick={() => onPin?.(post)}
              title={post.is_pinned ? 'Lepas sematan' : 'Sematkan postingan'}
              className={`p-1.5 rounded-lg transition ${
                post.is_pinned
                  ? 'text-amber-600 bg-amber-50'
                  : 'text-slate-400 hover:text-amber-600 hover:bg-slate-50'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
          )}
          {post.can_edit && (
            <button
              type="button"
              onClick={() => onEdit?.(post)}
              aria-label="Edit postingan"
              className="p-1.5 rounded-lg text-slate-400 hover:text-[#023E8A] hover:bg-slate-50 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
          {post.can_delete && (
            <button
              type="button"
              onClick={() => onDelete?.(post)}
              aria-label="Hapus postingan"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#CAF0F8] text-[#023E8A]">
          {post.topic}
        </span>
        {post.community ? (
          <>
            <Link
              to={`/komunitas/${post.community.id}`}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F6F9FC] text-[#536B82] border border-[#D8E5EE] hover:border-[#00B4D8] hover:text-[#023E8A] inline-flex items-center gap-1 transition"
            >
              <Users className="w-3 h-3" />
              <span>{post.community.name}</span>
            </Link>
            {post.visibility === 'private' ? (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Khusus Anggota</span>
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                <Globe className="w-3 h-3" />
                <span>Publik</span>
              </span>
            )}
          </>
        ) : (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 inline-flex items-center gap-1">
            <Globe className="w-3 h-3" />
            <span>Forum Umum</span>
          </span>
        )}
      </div>

      {/* Body */}
      <div className="space-y-1.5">
        <h3 className="text-sm font-extrabold text-[#03045E] leading-snug">{post.title}</h3>
        <p className="text-xs text-[#102C4D] leading-relaxed whitespace-pre-line">{post.content}</p>
        {post.reference_url && (
          <a
            href={post.reference_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00B4D8] hover:text-[#023E8A] pt-1 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="truncate max-w-md">{post.reference_url}</span>
          </a>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-[#D8E5EE] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onLike?.(post)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              post.is_liked
                ? 'bg-[#CAF0F8] text-[#023E8A]'
                : 'bg-[#F6F9FC] text-[#536B82] hover:bg-slate-100'
            }`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${post.is_liked ? 'fill-current' : ''}`} />
            <span>{post.likes_count} Suka</span>
          </button>

          <button
            type="button"
            onClick={toggleComments}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition ${
              commentsOpen
                ? 'bg-[#023E8A] text-white'
                : 'bg-[#F6F9FC] text-[#536B82] hover:bg-slate-100'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{post.comments_count} Komentar</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onBookmark?.(post)}
          aria-label={post.is_bookmarked ? 'Hapus simpanan' : 'Simpan postingan'}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${
            post.is_bookmarked
              ? 'bg-amber-50 text-amber-800 border border-amber-200'
              : 'text-[#536B82] hover:bg-slate-100'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${post.is_bookmarked ? 'fill-current' : ''}`} />
          <span>{post.is_bookmarked ? 'Tersimpan' : 'Simpan'}</span>
        </button>
      </div>

      {/* Comments Panel */}
      {commentsOpen && (
        <div className="pt-3 border-t border-[#D8E5EE] space-y-3">
          {loadingComments ? (
            <p className="text-xs text-[#536B82] italic">Memuat komentar...</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-slate-400 italic">Belum ada komentar. Jadilah yang pertama menanggapi!</p>
          ) : (
            <div className="space-y-2.5">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="p-3 rounded-xl bg-[#F6F9FC] border border-[#D8E5EE] flex items-start justify-between gap-2"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#03045E]">
                        {comment.author?.name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        · {formatRelativeDate(comment.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-[#102C4D] leading-relaxed whitespace-pre-line">
                      {comment.content}
                    </p>
                  </div>
                  {comment.can_delete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(comment.id)}
                      aria-label="Hapus komentar"
                      className="text-slate-400 hover:text-rose-600 p-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {post.can_comment === false ? (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-amber-900">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Hanya anggota komunitas yang dapat mengirim komentar pada postingan ini.
                </span>
              </div>
              {post.community && (
                <Link
                  to={`/komunitas/${post.community.id}`}
                  className="px-3 py-1.5 rounded-lg bg-[#023E8A] hover:bg-[#03045E] text-white text-[11px] font-bold shrink-0 text-center transition"
                >
                  Gabung Komunitas
                </Link>
              )}
            </div>
          ) : (
            <form onSubmit={handleSendComment} className="flex gap-2">
              <input
                type="text"
                maxLength={1000}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Tulis komentar atau jawabanmu..."
                className="flex-1 bg-[#F6F9FC] border border-[#D8E5EE] rounded-xl px-3.5 py-2 text-xs text-[#102C4D] focus:outline-none focus:border-[#00B4D8] focus:bg-white"
              />
              <button
                type="submit"
                disabled={sendingComment || !commentText.trim()}
                className="px-4 py-2 rounded-xl bg-[#00B4D8] hover:bg-[#0096B4] text-white text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirim</span>
              </button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}
