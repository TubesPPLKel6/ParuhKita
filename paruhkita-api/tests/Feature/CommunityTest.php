<?php

namespace Tests\Feature;

use App\Models\Community;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class CommunityTest extends TestCase
{
    use RefreshDatabase;

    private function createStudent(string $email, string $name = 'Mahasiswa Uji'): User
    {
        return User::create([
            'name' => $name,
            'email' => $email,
            'password' => Hash::make('password123'),
            'role' => 'mahasiswa',
        ]);
    }

    public function test_student_can_create_update_and_delete_community(): void
    {
        $owner = $this->createStudent('owner@paruhkita.test', 'Owner Komunitas');

        $createRes = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/communities', [
                'name' => 'Komunitas Barista Kampus',
                'category' => 'F&B & Barista',
                'scope_region' => 'Bandung',
                'description' => 'Ruang berbagi info shift dan review kafe untuk mahasiswa.',
                'rules' => 'Jaga kesopanan dalam berdiskusi.',
            ]);

        $createRes->assertCreated()
            ->assertJsonPath('data.name', 'Komunitas Barista Kampus')
            ->assertJsonPath('data.is_owner', true)
            ->assertJsonPath('data.is_member', true)
            ->assertJsonPath('data.members_count', 1);

        $communityId = $createRes->json('data.id');

        $updateRes = $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/communities/{$communityId}", [
                'name' => 'Komunitas Barista Nusantara',
                'category' => 'F&B & Barista',
                'scope_region' => 'Nasional',
                'description' => 'Deskripsi komunitas yang telah diperbarui untuk skala nasional.',
            ]);

        $updateRes->assertOk()
            ->assertJsonPath('data.name', 'Komunitas Barista Nusantara')
            ->assertJsonPath('data.scope_region', 'Nasional');

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/communities/{$communityId}")
            ->assertOk();

        $this->assertDatabaseMissing('communities', ['id' => $communityId]);
    }

    public function test_peer_student_can_join_post_like_comment_and_bookmark(): void
    {
        $owner = $this->createStudent('owner2@paruhkita.test', 'Pembuat');
        $member = $this->createStudent('member2@paruhkita.test', 'Anggota');

        $comRes = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/communities', [
                'name' => 'Komunitas Crew Event',
                'category' => 'Event & Kampus',
                'description' => 'Berbagi info lowongan crew event dan bazar akhir pekan.',
            ]);
        $communityId = $comRes->json('data.id');

        // Member cannot post before joining
        $this->actingAs($member, 'sanctum')
            ->postJson('/api/v1/community-posts', [
                'community_id' => $communityId,
                'topic' => 'Info Lowongan dari Teman',
                'title' => 'Info Crew Pameran',
                'content' => 'Dibutuhkan crew pameran untuk Sabtu dan Minggu.',
            ])
            ->assertForbidden();

        // Member joins community
        $this->actingAs($member, 'sanctum')
            ->postJson("/api/v1/communities/{$communityId}/join")
            ->assertOk()
            ->assertJsonPath('data.is_member', true)
            ->assertJsonPath('data.members_count', 2);

        // Member creates a post
        $postRes = $this->actingAs($member, 'sanctum')
            ->postJson('/api/v1/community-posts', [
                'community_id' => $communityId,
                'topic' => 'Info Lowongan dari Teman',
                'title' => 'Info Crew Pameran Akhir Pekan',
                'content' => 'Ada kebutuhan 5 mahasiswa untuk usher pameran akhir pekan ini.',
                'reference_url' => 'https://example.com/pameran',
            ]);
        $postRes->assertCreated()
            ->assertJsonPath('data.title', 'Info Crew Pameran Akhir Pekan');

        $postId = $postRes->json('data.id');

        // Like & Bookmark
        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/community-posts/{$postId}/like")
            ->assertOk()
            ->assertJsonPath('data.is_liked', true)
            ->assertJsonPath('data.likes_count', 1);

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/community-posts/{$postId}/bookmark")
            ->assertOk()
            ->assertJsonPath('data.is_bookmarked', true);

        // Comment
        $commentRes = $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/community-posts/{$postId}/comments", [
                'content' => 'Terima kasih infonya, sangat bermanfaat!',
            ]);
        $commentRes->assertCreated()
            ->assertJsonPath('data.content', 'Terima kasih infonya, sangat bermanfaat!');

        // Owner can pin post in their community
        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/community-posts/{$postId}/pin")
            ->assertOk()
            ->assertJsonPath('data.is_pinned', true);
    }

    public function test_non_owner_cannot_edit_or_delete_community_and_owner_can_remove_member(): void
    {
        $owner = $this->createStudent('owner3@paruhkita.test');
        $member = $this->createStudent('member3@paruhkita.test');

        $communityId = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/communities', [
                'name' => 'Forum Diskusi Hak Pekerja',
                'category' => 'Umum',
                'description' => 'Diskusi seputar kontrak kerja dan upah part-time mahasiswa.',
            ])->json('data.id');

        $this->actingAs($member, 'sanctum')
            ->postJson("/api/v1/communities/{$communityId}/join")
            ->assertOk();

        $this->actingAs($member, 'sanctum')
            ->putJson("/api/v1/communities/{$communityId}", [
                'name' => 'Hack Name',
                'category' => 'Umum',
                'description' => 'Tidak seharusnya diizinkan untuk non-owner.',
            ])
            ->assertForbidden();

        $this->actingAs($member, 'sanctum')
            ->deleteJson("/api/v1/communities/{$communityId}")
            ->assertForbidden();

        // Owner removes member
        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/communities/{$communityId}/members/{$member->id}")
            ->assertOk();

        $this->assertDatabaseMissing('community_members', [
            'community_id' => $communityId,
            'user_id' => $member->id,
        ]);
    }

    public function test_non_member_can_view_public_post_but_cannot_view_private_post_or_comment(): void
    {
        $owner = $this->createStudent('owner4@paruhkita.test', 'Owner Event');
        $outsider = $this->createStudent('outsider4@paruhkita.test', 'Belum Join');

        $communityId = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/communities', [
                'name' => 'Komunitas Uji Visibilitas',
                'category' => 'Event & Kampus',
                'description' => 'Komunitas untuk menguji visibilitas publik dan private.',
            ])->json('data.id');

        $publicPostId = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/community-posts', [
                'community_id' => $communityId,
                'topic' => 'Pengalaman Kerja Pertama',
                'visibility' => 'public',
                'title' => 'Postingan Publik Komunitas',
                'content' => 'Postingan ini bisa dilihat mahasiswa yang belum join.',
            ])->assertCreated()->json('data.id');

        $privatePostId = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/community-posts', [
                'community_id' => $communityId,
                'topic' => 'Info Lowongan dari Teman',
                'visibility' => 'private',
                'title' => 'Postingan Private Khusus Anggota',
                'content' => 'Postingan ini hanya untuk anggota komunitas saja.',
            ])->assertCreated()->json('data.id');

        // Non-member hanya melihat postingan public, tidak melihat private
        $listRes = $this->actingAs($outsider, 'sanctum')
            ->getJson("/api/v1/community-posts?community_id={$communityId}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $publicPostId)
            ->assertJsonPath('data.0.visibility', 'public')
            ->assertJsonPath('data.0.can_comment', false)
            ->assertJsonPath('meta.visibility_counts.public_count', 1)
            ->assertJsonPath('meta.visibility_counts.private_count', 1);

        $this->assertNotContains($privatePostId, collect($listRes->json('data'))->pluck('id')->all());

        // Non-member tidak boleh berkomentar pada postingan publik komunitas
        $this->actingAs($outsider, 'sanctum')
            ->postJson("/api/v1/community-posts/{$publicPostId}/comments", [
                'content' => 'Saya belum join tapi coba komentar.',
            ])
            ->assertForbidden();

        // Non-member tidak boleh mengakses komentar/like pada postingan private
        $this->actingAs($outsider, 'sanctum')
            ->getJson("/api/v1/community-posts/{$privatePostId}/comments")
            ->assertForbidden();

        $this->actingAs($outsider, 'sanctum')
            ->postJson("/api/v1/community-posts/{$privatePostId}/like")
            ->assertForbidden();

        // Setelah join, kedua postingan terlihat dan bisa berkomentar
        $this->actingAs($outsider, 'sanctum')
            ->postJson("/api/v1/communities/{$communityId}/join")
            ->assertOk();

        $this->actingAs($outsider, 'sanctum')
            ->getJson("/api/v1/community-posts?community_id={$communityId}")
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->actingAs($outsider, 'sanctum')
            ->postJson("/api/v1/community-posts/{$publicPostId}/comments", [
                'content' => 'Sekarang saya sudah join jadi bisa komentar!',
            ])
            ->assertCreated();
    }

    public function test_merchant_cannot_access_student_communities(): void
    {
        $merchant = User::create([
            'name' => 'Merchant Uji',
            'email' => 'merchant.com@paruhkita.test',
            'password' => Hash::make('password123'),
            'role' => 'merchant',
        ]);

        $this->actingAs($merchant, 'sanctum')
            ->getJson('/api/v1/communities')
            ->assertForbidden();
    }
}
