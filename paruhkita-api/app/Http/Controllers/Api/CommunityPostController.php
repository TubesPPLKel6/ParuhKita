<?php

namespace App\Http\Controllers\Api;

use App\Events\CommunityCommentCreated;
use App\Events\CommunityCommentDeleted;
use App\Events\CommunityPostUpdated;
use App\Http\Controllers\Controller;
use App\Models\CommunityMember;
use App\Models\CommunityPost;
use App\Models\CommunityPostComment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class CommunityPostController extends Controller
{
    private function ensureStudent(Request $request): void
    {
        abort_unless(
            in_array($request->user()->role, ['mahasiswa', 'student'], true),
            403,
            'Fitur diskusi komunitas hanya dapat diakses oleh akun mahasiswa.'
        );
    }

    private function isCommunityMember(int $userId, ?int $communityId): bool
    {
        if ($communityId === null) {
            return true;
        }

        return CommunityMember::where('community_id', $communityId)
            ->where('user_id', $userId)
            ->exists();
    }

    private function ensureCanViewPost(int $userId, CommunityPost $post): void
    {
        if ($post->community_id !== null && $post->visibility === 'private') {
            abort_unless(
                $this->isCommunityMember($userId, (int) $post->community_id),
                403,
                'Postingan ini bersifat khusus anggota komunitas. Bergabunglah terlebih dahulu untuk mengaksesnya.'
            );
        }
    }

    private function formatPost(
        CommunityPost $post,
        int $userId,
        array $likedIds,
        array $bookmarkedIds,
        array $likesCountMap,
        array $joinedCommunityIds
    ): array {
        $isAuthor = (int) $post->user_id === $userId;
        $isCommunityOwner = $post->community && (int) $post->community->creator_user_id === $userId;
        $isCommunityMember = $post->community_id === null
            || $isCommunityOwner
            || in_array((int) $post->community_id, $joinedCommunityIds, true);

        return [
            'id' => $post->id,
            'community_id' => $post->community_id,
            'community' => $post->community ? [
                'id' => $post->community->id,
                'name' => $post->community->name,
                'category' => $post->community->category,
            ] : null,
            'author' => [
                'id' => $post->author?->id,
                'name' => $post->author?->name ?? 'Mahasiswa',
                'university' => $post->author?->studentProfile?->university,
                'is_verified' => (bool) ($post->author?->studentProfile?->is_verified ?? false),
            ],
            'topic' => $post->topic,
            'visibility' => $post->community_id === null ? 'public' : ($post->visibility ?? 'public'),
            'title' => $post->title,
            'content' => $post->content,
            'reference_url' => $post->reference_url,
            'is_pinned' => (bool) $post->is_pinned,
            'likes_count' => (int) ($likesCountMap[$post->id] ?? 0),
            'comments_count' => (int) ($post->comments_count ?? 0),
            'is_liked' => in_array($post->id, $likedIds, true),
            'is_bookmarked' => in_array($post->id, $bookmarkedIds, true),
            'is_community_member' => $isCommunityMember,
            'can_comment' => $isCommunityMember,
            'can_edit' => $isAuthor,
            'can_delete' => $isAuthor || $isCommunityOwner,
            'can_pin' => $isCommunityOwner,
            'created_at' => $post->created_at?->toISOString(),
            'updated_at' => $post->updated_at?->toISOString(),
        ];
    }

    public function index(Request $request)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $joinedCommunityIds = CommunityMember::where('user_id', $userId)
            ->pluck('community_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $query = CommunityPost::query()
            ->with([
                'community:id,name,category,creator_user_id',
                'author:id,name',
                'author.studentProfile:id,user_id,university,is_verified',
            ])
            ->withCount('comments');

        // Aturan visibilitas: non-anggota hanya bisa melihat postingan publik
        $query->where(function ($vis) use ($joinedCommunityIds) {
            $vis->where('visibility', 'public')
                ->orWhereNull('community_id');
            if (!empty($joinedCommunityIds)) {
                $vis->orWhereIn('community_id', $joinedCommunityIds);
            }
        });

        $communityId = $request->query('community_id');
        $visibilityCounts = null;

        if ($communityId !== null && $communityId !== '' && $communityId !== 'all') {
            if ($communityId === 'general') {
                $query->whereNull('community_id');
            } else {
                $cid = (int) $communityId;
                $query->where('community_id', $cid);

                $visibilityCounts = [
                    'public_count' => CommunityPost::where('community_id', $cid)->where('visibility', 'public')->count(),
                    'private_count' => CommunityPost::where('community_id', $cid)->where('visibility', 'private')->count(),
                ];
            }
        }

        $visibilityFilter = $request->query('visibility', 'all');
        if (in_array($visibilityFilter, CommunityPost::VISIBILITIES, true)) {
            $query->where('visibility', $visibilityFilter);
        }

        $topic = $request->query('topic', 'all');
        if ($topic && $topic !== 'all' && $topic !== 'Semua Postingan') {
            $query->where('topic', $topic);
        }

        if (filter_var($request->query('mine', false), FILTER_VALIDATE_BOOLEAN)) {
            $query->where('user_id', $userId);
        }

        if (filter_var($request->query('bookmarked', false), FILTER_VALIDATE_BOOLEAN)) {
            $bookmarkedPostIds = DB::table('community_post_bookmarks')
                ->where('user_id', $userId)
                ->pluck('post_id');
            $query->whereIn('id', $bookmarkedPostIds);
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('content', 'like', "%{$search}%")
                    ->orWhere('topic', 'like', "%{$search}%");
            });
        }

        $posts = $query
            ->orderByDesc('is_pinned')
            ->orderByDesc('created_at')
            ->limit(60)
            ->get();

        $postIds = $posts->pluck('id')->all();

        $likedIds = DB::table('community_post_likes')
            ->where('user_id', $userId)
            ->whereIn('post_id', $postIds)
            ->pluck('post_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $bookmarkedIds = DB::table('community_post_bookmarks')
            ->where('user_id', $userId)
            ->whereIn('post_id', $postIds)
            ->pluck('post_id')
            ->map(fn ($id) => (int) $id)
            ->all();

        $likesCountMap = DB::table('community_post_likes')
            ->select('post_id', DB::raw('COUNT(*) as total'))
            ->whereIn('post_id', $postIds)
            ->groupBy('post_id')
            ->pluck('total', 'post_id')
            ->all();

        $items = $posts
            ->map(fn ($post) => $this->formatPost($post, $userId, $likedIds, $bookmarkedIds, $likesCountMap, $joinedCommunityIds))
            ->values();

        return response()->json([
            'status' => true,
            'meta' => [
                'topics' => CommunityPost::TOPICS,
                'total_posts' => $items->count(),
                'visibility_counts' => $visibilityCounts,
            ],
            'data' => $items,
        ]);
    }

    public function store(Request $request)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $validated = $request->validate([
            'community_id' => ['nullable', 'integer', 'exists:communities,id'],
            'topic' => ['required', 'string', Rule::in(CommunityPost::TOPICS)],
            'visibility' => ['nullable', Rule::in(CommunityPost::VISIBILITIES)],
            'title' => ['required', 'string', 'min:3', 'max:160'],
            'content' => ['required', 'string', 'min:10', 'max:5000'],
            'reference_url' => ['nullable', 'url', 'max:255'],
        ]);

        $communityId = !empty($validated['community_id']) ? (int) $validated['community_id'] : null;

        if ($communityId !== null) {
            abort_unless(
                $this->isCommunityMember($userId, $communityId),
                403,
                'Bergabunglah ke komunitas terlebih dahulu sebelum membuat postingan.'
            );
        }

        // Forum umum selalu publik; di dalam komunitas boleh publik atau private
        $visibility = $communityId === null
            ? 'public'
            : ($validated['visibility'] ?? 'public');

        $post = CommunityPost::create([
            'community_id' => $communityId,
            'user_id' => $userId,
            'topic' => $validated['topic'],
            'visibility' => $visibility,
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
            'reference_url' => !empty($validated['reference_url']) ? trim($validated['reference_url']) : null,
            'is_pinned' => false,
        ]);

        $post->load([
            'community:id,name,category,creator_user_id',
            'author:id,name',
            'author.studentProfile:id,user_id,university,is_verified',
        ])->loadCount('comments');

        try {
            broadcast(new CommunityPostUpdated('created', (int) $post->id, $post->community_id, [
                'visibility' => $post->visibility,
            ]));
        } catch (\Throwable) {
        }

        $joinedIds = $communityId ? [$communityId] : [];

        return response()->json([
            'status' => true,
            'message' => 'Informasi berhasil dibagikan ke komunitas!',
            'data' => $this->formatPost($post, $userId, [], [], [], $joinedIds),
        ], 201);
    }

    public function update(Request $request, CommunityPost $communityPost)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_unless(
            (int) $communityPost->user_id === $userId,
            403,
            'Anda hanya dapat mengedit postingan yang Anda buat sendiri.'
        );

        $validated = $request->validate([
            'topic' => ['required', 'string', Rule::in(CommunityPost::TOPICS)],
            'visibility' => ['nullable', Rule::in(CommunityPost::VISIBILITIES)],
            'title' => ['required', 'string', 'min:3', 'max:160'],
            'content' => ['required', 'string', 'min:10', 'max:5000'],
            'reference_url' => ['nullable', 'url', 'max:255'],
        ]);

        $visibility = $communityPost->community_id === null
            ? 'public'
            : ($validated['visibility'] ?? $communityPost->visibility ?? 'public');

        $communityPost->update([
            'topic' => $validated['topic'],
            'visibility' => $visibility,
            'title' => trim($validated['title']),
            'content' => trim($validated['content']),
            'reference_url' => !empty($validated['reference_url']) ? trim($validated['reference_url']) : null,
        ]);

        $communityPost->load([
            'community:id,name,category,creator_user_id',
            'author:id,name',
            'author.studentProfile:id,user_id,university,is_verified',
        ])->loadCount('comments');

        $likesCount = DB::table('community_post_likes')->where('post_id', $communityPost->id)->count();
        $isLiked = DB::table('community_post_likes')->where('post_id', $communityPost->id)->where('user_id', $userId)->exists();
        $isBookmarked = DB::table('community_post_bookmarks')->where('post_id', $communityPost->id)->where('user_id', $userId)->exists();
        $joinedIds = $communityPost->community_id ? [(int) $communityPost->community_id] : [];

        try {
            broadcast(new CommunityPostUpdated('updated', (int) $communityPost->id, $communityPost->community_id));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Postingan berhasil diperbarui.',
            'data' => $this->formatPost(
                $communityPost,
                $userId,
                $isLiked ? [$communityPost->id] : [],
                $isBookmarked ? [$communityPost->id] : [],
                [$communityPost->id => $likesCount],
                $joinedIds
            ),
        ]);
    }

    public function destroy(Request $request, CommunityPost $communityPost)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $communityPost->load('community:id,creator_user_id');
        $isAuthor = (int) $communityPost->user_id === $userId;
        $isOwner = $communityPost->community && (int) $communityPost->community->creator_user_id === $userId;

        abort_unless($isAuthor || $isOwner, 403, 'Anda tidak berwenang menghapus postingan ini.');

        $postId = (int) $communityPost->id;
        $communityId = $communityPost->community_id;
        $communityPost->delete();

        try {
            broadcast(new CommunityPostUpdated('deleted', $postId, $communityId));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Postingan berhasil dihapus.',
        ]);
    }

    public function togglePin(Request $request, CommunityPost $communityPost)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $communityPost->load('community:id,creator_user_id');
        abort_unless(
            $communityPost->community && (int) $communityPost->community->creator_user_id === $userId,
            403,
            'Hanya pengelola komunitas yang dapat menyematkan postingan.'
        );

        $communityPost->update(['is_pinned' => !$communityPost->is_pinned]);

        try {
            broadcast(new CommunityPostUpdated('pinned', (int) $communityPost->id, $communityPost->community_id));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => $communityPost->is_pinned ? 'Postingan disematkan.' : 'Sematkan postingan dilepas.',
            'data' => ['is_pinned' => (bool) $communityPost->is_pinned],
        ]);
    }

    public function toggleLike(Request $request, CommunityPost $communityPost)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;
        $this->ensureCanViewPost($userId, $communityPost);

        $existing = DB::table('community_post_likes')
            ->where('post_id', $communityPost->id)
            ->where('user_id', $userId)
            ->first();

        if ($existing) {
            DB::table('community_post_likes')->where('id', $existing->id)->delete();
            $liked = false;
        } else {
            DB::table('community_post_likes')->insert([
                'post_id' => $communityPost->id,
                'user_id' => $userId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $liked = true;
        }

        $count = DB::table('community_post_likes')->where('post_id', $communityPost->id)->count();

        try {
            broadcast(new CommunityPostUpdated('liked', (int) $communityPost->id, $communityPost->community_id, [
                'likes_count' => $count,
            ]));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'data' => [
                'is_liked' => $liked,
                'likes_count' => $count,
            ],
        ]);
    }

    public function toggleBookmark(Request $request, CommunityPost $communityPost)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;
        $this->ensureCanViewPost($userId, $communityPost);

        $existing = DB::table('community_post_bookmarks')
            ->where('post_id', $communityPost->id)
            ->where('user_id', $userId)
            ->first();

        if ($existing) {
            DB::table('community_post_bookmarks')->where('id', $existing->id)->delete();
            $bookmarked = false;
        } else {
            DB::table('community_post_bookmarks')->insert([
                'post_id' => $communityPost->id,
                'user_id' => $userId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $bookmarked = true;
        }

        return response()->json([
            'status' => true,
            'data' => [
                'is_bookmarked' => $bookmarked,
            ],
        ]);
    }

    public function comments(Request $request, CommunityPost $communityPost)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;
        $this->ensureCanViewPost($userId, $communityPost);

        $communityPost->load('community:id,creator_user_id');
        $isOwner = $communityPost->community && (int) $communityPost->community->creator_user_id === $userId;

        $comments = $communityPost->comments()
            ->with(['author:id,name', 'author.studentProfile:id,user_id,university'])
            ->orderBy('created_at')
            ->get()
            ->map(function ($comment) use ($userId, $isOwner) {
                return [
                    'id' => $comment->id,
                    'content' => $comment->content,
                    'author' => [
                        'id' => $comment->author?->id,
                        'name' => $comment->author?->name ?? 'Mahasiswa',
                        'university' => $comment->author?->studentProfile?->university,
                    ],
                    'can_delete' => (int) $comment->user_id === $userId || $isOwner,
                    'created_at' => $comment->created_at?->toISOString(),
                ];
            })
            ->values();

        return response()->json([
            'status' => true,
            'data' => $comments,
        ]);
    }

    public function storeComment(Request $request, CommunityPost $communityPost)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;
        $this->ensureCanViewPost($userId, $communityPost);

        // Wajib menjadi anggota komunitas untuk mengirim komentar pada postingan komunitas
        if ($communityPost->community_id !== null) {
            abort_unless(
                $this->isCommunityMember($userId, (int) $communityPost->community_id),
                403,
                'Bergabunglah ke komunitas terlebih dahulu untuk mengirim komentar.'
            );
        }

        $validated = $request->validate([
            'content' => ['required', 'string', 'min:2', 'max:1000'],
        ]);

        $comment = CommunityPostComment::create([
            'post_id' => $communityPost->id,
            'user_id' => $userId,
            'content' => trim($validated['content']),
        ]);

        $comment->load(['author:id,name', 'author.studentProfile:id,user_id,university']);
        $commentsCount = $communityPost->comments()->count();

        try {
            broadcast(new CommunityCommentCreated($comment, $communityPost->community_id, $commentsCount));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Komentar berhasil ditambahkan.',
            'comments_count' => $commentsCount,
            'data' => [
                'id' => $comment->id,
                'content' => $comment->content,
                'author' => [
                    'id' => $comment->author?->id,
                    'name' => $comment->author?->name ?? 'Mahasiswa',
                    'university' => $comment->author?->studentProfile?->university,
                ],
                'can_delete' => true,
                'created_at' => $comment->created_at?->toISOString(),
            ],
        ], 201);
    }

    public function destroyComment(Request $request, CommunityPost $communityPost, CommunityPostComment $comment)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_unless((int) $comment->post_id === (int) $communityPost->id, 404);

        $communityPost->load('community:id,creator_user_id');
        $isAuthor = (int) $comment->user_id === $userId;
        $isOwner = $communityPost->community && (int) $communityPost->community->creator_user_id === $userId;

        abort_unless($isAuthor || $isOwner, 403, 'Anda tidak berwenang menghapus komentar ini.');

        $commentId = (int) $comment->id;
        $comment->delete();
        $commentsCount = $communityPost->comments()->count();

        try {
            broadcast(new CommunityCommentDeleted((int) $communityPost->id, $communityPost->community_id, $commentId, $commentsCount));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Komentar berhasil dihapus.',
            'comments_count' => $commentsCount,
        ]);
    }
}
