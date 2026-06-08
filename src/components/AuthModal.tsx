import React, { useState } from 'react';
import { X, Sparkles, AlertCircle, Compass, Terminal } from 'lucide-react';
import { isFirebaseConfigured, identityBridge } from '../firebase';

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (user: any) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const CONSTANT_AVATARS = [
  { id: 'av1', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120', name: 'Executive Style' },
  { id: 'av2', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120', name: 'Developer Glass' },
  { id: 'av3', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120', name: 'Editorial Portrait' },
  { id: 'av4', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120', name: 'Adventure Ready' },
];

export default function AuthModal({ onClose, onSuccess, onShowToast }: AuthModalProps) {
  const [name, setName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(CONSTANT_AVATARS[0].url);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRealGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const user = await identityBridge.signIn();
      onShowToast(`Signed in as ${user.displayName}`, 'success');
      onSuccess(user);
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Login failed. Please verify that your configurations match the Firebase blueprint.');
      onShowToast('Authentication failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMockSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a name');
      return;
    }
    setLoading(true);
    try {
      const user = await identityBridge.signIn({
        displayName: name.trim(),
        email: `${name.toLowerCase().replace(/\s+/g, '')}@example-guest.com`,
        photoURL: selectedAvatar,
      });
      onShowToast(`Signed in as ${user.displayName}`, 'success');
      onSuccess(user);
      onClose();
    } catch (err) {
      setError('Mock login operation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in" id="auth-modal-overlay">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-100 bg-white p-6 shadow-xl animate-fade-in" id="auth-card-inner">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-50 mb-4">
          <div>
            <h3 className="font-display font-semibold text-neutral-900 text-base leading-none">
              Sign In Account
            </h3>
            <p className="text-[11px] text-neutral-400 mt-1">
              {isFirebaseConfigured ? 'Create or enter your secure profile' : 'Simulating Sandbox session'}
            </p>
          </div>
          <button
            onClick={onClose}
            id="close-auth-modal-btn"
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-50 cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {error && (
          <div className="flex gap-2 rounded-lg bg-rose-50 border border-rose-100 p-3 mb-4 text-xs text-rose-800 leading-normal" id="auth-error-banner">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 self-start" />
            <span>{error}</span>
          </div>
        )}

        {isFirebaseConfigured ? (
          /* REAL FIREBASE MODE */
          <div className="space-y-4" id="google-auth-trigger-body">
            <p className="text-xs text-neutral-500 leading-relaxed">
              This applet is fully integrated with Firebase Firestore and Google Auth. Sign in safely with your Google Account to create real posts and sync comments in real-time.
            </p>
            <button
              onClick={handleRealGoogleSignIn}
              disabled={loading}
              id="google-signin-action-btn"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 transition-all text-white px-4 py-3 text-xs font-semibold shadow-md disabled:opacity-50 cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>
        ) : (
          /* SANDBOX MULTI-USER SIMULATION FORM */
          <form onSubmit={handleMockSignIn} className="space-y-4" id="sandbox-auth-form">
            <div className="flex gap-2 p-2.5 bg-amber-50 rounded-lg border border-amber-100 text-[11px] text-amber-900 leading-normal mb-1">
              <Terminal className="h-4 w-4 text-amber-700 shrink-0 self-start" />
              <span>
                <strong>Sandbox Simulation:</strong> This let's you log in as multiple authors to test commenting. Finish standard Firebase configuration inside AI Studio to unlock Cloud Sync.
              </span>
            </div>

            {/* Select Avatar Slider */}
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block mb-2 font-display">
                Choose Avatar Icon
              </label>
              <div className="grid grid-cols-4 gap-2" id="avatar-picker-grid">
                {CONSTANT_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setSelectedAvatar(av.url)}
                    className={`relative rounded-xl overflow-hidden aspect-square border-2 transition-all p-0.5 cursor-pointer hover:scale-105 ${
                      selectedAvatar === av.url ? 'border-neutral-900 bg-neutral-50 scale-105' : 'border-neutral-100'
                    }`}
                  >
                    <img src={av.url} alt={av.name} className="w-full h-full object-cover rounded-lg" />
                  </button>
                ))}
              </div>
            </div>

            {/* Input Name field */}
            <div className="space-y-1">
              <label htmlFor="user-display-name-input" className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block font-display">
                Profile Display Name
              </label>
              <input
                id="user-display-name-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Liam Sterling"
                className="w-full rounded-xl border border-neutral-200/80 bg-neutral-50/50 px-3 py-2.5 text-xs text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none transition-all placeholder:text-neutral-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              id="sandbox-login-submit"
              className="w-full rounded-xl bg-neutral-900 hover:bg-neutral-800 transition-all text-white py-3 text-xs font-semibold shadow focus:outline-none disabled:opacity-50 cursor-pointer block mt-4"
            >
              Sign In as Guest Author
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
