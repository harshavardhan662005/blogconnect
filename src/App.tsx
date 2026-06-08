import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, Compass, Search, PlusCircle, Check, MessageSquare, RotateCcw, AlertTriangle, BookOpen } from 'lucide-react';
import { Post, Comment } from './types';
import { blogService, identityBridge, isFirebaseConfigured } from './firebase';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import PostForm from './components/PostForm';
import PostCard from './components/PostCard';
import PostDetail from './components/PostDetail';
import Toast, { ToastType } from './components/Toast';

export default function App() {
  // Application Data States
  const [posts, setPosts] = useState<Post[]>([]);
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [loadingPosts, setLoadingPosts] = useState(true);

  // Layout View States
  const [activePost, setActivePost] = useState<Post | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [postToEdit, setPostToEdit] = useState<Post | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  // Visual cues/notifications state
  const [toast, setToast] = useState<{ message: string; type?: ToastType } | null>(null);

  // 1. Subscribe to User Auth Changes
  useEffect(() => {
    const unsubscribe = identityBridge.subscribeToAuth((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // 2. Subscribe to Posts List
  useEffect(() => {
    setLoadingPosts(true);
    const unsubscribe = blogService.subscribeToPosts(
      (updatedPosts) => {
        setPosts(updatedPosts);
        setLoadingPosts(false);
      },
      (err) => {
        console.error("Posts loading failed:", err);
        showToast('Error syncing with database', 'error');
        setLoadingPosts(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Update active post references if they change in real-time within the background pool (like comments/likes counters)
  useEffect(() => {
    if (activePost) {
      const match = posts.find((p) => p.postId === activePost.postId);
      if (match) {
        setActivePost(match);
      }
    }
  }, [posts, activePost]);

  const showToast = (message: string, type: ToastType = 'success') => {
    setToast({ message, type });
  };

  // CREATE OR UPDATE SUBMITTER TRIGGER
  const handlePostSubmit = async (title: string, content: string, tags: string[]) => {
    if (!currentUser) {
      showToast('You must be signed in to perform this action', 'error');
      setIsAuthModalOpen(true);
      return;
    }

    if (postToEdit) {
      // Updation Mode
      await blogService.updatePost(postToEdit.postId, {
        title,
        content,
        tags,
      });
      setPostToEdit(null);
    } else {
      // Creation Mode
      await blogService.createPost({
        title,
        content,
        tags,
        authorId: currentUser.uid || currentUser.userId,
        authorName: currentUser.displayName || 'Anonymous Author',
        authorPhoto: currentUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      });
    }
  };

  const handlePostDelete = async (postId: string) => {
    try {
      await blogService.deletePost(postId);
      showToast('Article deleted successfully', 'success');
      if (activePost?.postId === postId) {
        setActivePost(null);
      }
    } catch (err) {
      showToast('Could not delete post', 'error');
    }
  };

  const handleLikeToggle = async (postId: string) => {
    if (!currentUser) {
      showToast('Please sign in to like articles', 'info');
      setIsAuthModalOpen(true);
      return;
    }
    const userId = currentUser.uid || currentUser.userId;
    try {
      await blogService.toggleLikePost(postId, userId);
    } catch (err) {
      showToast('Failed to register like', 'error');
    }
  };

  const handleInitialEdit = (post: Post) => {
    setPostToEdit(post);
    setIsFormOpen(true);
  };

  // Compile Popular Tags across available system posts
  const popularTags = useMemo(() => {
    const list: Record<string, number> = {};
    posts.forEach((p) => {
      if (p.tags) {
        p.tags.forEach((tag) => {
          list[tag] = (list[tag] || 0) + 1;
        });
      }
    });
    return Object.entries(list)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  }, [posts]);

  // Filters calculation
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesSearch =
        post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        post.authorName.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesTag = !selectedTag || post.tags?.includes(selectedTag);

      return matchesSearch && matchesTag;
    });
  }, [posts, searchTerm, selectedTag]);

  return (
    <div className="min-h-screen bg-neutral-50/50 flex flex-col justify-between" id="app-viewport-root">
      
      {/* Dynamic Notifications Banner */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Primary Header */}
      <Header
        currentUser={currentUser}
        onShowAuthModal={() => setIsAuthModalOpen(true)}
        onAddPostClick={() => {
          setPostToEdit(null);
          setIsFormOpen(true);
        }}
        onShowToast={showToast}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        
        {activePost ? (
          /* READ MODE: Active Post detail viewer screen */
          <PostDetail
            post={activePost}
            currentUser={currentUser}
            onBackClick={() => setActivePost(null)}
            onLikeToggle={handleLikeToggle}
            onShowAuthModal={() => setIsAuthModalOpen(true)}
            onShowToast={showToast}
          />
        ) : (
          /* FEED MODE: Standard primary search & feed board */
          <div className="space-y-8 animate-fade-in" id="feed-stage-root">
            
            {/* Elegant Hero Welcome Banner */}
            <section className="bg-white border border-neutral-100 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden shadow-sm" id="publication-welcome-section">
              <div className="space-y-3 max-w-lg">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-neutral-900 text-white font-display">
                  <Sparkles className="h-3 w-3" />
                  <span>Curated Perspectives</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-neutral-950 tracking-tight leading-tight">
                  Welcome to the platform for modern web insights.
                </h2>
                <p className="text-xs text-neutral-500 leading-relaxed max-w-md">
                  Establish custom sandbox guest roles or use Google login to write complete journal logs and engage on deep article comments threads.
                </p>
              </div>

              {/* Instant action creation */}
              <div className="shrink-0 w-full md:w-auto flex flex-col gap-2.5">
                <button
                  type="button"
                  id="welcome-cta-btn"
                  onClick={() => {
                    if (!currentUser) {
                      showToast('Please sign in to publish blogs first', 'info');
                      setIsAuthModalOpen(true);
                    } else {
                      setPostToEdit(null);
                      setIsFormOpen(true);
                    }
                  }}
                  className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 border border-neutral-900 hover:bg-neutral-800 text-white px-5 py-3 text-xs font-bold shadow transition-all cursor-pointer"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Publish Your Story</span>
                </button>
              </div>
            </section>

            {/* Filter and search utilities board */}
            <section className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 border-b border-neutral-200/50 pb-6" id="filter-utilities-panel">
              <div className="relative flex-1 max-w-md">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search articles, stories or writers..."
                  id="feed-search-input"
                  className="w-full rounded-xl border border-neutral-200/80 bg-white px-4 py-3 pl-10 text-xs text-neutral-900 focus:border-neutral-900 focus:outline-none focus:shadow-sm transition-all placeholder:text-neutral-400 font-medium"
                />
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-neutral-400" />
              </div>

              {/* Popular categories filter labels */}
              {popularTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2" id="popular-tags-list">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mr-2 font-display">
                    Popular Tags:
                  </span>
                  {selectedTag && (
                    <button
                      onClick={() => setSelectedTag(null)}
                      type="button"
                      id="reset-tag-filter"
                      className="inline-flex items-center gap-1 rounded-full bg-neutral-900 text-white border border-neutral-900 px-3 py-1 text-xs font-semibold cursor-pointer transition-colors"
                    >
                      <span>Show All</span>
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  )}
                  {popularTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                      type="button"
                      id={`tag-filter-${tag}`}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-all border cursor-pointer ${
                        tag === selectedTag
                          ? 'bg-neutral-900 border-neutral-900 text-white'
                          : 'bg-white border-neutral-200/80 text-neutral-600 hover:border-neutral-400'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Loading / Grid rendering module */}
            {loadingPosts ? (
              <div className="flex flex-col items-center justify-center py-24 space-y-4" id="main-articles-loader">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-neutral-200 border-t-neutral-800" />
                <p className="text-xs text-neutral-500 font-medium font-sans">Syncing reader catalog...</p>
              </div>
            ) : filteredPosts.length === 0 ? (
              /* EMPTY FEED SCREEN */
              <div className="flex flex-col items-center justify-center text-center p-12 bg-white border border-neutral-100 rounded-3xl" id="empty-feed-card">
                <div className="h-12 w-12 rounded-2xl bg-neutral-100 text-neutral-400 flex items-center justify-center mb-4">
                  <BookOpen className="h-6 w-6" />
                </div>
                <h3 className="font-display font-bold text-neutral-900 text-base">
                  No articles found
                </h3>
                <p className="text-xs text-neutral-500 max-w-sm mt-1.5 leading-relaxed">
                  {searchTerm || selectedTag
                    ? "We couldn't find any results matching your search query or tag selection. Reset filter and try again!"
                    : "No stories have been created yet. Be the pioneer writer of this platform!"}
                </p>
                
                {(searchTerm || selectedTag) && (
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedTag(null);
                    }}
                    type="button"
                    className="mt-4 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 cursor-pointer"
                  >
                    Clear Search Filters
                  </button>
                )}
              </div>
            ) : (
              /* GRID OF POST CARDS */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="articles-feed-grid">
                {filteredPosts.map((post) => (
                  <PostCard
                    key={post.postId}
                    post={post}
                    currentUser={currentUser}
                    onPostSelect={setActivePost}
                    onLikeToggle={handleLikeToggle}
                    onEdit={handleInitialEdit}
                    onDelete={handlePostDelete}
                    onShowToast={showToast}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Simple Aesthetic Footer */}
      <footer className="border-t border-neutral-100 bg-white py-6 text-center text-[11px] text-neutral-400 shrink-0 font-mono" id="app-footer-credits">
        <div className="mx-auto max-w-6xl px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>© 2026 Blog Platform. All rights reserved.</p>
          <div className="flex gap-4">
            <span>Serverless Firestore Sandbox Client</span>
          </div>
        </div>
      </footer>

      {/* MODAL WINDOWS CONTROLLER */}
      {isAuthModalOpen && (
        <AuthModal
          onClose={() => setIsAuthModalOpen(false)}
          onSuccess={(user) => {
            setCurrentUser(user);
            showToast(`Welcome, ${user.displayName}! Ready to publish.`, 'success');
          }}
          onShowToast={showToast}
        />
      )}

      {isFormOpen && (
        <PostForm
          postToEdit={postToEdit}
          onClose={() => {
            setIsFormOpen(false);
            setPostToEdit(null);
          }}
          onSubmit={handlePostSubmit}
          onShowToast={showToast}
        />
      )}
    </div>
  );
}
