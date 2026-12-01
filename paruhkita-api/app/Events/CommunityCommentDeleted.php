<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommunityCommentDeleted implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public int $postId,
        public ?int $communityId,
        public int $commentId,
        public int $commentsCount
    ) {
    }

    public function broadcastOn(): array
    {
        return [new PrivateChannel('community.feed')];
    }

    public function broadcastAs(): string
    {
        return 'community.comment.deleted';
    }

    public function broadcastWith(): array
    {
        return [
            'post_id' => $this->postId,
            'community_id' => $this->communityId,
            'comment_id' => $this->commentId,
            'comments_count' => $this->commentsCount,
        ];
    }
}
