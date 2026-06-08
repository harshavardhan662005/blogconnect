import React, { useState, useEffect } from 'react';
import { X, Send, Tag, AlertCircle } from 'lucide-react';
import { Post } from '../types';

interface PostFormProps {
  postToEdit?: Post | null;
  onClose: () => void;
  onSubmit: (title: string, content: string, tags: string[]) => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export default function PostForm({ postToEdit, onClose, onSubmit, onShowToast }: PostFormProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (postToEdit) {
      setTitle(postToEdit.title);
      setContent(postToEdit.content);
      setTagInput(postToEdit.tags ? postToEdit.tags.join(', ') : '');
    } else {
      setTitle('');
      setContent('');
      setTagInput('');
    }
  }, [postToEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || trimmedTitle.length < 3) {
      setError('Title must be at least 3 characters long');
      return;
    }

    if (!trimmedContent || trimmedContent.length < 10) {
      setError('Content must be at least 10 characters long to provide a valuable read');
      return;
    }

    // Process Tags
    const tagsArray = tagInput
      .split(',')
      .map(t => t.trim())
      .filter(t => t.length > 0 && t.length <= 20)
      .slice(0, 5); // Allow max 5 tags

    setSubmitting(true);
    try {
      await onSubmit(trimmedTitle, trimmedContent, tagsArray);
      onShowToast(
        postToEdit ? 'Post updated successfully' : 'Your post was published successfully!',
        'success'
      );
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to submit the post. Please verify Database connection and attributes.');
      onShowToast('Publish failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" id="post-form-overlay">
      <div 
        className="w-full max-w-2xl rounded-2xl border border-neutral-100 bg-white p-6 shadow-xl animate-fade-in flex flex-col max-h-[90vh]" 
        id="post-form-card"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-50 mb-4 shrink-0">
          <div>
            <h3 className="font-display font-bold text-neutral-900 text-lg">
              {postToEdit ? 'Edit Article' : 'Write New Article'}
            </h3>
            <p className="text-xs text-neutral-400 mt-1">
              Share your insights and experiences with the publication reader feed.
            </p>
          </div>
          <button
            onClick={onClose}
            id="close-post-form-btn"
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-neutral-50 cursor-pointer transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="flex gap-2 rounded-lg bg-rose-50 border border-rose-100 p-3 mb-4 text-xs text-rose-800 shrink-0" id="form-error-banner">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 self-start" />
            <span>{error}</span>
          </div>
        )}

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-4 pr-1 mb-2" id="post-input-form">
          {/* Title input */}
          <div className="space-y-1">
            <label htmlFor="post-title-input" className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block font-display">
              Article Title
            </label>
            <input
              id="post-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Navigating the Future of Web Systems"
              className="w-full rounded-xl border border-neutral-200/80 bg-neutral-50/50 px-4 py-3 text-sm text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none transition-all placeholder:text-neutral-400 font-semibold"
            />
          </div>

          {/* Tags input */}
          <div className="space-y-1">
            <label htmlFor="post-tags-input" className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block font-display">
              Tags (Comma separated, max 5)
            </label>
            <div className="relative">
              <input
                id="post-tags-input"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Design, Technology, Systems"
                className="w-full rounded-xl border border-neutral-200/80 bg-neutral-50/50 pl-10 pr-4 py-2.5 text-xs text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none transition-all placeholder:text-neutral-400"
              />
              <Tag className="absolute left-3.5 top-3 h-4 w-4 text-neutral-300" />
            </div>
          </div>

          {/* Content textarea */}
          <div className="space-y-1 flex flex-col flex-1 min-h-[240px]">
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="post-content-input" className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block font-display">
                Story Content
              </label>
              <span className="text-[10px] text-neutral-300 font-mono">Supports markdown-like layout</span>
            </div>
            <textarea
              id="post-content-input"
              required
              rows={8}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Express your ideas here. Start writing... (Minimum 10 characters)"
              className="w-full flex-1 rounded-xl border border-neutral-200/80 bg-neutral-50/50 px-4 py-3 text-sm text-neutral-800 focus:border-neutral-900 focus:bg-white focus:outline-none transition-all placeholder:text-neutral-400 leading-relaxed resize-none font-sans"
            />
          </div>
        </form>

        {/* Footer actions */}
        <div className="border-t border-neutral-50 pt-4 flex justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-200 px-4 py-2.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            id="publish-btn-submit"
            onClick={handleSubmit}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition-colors disabled:opacity-50 cursor-pointer shadow-sm"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{postToEdit ? 'Save Changes' : 'Publish Article'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
