import React, { useState } from 'react';
import { BookOpen, LogIn, LogOut, CloudCheck, CloudOff, User, Sparkles } from 'lucide-react';
import { isFirebaseConfigured, identityBridge } from '../firebase';

interface HeaderProps {
  currentUser: any | null;
  onShowAuthModal: () => void;
  onAddPostClick: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function Header({ currentUser, onShowAuthModal, onAddPostClick, onShowToast }: HeaderProps) {
  const [loading, setLoading] = useState(false);

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await identityBridge.signOut();
      onShowToast('Signed out successfully', 'success');
    } catch (err) {
      onShowToast('Failed to sign out', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-neutral-100 bg-white/80 backdrop-blur-md" id="app-header-nav">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        
        {/* Brand Logo */}
        <div className="flex items-center gap-2.5" id="brand-logo-section">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-900 text-white shadow-md">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold tracking-tight text-neutral-900 leading-none">
              Blog Platform
            </h1>
            <p className="font-mono text-[10px] text-neutral-400 mt-0.5 leading-none">
              v1.0.0
            </p>
          </div>
        </div>

        {/* Desktop Controls */}
        <div className="flex items-center gap-4" id="header-controls-section">
          
          {/* Cloud Database Connection Indicator */}
          <div 
            className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
            id="connection-indicator-badge"
          >
            {isFirebaseConfigured ? (
              <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100/50">
                <CloudCheck className="h-3.5 w-3.5" />
                <span>Cloud Synced</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100/50">
                <CloudOff className="h-3.5 w-3.5 font-sans" />
                <span className="font-sans font-medium text-[11px]">Preview Sandbox</span>
              </span>
            )}
          </div>

          {currentUser ? (
            <div className="flex items-center gap-3 sm:gap-4" id="logged-in-user-actions">
              {/* Write New Post Button */}
              <button
                type="button"
                id="create-post-header-btn"
                onClick={onAddPostClick}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 transition-all cursor-pointer shadow-sm"
              >
                Create Post
              </button>

              {/* User Avatar & Name */}
              <div className="flex items-center gap-2 border-l border-neutral-100 pl-3 sm:pl-4" id="user-profile-widget">
                <img
                  src={currentUser.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120'}
                  alt={currentUser.displayName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-neutral-100 shadow-sm"
                />
                <span className="hidden md:inline text-xs font-semibold text-neutral-700 max-w-[120px] truncate">
                  {currentUser.displayName}
                </span>

                {/* Sign Out Trigger */}
                <button
                  type="button"
                  id="sign-out-btn"
                  onClick={handleSignOut}
                  disabled={loading}
                  className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-50 hover:text-neutral-600 transition-all cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={onShowAuthModal}
              type="button"
              id="prompt-auth-modal-btn"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 shadow-sm hover:bg-neutral-50 hover:text-neutral-900 focus:outline-none transition-all cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
