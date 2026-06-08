import React, { useState, useEffect } from 'react';
import { ArrowLeft, Heart, MessageSquare, CornerDownRight, LogIn, Send, Trash2, Calendar, Share2 } from 'lucide-react';
import { Post, Comment } from '../types';
import { blogService } from '../firebase';

interface PostDetailProps {
  post: Post;
  currentUser: any | null;
  onBackClick: () => void;
  onLikeToggle: (postId: string) => void;
  onShowAuthModal: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function PostDetail({
  post,
  currentUser,
  onBackClick,
  onLikeToggle,
  onShowAuthModal,
  onShowToast,
}: PostDetailProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingComments, setLoadingComments] = useState(true);

  const isLiked = post.likedBy?.includes(currentUser?.uid || '') || false;

  useEffect(() => {
    setLoadingComments(true);
    // Subscribe to comments in real-time
    const unsubscribe = blogService.subscribeToComments(
      post.postId,
      (fetchedComments) => {
        setComments(fetchedComments);
        setLoadingComments(false);
      },
      (err) => {
        console.error("Failed to load comments:", err);
        setLoadingComments(false);
      }
    );

    return () => unsubscribe();
  }, [post.postId]);

  const handleLikeClick = () => {
    if (!currentUser) {
      onShowToast('Please sign in to like this post', 'info');
      onShowAuthModal();
      return;
    }
    onLikeToggle(post.postId);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onShowToast('Please sign in to post comments', 'info');
      onShowAuthModal();
      return;
    }

    const trimmed = newComment.trim();
    if (!trimmed) return;

    if (trimmed.length > 1000) {
      onShowToast('Comments must be under 1000 characters', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await blogService.addComment(post.postId, {
        content: trimmed,
        authorId: currentUser.uid,
        authorName: currentUser.displayName || 'Anonymous',
        authorPhoto: currentUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      });
      setNewComment('');
      onShowToast('Comment posted successfully', 'success');
    } catch (err) {
      console.error(err);
      onShowToast('Could not post comment. Try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Safe Date parsing
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return 'Recently';
    }
  };

  const handleShare = () => {
    try {
      navigator.clipboard.writeText(`${window.location.origin}/#post-${post.postId}`);
      onShowToast('Post link copied to clipboard!', 'info');
    } catch (err) {
      onShowToast('Failed to copy link', 'error');
    }
  };

  // Safe light markdown parser renderer
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');

    return lines.map((line, index) => {
      const trimmedLine = line.trim();

      // Heading 3
      if (trimmedLine.startsWith('### ')) {
        return (
          <h3 key={index} className="font-display font-bold text-lg text-neutral-900 mt-6 mb-3 leading-snug">
            {trimmedLine.replace('### ', '')}
          </h3>
        );
      }

      // Heading 2
      if (trimmedLine.startsWith('## ')) {
        return (
          <h2 key={index} className="font-display font-bold text-xl text-neutral-950 mt-8 mb-4 leading-snug">
            {trimmedLine.replace('## ', '')}
          </h2>
        );
      }

      // Bullet Lists
      if (trimmedLine.startsWith('* ') || trimmedLine.startsWith('- ')) {
        return (
          <li key={index} className="text-sm text-neutral-600 ml-5 pl-1.5 list-disc leading-relaxed my-1.5">
            {trimmedLine.replace(/^[\*\-]\s+/, '')}
          </li>
        );
      }

      // Numeric lists
      const listMatch = trimmedLine.match(/^\d+\.\s+/);
      if (listMatch) {
        return (
          <li key={index} className="text-sm text-neutral-600 ml-5 pl-1.5 list-decimal leading-relaxed my-1.5">
            {trimmedLine.replace(/^\d+\.\s+/, '')}
          </li>
        );
      }

      // Empty rows
      if (trimmedLine === '') {
        return <div key={index} className="h-4" />;
      }

      // Standard text block
      return (
        <p key={index} className="text-sm sm:text-base text-neutral-600 leading-relaxed my-3 font-normal">
          {trimmedLine}
        </p>
      );
    });
  };

