<?php

namespace App\Http\Controllers\Api;

use App\Events\CommunityPostUpdated;
use App\Http\Controllers\Controller;
use App\Models\Community;
use App\Models\CommunityMember;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CommunityController extends Controller
{
    private function ensureStudent(Request $request): void
    {
        abort_unless(
            in_array($request->user()->role, ['mahasiswa', 'student'], true),
            403,
            'Fitur komunitas mahasiswa hanya dapat diakses oleh akun mahasiswa.'
        );
    }

    private function formatCommunity(Community $community, int $userId, bool $includeMembers = false): array
    {
        $membership = $community->members->firstWhere('user_id', $userId);
        $isOwner = (int) $community->creator_user_id === $userId || ($membership && $membership->role === 'owner');
        $isMember = (bool) $membership || $isOwner;

        $data = [
            'id' => $community->id,
            'name' => $community->name,
            'slug' => $community->slug,
            'category' => $community->category,
            'scope_region' => $community->scope_region,
            'description' => $community->description,
            'rules' => $community->rules,
            'creator' => [
                'id' => $community->creator?->id,
                'name' => $community->creator?->name ?? 'Mahasiswa',
            ],
            'members_count' => $community->members_count ?? $community->members->count(),
            'posts_count' => $community->posts_count ?? 0,
            'public_posts_count' => $community->public_posts_count ?? null,
            'private_posts_count' => $community->private_posts_count ?? null,
            'is_member' => $isMember,
            'is_owner' => $isOwner,
            'member_role' => $isOwner ? 'owner' : ($membership?->role ?? null),
            'created_at' => $community->created_at?->toISOString(),
        ];

        if ($includeMembers) {
            $data['members'] = $community->members->map(function ($m) {
                return [
                    'id' => $m->id,
                    'user_id' => $m->user_id,
                    'name' => $m->user?->name ?? 'Mahasiswa',
                    'email' => $m->user?->email,
                    'university' => $m->user?->studentProfile?->university,
                    'role' => $m->role,
                    'joined_at' => $m->joined_at?->toISOString(),
                ];
            })->values();
        }

        return $data;
    }

    public function index(Request $request)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $query = Community::query()
            ->where('is_active', true)
            ->with(['creator:id,name', 'members:id,community_id,user_id,role'])
            ->withCount(['members', 'posts']);

        $category = $request->query('category', 'all');
        if ($category && $category !== 'all') {
            $query->where('category', $category);
        }

        $scope = $request->query('scope', 'all');
        if ($scope === 'joined') {
            $query->whereHas('members', fn ($q) => $q->where('user_id', $userId));
        } elseif ($scope === 'mine') {
            $query->where('creator_user_id', $userId);
        }

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('scope_region', 'like', "%{$search}%");
            });
        }

        $communities = $query
            ->orderByDesc('members_count')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($c) => $this->formatCommunity($c, $userId))
            ->values();

        return response()->json([
            'status' => true,
            'meta' => [
                'categories' => Community::CATEGORIES,
                'total_communities' => Community::where('is_active', true)->count(),
                'joined_count' => CommunityMember::where('user_id', $userId)->count(),
            ],
            'data' => $communities,
        ]);
    }

    public function show(Request $request, Community $community)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $community->load([
            'creator:id,name',
            'members.user:id,name,email',
            'members.user.studentProfile:id,user_id,university',
        ])->loadCount([
            'members',
            'posts',
            'posts as public_posts_count' => fn ($q) => $q->where('visibility', 'public'),
            'posts as private_posts_count' => fn ($q) => $q->where('visibility', 'private'),
        ]);

        return response()->json([
            'status' => true,
            'data' => $this->formatCommunity($community, $userId, true),
        ]);
    }

    public function store(Request $request)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'category' => ['required', 'string', Rule::in(Community::CATEGORIES)],
            'scope_region' => ['nullable', 'string', 'max:80'],
            'description' => ['required', 'string', 'min:10', 'max:1500'],
            'rules' => ['nullable', 'string', 'max:2000'],
        ]);

        $community = DB::transaction(function () use ($validated, $userId) {
            $baseSlug = Str::slug($validated['name']) ?: 'komunitas';
            $slug = Str::limit($baseSlug, 130, '') . '-' . Str::lower(Str::random(6));

            $created = Community::create([
                'creator_user_id' => $userId,
                'name' => trim($validated['name']),
                'slug' => $slug,
                'category' => $validated['category'],
                'scope_region' => !empty($validated['scope_region']) ? trim($validated['scope_region']) : 'Nasional',
                'description' => trim($validated['description']),
                'rules' => !empty($validated['rules']) ? trim($validated['rules']) : null,
                'is_active' => true,
            ]);

            CommunityMember::create([
                'community_id' => $created->id,
                'user_id' => $userId,
                'role' => 'owner',
                'joined_at' => now(),
            ]);

            return $created;
        });

        $community->load(['creator:id,name', 'members:id,community_id,user_id,role'])
            ->loadCount(['members', 'posts']);

        try {
            broadcast(new CommunityPostUpdated('community_created', 0, (int) $community->id));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Komunitas baru berhasil dibuat!',
            'data' => $this->formatCommunity($community, $userId),
        ], 201);
    }

    public function update(Request $request, Community $community)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_unless(
            (int) $community->creator_user_id === $userId,
            403,
            'Hanya pembuat/pengelola komunitas yang dapat mengubah data komunitas.'
        );

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'category' => ['required', 'string', Rule::in(Community::CATEGORIES)],
            'scope_region' => ['nullable', 'string', 'max:80'],
            'description' => ['required', 'string', 'min:10', 'max:1500'],
            'rules' => ['nullable', 'string', 'max:2000'],
        ]);

        $community->update([
            'name' => trim($validated['name']),
            'category' => $validated['category'],
            'scope_region' => !empty($validated['scope_region']) ? trim($validated['scope_region']) : 'Nasional',
            'description' => trim($validated['description']),
            'rules' => !empty($validated['rules']) ? trim($validated['rules']) : null,
        ]);

        $community->load(['creator:id,name', 'members.user:id,name,email', 'members.user.studentProfile:id,user_id,university'])
            ->loadCount(['members', 'posts']);

        try {
            broadcast(new CommunityPostUpdated('community_updated', 0, (int) $community->id));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Informasi komunitas berhasil diperbarui.',
            'data' => $this->formatCommunity($community, $userId, true),
        ]);
    }

    public function destroy(Request $request, Community $community)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_unless(
            (int) $community->creator_user_id === $userId,
            403,
            'Hanya pembuat komunitas yang dapat menghapus komunitas ini.'
        );

        $communityId = (int) $community->id;
        $community->delete();

        try {
            broadcast(new CommunityPostUpdated('community_deleted', 0, $communityId));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Komunitas berhasil dihapus.',
        ]);
    }

    public function join(Request $request, Community $community)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        CommunityMember::firstOrCreate(
            ['community_id' => $community->id, 'user_id' => $userId],
            ['role' => 'member', 'joined_at' => now()]
        );

        $community->load(['creator:id,name', 'members:id,community_id,user_id,role'])
            ->loadCount(['members', 'posts']);

        try {
            broadcast(new CommunityPostUpdated('member_changed', 0, (int) $community->id));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Berhasil bergabung ke komunitas.',
            'data' => $this->formatCommunity($community, $userId),
        ]);
    }

    public function leave(Request $request, Community $community)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_if(
            (int) $community->creator_user_id === $userId,
            422,
            'Pembuat komunitas tidak dapat keluar. Hapus komunitas bila ingin menutupnya.'
        );

        CommunityMember::where('community_id', $community->id)
            ->where('user_id', $userId)
            ->delete();

        $community->load(['creator:id,name', 'members:id,community_id,user_id,role'])
            ->loadCount(['members', 'posts']);

        try {
            broadcast(new CommunityPostUpdated('member_changed', 0, (int) $community->id));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Kamu telah keluar dari komunitas.',
            'data' => $this->formatCommunity($community, $userId),
        ]);
    }

    public function removeMember(Request $request, Community $community, int $memberUserId)
    {
        $this->ensureStudent($request);
        $userId = (int) $request->user()->id;

        abort_unless(
            (int) $community->creator_user_id === $userId,
            403,
            'Hanya pengelola komunitas yang dapat mengeluarkan anggota.'
        );

        abort_if(
            $memberUserId === $userId,
            422,
            'Pengelola komunitas tidak dapat mengeluarkan dirinya sendiri.'
        );

        CommunityMember::where('community_id', $community->id)
            ->where('user_id', $memberUserId)
            ->delete();

        try {
            broadcast(new CommunityPostUpdated('member_changed', 0, (int) $community->id));
        } catch (\Throwable) {
        }

        return response()->json([
            'status' => true,
            'message' => 'Anggota berhasil dikeluarkan dari komunitas.',
        ]);
    }
}
