<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommunityPostUpdated implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public string $action,
        public int $postId,
        public ?int $communityId,
        public array $payload = []
    ) {
    }

    public function broadcastOn(): array
    {
        return [new PrivateChannel('community.feed')];
    }

    public function broadcastAs(): string
    {
        return 'community.post.updated';
    }

    public function broadcastWith(): array
    {
        return array_merge([
            'action' => $this->action,
            'post_id' => $this->postId,
            'community_id' => $this->communityId,
        ], $this->payload);
    }
}
