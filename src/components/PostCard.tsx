import React from 'react';
import { Heart, MessageSquare, Trash2, Edit3, Share2, CornerDownRight } from 'lucide-react';
import { Post } from '../types';

interface PostCardProps {
  key?: string | number;
  post: Post;
  currentUser: any | null;
  onPostSelect: (post: Post) => void;
  onLikeToggle: (postId: string) => void;
  onEdit: (post: Post) => void;
  onDelete: (postId: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function PostCard({
  post,
  currentUser,
  onPostSelect,
  onLikeToggle,
  onEdit,
  onDelete,
  onShowToast,
}: PostCardProps) {
  const isAuthor = currentUser && currentUser.uid === post.authorId;
  const isLiked = post.likedBy?.includes(currentUser?.uid || '') || false;

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch (e) {
      return 'Recently';
    }
  };

  // Helper to extract a clean teaser of the post body
  const getExcerpt = (text: string) => {
    if (!text) return '';
    // Strip markdown formatting simple selectors
    const plainText = text
      .replace(/[#*`_\[\]()\-]/g, '')
      .replace(/\n+/g, ' ')
      .trim();
    if (plainText.length <= 160) return plainText;
    return plainText.substring(0, 157) + '...';
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(`${window.location.origin}/#post-${post.postId}`);
      onShowToast('Article link copied to clipboard', 'info');
    } catch (err) {
      onShowToast('Could not copy link', 'error');
    }
  };

  return (
    <article 
      onClick={() => onPostSelect(post)}
      id={`post-card-${post.postId}`}
      className="group relative flex flex-col justify-between rounded-2xl border border-neutral-100 bg-white p-5 cursor-pointer hover:border-neutral-200 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
    >
      <div>
        {/* Author profile and meta */}
        <div className="flex items-center justify-between mb-3.5" id="post-card-header">
          <div className="flex items-center gap-2.5">
            <img
              src={post.authorPhoto || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'}
              alt={post.authorName}
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full object-cover border border-neutral-100"
            />
            <div>
              <span className="text-xs font-semibold text-neutral-800 hover:text-neutral-900 transition-colors">
                {post.authorName}
              </span>
              <span className="text-[10px] text-neutral-400 block leading-none mt-0.5 font-mono">
                {formatDate(post.createdAt)}
              </span>
            </div>
          </div>

          {/* Action anchors if owner */}
          {isAuthor && (
            <div className="flex items-center gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity" id="author-private-actions">
              <button
                type="button"
                id={`edit-post-icon-${post.postId}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(post);
                }}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800 transition-colors cursor-pointer"
                title="Edit Article"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                id={`delete-post-icon-${post.postId}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('Are you absolutely sure you want to delete this story?')) {
                    onDelete(post.postId);
                  }
                }}
                className="rounded-lg p-1.5 text-neutral-500 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                title="Delete Article"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Title and Excerpt */}
        <div id="post-card-content">
          <h2 className="font-display text-base sm:text-lg font-bold text-neutral-900 leading-snug group-hover:text-black transition-colors">
            {post.title}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 leading-relaxed mt-2 line-clamp-3">
            {getExcerpt(post.content)}
          </p>
        </div>
      </div>

      <div className="mt-5" id="post-card-footer">
        {/* Dynamic Tag bubbles */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4" id="post-tags-container">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-neutral-50 border border-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-600"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Bottom Social Indicator row */}
        <div className="flex items-center justify-between border-t border-neutral-50 pt-3.5" id="post-card-metrics">
          <div className="flex items-center gap-4">
            
            {/* LIKES COUNTER BUTTON */}
            <button
              type="button"
              id={`like-post-${post.postId}`}
              onClick={(e) => {
                e.stopPropagation();
                if (!currentUser) {
                  onShowToast('Please sign in to like this post', 'info');
                  return;
                }
                onLikeToggle(post.postId);
              }}
              className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-lg transition-all cursor-pointer ${
                isLiked
                  ? 'text-rose-600 bg-rose-50 border border-rose-100'
                  : 'text-neutral-400 hover:text-neutral-600 hover:bg-neutral-50'
              }`}
            >
              <Heart className={`h-4 w-4 transition-transform ${isLiked ? 'fill-rose-600 scale-110 text-rose-600' : 'text-neutral-400'}`} />
              <span>{post.likesCount || 0}</span>
            </button>

            {/* COMMENTS COUNT BADGE */}
            <div 
              className="flex items-center gap-1.5 text-xs font-semibold text-neutral-400 px-2 py-1 rounded-lg"
              title={`${post.commentsCount || 0} Comments`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>{post.commentsCount || 0}</span>
            </div>
          </div>

          <button
            type="button"
            id={`share-post-${post.postId}`}
            onClick={handleShare}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-50 hover:text-neutral-600 transition-colors cursor-pointer"
            title="Share Link"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
