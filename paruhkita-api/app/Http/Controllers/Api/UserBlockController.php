<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserBlock;
use Illuminate\Http\Request;

class UserBlockController extends Controller
{
    public function search(Request $request)
    {
        $user = $request->user();
        $this->ensureAllowedRole($user->role);
        $validated = $request->validate([
            'q' => 'required|string|min:2|max:100',
        ]);
        $blockedUserIds = UserBlock::query()
            ->where('blocker_id', $user->id)
            ->pluck('blocked_user_id');
        $targetRole = $user->role === 'mahasiswa' ? 'merchant' : 'mahasiswa';

        $matches = User::query()
            ->where('role', $targetRole)
            ->where('account_status', 'active')
            ->whereNotIn('id', $blockedUserIds)
            ->where('name', 'like', '%'.trim($validated['q']).'%')
            ->orderBy('name')
            ->limit(10)
            ->get(['id', 'name', 'role']);

        return response()->json(['status' => true, 'data' => $matches]);
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $this->ensureAllowedRole($user->role);

        $blocks = UserBlock::query()
            ->where('blocker_id', $user->id)
            ->with('blockedUser:id,name,role')
            ->latest()
            ->get()
            ->map(fn (UserBlock $block) => [
                'id' => $block->blockedUser->id,
                'name' => $block->blockedUser->name,
                'role' => $block->blockedUser->role,
                'blocked_at' => $block->created_at,
            ])
            ->values();

        return response()->json(['status' => true, 'data' => $blocks]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $this->ensureAllowedRole($user->role);
        $validated = $request->validate([
            'user_id' => 'required|integer|exists:users,id',
        ]);
        $blockedUser = User::findOrFail($validated['user_id']);

        abort_if($blockedUser->id === $user->id, 422, 'Anda tidak dapat memblokir akun sendiri.');
        $this->ensureAllowedRole($blockedUser->role);
        abort_if($blockedUser->role === $user->role, 422, 'Blokir hanya dapat dilakukan antara mahasiswa dan merchant.');

        $block = UserBlock::firstOrCreate([
            'blocker_id' => $user->id,
            'blocked_user_id' => $blockedUser->id,
        ]);

        return response()->json([
            'status' => true,
            'message' => $block->wasRecentlyCreated ? 'Akun berhasil diblokir.' : 'Akun sudah ada di daftar blokir.',
            'data' => [
                'id' => $blockedUser->id,
                'name' => $blockedUser->name,
                'role' => $blockedUser->role,
            ],
        ], $block->wasRecentlyCreated ? 201 : 200);
    }

    public function destroy(Request $request, User $blockedUser)
    {
        $user = $request->user();
        $this->ensureAllowedRole($user->role);

        UserBlock::query()
            ->where('blocker_id', $user->id)
            ->where('blocked_user_id', $blockedUser->id)
            ->delete();

        return response()->json(['status' => true, 'message' => 'Akun dihapus dari daftar blokir.']);
    }

    private function ensureAllowedRole(string $role): void
    {
        abort_unless(in_array($role, ['mahasiswa', 'merchant'], true), 403, 'Daftar blokir hanya tersedia untuk mahasiswa dan merchant.');
    }
}