  return (
    <div className="w-full max-w-3xl mx-auto py-6 px-4 animate-fade-in" id={`active-post-detail-${post.postId}`}>
      
      {/* Return button and Share anchor */}
      <div className="flex items-center justify-between mb-8" id="detail-actions-banner">
        <button
          onClick={onBackClick}
          type="button"
          id="detail-back-btn"
          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 shadow-sm hover:bg-neutral-50 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Feed</span>
        </button>

        <button
          onClick={handleShare}
          type="button"
          id="detail-share-btn"
          className="rounded-xl border border-neutral-100 bg-white p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-50 transition-colors cursor-pointer"
          title="Copy Link"
        >
          <Share2 className="h-4 w-4" />
        </button>
      </div>

      {/* Complete Article Body section */}
      <article className="border-b border-neutral-100 pb-8 mb-8" id="main-reading-stage">
        {/* Title */}
        <h1 className="font-display text-2xl sm:text-3.5xl font-extrabold text-neutral-950 tracking-tight leading-tight">
          {post.title}
        </h1>

        {/* Profile Card */}
        <div className="flex items-center justify-between gap-4 mt-6 p-4 rounded-2xl bg-neutral-50/50 border border-neutral-100/50" id="detail-author-card">
          <div className="flex items-center gap-3">
            <img
              src={post.authorPhoto || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'}
              alt={post.authorName}
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-full object-cover border border-neutral-100"
            />
            <div>
              <p className="text-sm font-semibold text-neutral-800 leading-snug">
                {post.authorName}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-neutral-400 mt-0.5 font-mono">
                <Calendar className="h-3 w-3" />
                <span>{formatDate(post.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* Post Liking toggle on the detail page */}
          <button
            type="button"
            id={`detail-like-btn-${post.postId}`}
            onClick={handleLikeClick}
            className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-all cursor-pointer ${
              isLiked
                ? 'text-rose-600 bg-rose-50 border border-rose-100 animate-pulse'
                : 'text-neutral-500 hover:text-neutral-800 bg-neutral-100 border border-neutral-200/40'
            }`}
          >
            <Heart className={`h-4 w-4 ${isLiked ? 'fill-rose-600 text-rose-600' : 'text-neutral-500'}`} />
            <span>{isLiked ? 'Liked' : 'Like'} ({post.likesCount || 0})</span>
          </button>
        </div>

        {/* Categories tags line */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4 mb-2" id="detail-categories">
            {post.tags.map(t => (
              <span key={t} className="inline-flex rounded-full bg-neutral-100 border border-neutral-200/30 px-3 py-0.5 text-xs font-medium text-neutral-500">
                #{t}
              </span>
            ))}
          </div>
        )}

        {/* Written Material body text */}
        <div className="mt-8 prose max-w-none text-neutral-700 font-sans" id="blog-body-text">
          {renderMarkdown(post.content)}
        </div>
      </article>

      {/* Comments Hub */}
      <section className="space-y-6" id="comments-section-stage">
        <div className="flex items-center gap-2 shrink-0">
          <MessageSquare className="h-5 w-5 text-neutral-900" />
          <h3 className="font-display font-bold text-lg text-neutral-950">
            Discussion ({comments.length})
          </h3>
        </div>

        {/* COMMENT INBOX FORM */}
        {currentUser ? (
          <form onSubmit={handleCommentSubmit} className="flex gap-3 items-start" id="user-comment-form">
            <img
              src={currentUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'}
              alt={currentUser.displayName}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover shrink-0 mt-1 border"
            />
            <div className="flex-1 space-y-2">
              <textarea
                value={newComment}
                required
                rows={3}
                maxLength={1000}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share your thoughts on this story..."
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50/50 px-4 py-2.5 text-xs text-neutral-900 focus:border-neutral-950 focus:bg-white focus:outline-none transition-all placeholder:text-neutral-400 leading-relaxed font-sans"
              />
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-neutral-400 font-mono">
                  {1000 - newComment.length} characters left
                </span>
                <button
                  type="submit"
                  disabled={submitting || !newComment.trim()}
                  id="submit-comment-now"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-905 bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors disabled:opacity-40 cursor-pointer shadow-sm"
                >
                  <Send className="h-3 w-3" />
                  <span>Comment</span>
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 border border-neutral-100 rounded-2xl bg-neutral-55 bg-neutral-50/30 text-center space-y-3" id="unsigned-comment-prompt">
            <div className="p-2 rounded-full bg-neutral-100 shrink-0">
              <CornerDownRight className="h-4.5 w-4.5 text-neutral-500" />
            </div>
            <div>
              <p className="text-xs font-semibold text-neutral-800">
                Join the conversation
              </p>
              <p className="text-[11px] text-neutral-400 mt-1">
                You must be logged in to leave responses. Sign in to post.
              </p>
            </div>
            <button
              onClick={onShowAuthModal}
              type="button"
              id="prompt-auth-comment-btn"
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 text-white px-3.5 py-1.5 text-xs font-semibold hover:bg-neutral-800 transition-colors cursor-pointer shadow-sm"
            >
              <LogIn className="h-3 w-3" />
              <span>Sign In to Respond</span>
            </button>
          </div>
        )}

        {/* COMMENTS STREAM LOGS */}
        {loadingComments ? (
          <div className="flex justify-center py-8" id="comments-loader">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-800" />
          </div>
        ) : comments.length === 0 ? (
          <div className="py-8 text-center" id="no-comments-badge">
            <p className="text-xs text-neutral-400">
              No responses yet. Be the first to express a perspective!
            </p>
          </div>
        ) : (
          <div className="space-y-4" id="loaded-comments-list">
            {comments.map((comment) => (
              <div
                key={comment.commentId}
                id={`comment-card-${comment.commentId}`}
                className="flex gap-3 items-start border-b border-neutral-50/50 pb-4 animate-fade-in"
              >
                <img
                  src={comment.authorPhoto || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'}
                  alt={comment.authorName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover shrink-0 border border-neutral-100"
                />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between" id="comment-metadata">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-semibold text-neutral-800">
                        {comment.authorName}
                      </span>
                      <span className="text-[9px] text-neutral-400 font-mono">
                        {formatDate(comment.createdAt)}
                      </span>
                    </div>
                  </div>
                  
                  <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mt-1 whitespace-pre-line">
                    {comment.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
