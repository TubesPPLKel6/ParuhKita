<?php

namespace App\Events;

use App\Models\CommunityPostComment;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommunityCommentCreated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public CommunityPostComment $comment,
        public ?int $communityId,
        public int $commentsCount
    ) {
    }

    public function broadcastOn(): array
    {
        return [new PrivateChannel('community.feed')];
    }

    public function broadcastAs(): string
    {
        return 'community.comment.created';
    }

    public function broadcastWith(): array
    {
        $comment = $this->comment->loadMissing([
            'author:id,name',
            'author.studentProfile:id,user_id,university',
        ]);

        return [
            'post_id' => (int) $comment->post_id,
            'community_id' => $this->communityId,
            'comments_count' => $this->commentsCount,
            'comment' => [
                'id' => $comment->id,
                'content' => $comment->content,
                'author' => [
                    'id' => $comment->author?->id,
                    'name' => $comment->author?->name ?? 'Mahasiswa',
                    'university' => $comment->author?->studentProfile?->university,
                ],
                'created_at' => $comment->created_at?->toISOString(),
            ],
        ];
    }
}
