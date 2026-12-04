import { useEffect, useRef } from 'react';
import { getRealtimeClient } from '../../../api/realtime';

export default function useCommunityRealtime(token, handlers) {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!token) return undefined;
    const echo = getRealtimeClient(token);
    if (!echo) return undefined;

    const channelName = 'community.feed';
    const channel = echo.private(channelName);

    const onCommentCreated = (event) => handlersRef.current?.onCommentCreated?.(event);
    const onCommentDeleted = (event) => handlersRef.current?.onCommentDeleted?.(event);
    const onPostUpdated = (event) => handlersRef.current?.onPostUpdated?.(event);

    channel.listen('.community.comment.created', onCommentCreated);
    channel.listen('.community.comment.deleted', onCommentDeleted);
    channel.listen('.community.post.updated', onPostUpdated);

    return () => {
      channel.stopListening('.community.comment.created', onCommentCreated);
      channel.stopListening('.community.comment.deleted', onCommentDeleted);
      channel.stopListening('.community.post.updated', onPostUpdated);
      echo.leave(channelName);
    };
  }, [token]);
}
