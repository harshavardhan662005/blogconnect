import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut, type User as FirebaseUser } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  runTransaction,
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { Post, Comment, UserProfile } from './types';

// Detect if we are using the placeholder configuration or a fully provisioned project
export const isFirebaseConfigured =
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'placeholder-api-key' &&
  !firebaseConfig.apiKey.includes('placeholder');

// Operation enum mandated by the firebase-integration skill
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

// Global variables for Firebase services
let app: any = null;
export let db: any = null;
export let auth: any = null;

if (isFirebaseConfigured) {
  try {
    const apps = getApps();
    app = apps.length === 0 ? initializeApp(firebaseConfig) : apps[0];
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    auth = getAuth(app);

    // Validate connection to Firestore as mandated by the firebase-integration skill
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration: Client is offline.");
        }
      }
    };
    testConnection();
  } catch (err) {
    console.error("Error initializing real Firebase:", err);
  }
}

// Error handler mandated by the firebase-integration skill
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// LOCAL STORAGE FALLBACK SERVICE FOR PREVIEW GRACEFUL DEGRADATION
const STORAGE_KEYS = {
  POSTS: 'blog_posts',
  COMMENTS: 'blog_comments_root', // nested map { [postId]: Comment[] }
  USER: 'blog_currentUser_v1',
};

// Initial seeds for local preview mode
const INITIAL_POSTS: Post[] = [
  {
    postId: 'sample-1',
    title: 'The Art of Minimalist Web Design',
    content: `In a world overflowing with information, minimalism is more than an aesthetic choice—it is a functional necessity. Clean interfaces prioritize content, reduce cognitive load, and foster deeper engagement.

### Why Less is More
By using generous negative space, unified type systems, and a high-contrast palette, you can highlight what's truly important. In this post, we focus on:
1. **Visual Rhythm**: Balancing sizes and margins.
2. **Intentional Contrast**: Emphasizing buttons and links with subtle accents.
3. **Typography**: Pairing clean geometric headings with comfortable editorial body fonts.

Minimalism doesn't mean boring. It means removing the noise so the content can sing.`,
    authorId: 'system-user-alex',
    authorName: 'Alex Thorne',
    authorPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120',
    likesCount: 12,
    commentsCount: 2,
    tags: ['Design', 'UX', 'Minimalism'],
    createdAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(), // 3 days ago
    updatedAt: new Date(Date.now() - 3600000 * 24 * 3).toISOString(),
    likedBy: [],
  },
  {
    postId: 'sample-2',
    title: 'Building Type-Safe Full Stack Applications',
    content: `TypeScript has transformed web development from a game of runtime guesswork into a robust engineering discipline. By sharing type definitions between frontend states and backend database clients, you eliminate entire classes of integration bugs.

### Essential Patterns
* **Interface Declarations**: Centralize your models in a single files.
* **Discriminated Unions**: Handle loading, error, and success states comprehensively.
* **Strict Schema Verification**: Validate incoming fields to shield against malicious injections.

With standard frameworks like Vite, bundling speeds and hot reloading make compilation friction virtually invisible.`,
    authorId: 'system-user-sarah',
    authorName: 'Sarah Jenkins',
    authorPhoto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120',
    likesCount: 8,
    commentsCount: 1,
    tags: ['TypeScript', 'Tech', 'FullStack'],
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(), // 5 hours ago
    updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    likedBy: [],
  }
];

const INITIAL_COMMENTS: Record<string, Comment[]> = {
  'sample-1': [
    {
      commentId: 'c1',
      postId: 'sample-1',
      content: 'This is spot on. Reducing the clutter really changes how visitors perceive information!',
      authorId: 'system-user-sarah',
      authorName: 'Sarah Jenkins',
      authorPhoto: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120',
      createdAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    },
    {
      commentId: 'c2',
      postId: 'sample-1',
      content: 'Agreed! One challenge is convincing clients to leave space empty. They often want to fill every pixel.',
      authorId: 'guest-user-1',
      authorName: 'Devon Lee',
      authorPhoto: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120',
      createdAt: new Date(Date.now() - 3600000 * 20).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 20).toISOString(),
    }
  ],
  'sample-2': [
    {
      commentId: 'c3',
      postId: 'sample-2',
      content: 'Type definitions are definitely a lifesaver. Keeps refactoring from turning into a disaster.',
      authorId: 'system-user-alex',
      authorName: 'Alex Thorne',
      authorPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=120',
      createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    }
  ]
};

// HELPER METHODS FOR LOCAL STORAGE FALLBACK
export const getLocalPosts = (): Post[] => {
  const data = localStorage.getItem(STORAGE_KEYS.POSTS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(INITIAL_POSTS));
    return INITIAL_POSTS;
  }
  return JSON.parse(data);
};

export const getLocalComments = (postId: string): Comment[] => {
  const data = localStorage.getItem(STORAGE_KEYS.COMMENTS);
  if (!data) {
    localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(INITIAL_COMMENTS));
    return INITIAL_COMMENTS[postId] || [];
  }
  const allComments = JSON.parse(data);
  return allComments[postId] || [];
};

export const saveLocalPost = (post: Post) => {
  const posts = getLocalPosts();
  const index = posts.findIndex(p => p.postId === post.postId);
  if (index >= 0) {
    posts[index] = post;
  } else {
    posts.unshift(post);
  }
  localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
};

export const saveLocalComment = (comment: Comment) => {
  const data = localStorage.getItem(STORAGE_KEYS.COMMENTS);
  const allComments = data ? JSON.parse(data) : { ...INITIAL_COMMENTS };
  if (!allComments[comment.postId]) {
    allComments[comment.postId] = [];
  }
  allComments[comment.postId].push(comment);
  localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(allComments));

  // update comments count on the post
  const posts = getLocalPosts();
  const post = posts.find(p => p.postId === comment.postId);
  if (post) {
    post.commentsCount = allComments[comment.postId].length;
    saveLocalPost(post);
  }
};

export const deleteLocalPost = (postId: string) => {
  const posts = getLocalPosts();
  const filtered = posts.filter(p => p.postId !== postId);
  localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(filtered));

  // Also remove comments
  const data = localStorage.getItem(STORAGE_KEYS.COMMENTS);
  if (data) {
    const allComments = JSON.parse(data);
    delete allComments[postId];
    localStorage.setItem(STORAGE_KEYS.COMMENTS, JSON.stringify(allComments));
  }
};

export const toggleLocalLike = (postId: string, userId: string): Post | null => {
  const posts = getLocalPosts();
  const post = posts.find(p => p.postId === postId);
  if (!post) return null;

  if (!post.likedBy) {
    post.likedBy = [];
  }

  const likedIndex = post.likedBy.indexOf(userId);
  if (likedIndex >= 0) {
    post.likedBy.splice(likedIndex, 1);
    post.likesCount = Math.max(0, post.likesCount - 1);
  } else {
    post.likedBy.push(userId);
    post.likesCount += 1;
  }

  saveLocalPost(post);
  return post;
};

// API BRIDGE FOR REAL FIRESTORE + FAILSAFE LOCAL STORAGE TO GUARANTEE A PERFECT LIVE-PREVIEW
export const blogService = {
  // Real or Local Listener for Posts
  subscribeToPosts: (onUpdate: (posts: Post[]) => void, onError: (err: any) => void) => {
    if (isFirebaseConfigured && db) {
      const p = 'posts';
      const q = query(collection(db, p), orderBy('createdAt', 'desc'));
      return onSnapshot(
        q,
        (snapshot) => {
          const posts: Post[] = [];
          snapshot.forEach((docSnap) => {
            posts.push({ postId: docSnap.id, ...docSnap.data() } as Post);
          });
          onUpdate(posts);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, p);
          onError(error);
        }
      );
    } else {
      // Local Storage stream mockup (polls or triggers instantly)
      const fetchLocal = () => {
        onUpdate(getLocalPosts());
      };
      fetchLocal();
      const interval = setInterval(fetchLocal, 1000);
      return () => clearInterval(interval);
    }
  },

  // Read comments for a post
  subscribeToComments: (postId: string, onUpdate: (comments: Comment[]) => void, onError: (err: any) => void) => {
    if (isFirebaseConfigured && db) {
      const p = `posts/${postId}/comments`;
      const q = query(collection(db, p), orderBy('createdAt', 'asc'));
      return onSnapshot(
        q,
        (snapshot) => {
          const comments: Comment[] = [];
          snapshot.forEach((docSnap) => {
            comments.push({ commentId: docSnap.id, ...docSnap.data() } as Comment);
          });
          onUpdate(comments);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, p);
          onError(error);
        }
      );
    } else {
      const fetchLocal = () => {
        onUpdate(getLocalComments(postId));
      };
      fetchLocal();
      const interval = setInterval(fetchLocal, 1000);
      return () => clearInterval(interval);
    }
  },

  // Create article post
  createPost: async (postData: Omit<Post, 'postId' | 'likesCount' | 'commentsCount' | 'createdAt' | 'updatedAt' | 'likedBy'>) => {
    const freshId = 'post_id_' + Math.random().toString(36).substring(2, 11);
    const timeString = new Date().toISOString();
    const newPost: Post = {
      ...postData,
      postId: freshId,
      likesCount: 0,
      commentsCount: 0,
      likedBy: [],
      createdAt: timeString,
      updatedAt: timeString,
    };

    if (isFirebaseConfigured && db) {
      const pathStr = 'posts';
      try {
        await setDoc(doc(db, pathStr, freshId), newPost);
        return newPost;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, pathStr);
      }
    } else {
      saveLocalPost(newPost);
      return newPost;
    }
  },

  // Update post
  updatePost: async (postId: string, updates: Partial<Post>) => {
    const timeString = new Date().toISOString();
    if (isFirebaseConfigured && db) {
      const pathStr = `posts/${postId}`;
      try {
        await updateDoc(doc(db, 'posts', postId), { ...updates, updatedAt: timeString });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, pathStr);
      }
    } else {
      const posts = getLocalPosts();
      const post = posts.find(p => p.postId === postId);
      if (post) {
        const updated = { ...post, ...updates, updatedAt: timeString };
        saveLocalPost(updated);
      }
    }
  },

  // Delete article post
  deletePost: async (postId: string) => {
    if (isFirebaseConfigured && db) {
      const pathStr = `posts/${postId}`;
      try {
        await deleteDoc(doc(db, 'posts', postId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, pathStr);
      }
    } else {
      deleteLocalPost(postId);
    }
  },

  // Add Comment to Post
  addComment: async (postId: string, commentData: Omit<Comment, 'commentId' | 'postId' | 'createdAt' | 'updatedAt'>) => {
    const commentId = 'comment_id_' + Math.random().toString(36).substring(2, 11);
    const timeString = new Date().toISOString();
    const comment: Comment = {
      ...commentData,
      commentId,
      postId,
      createdAt: timeString,
      updatedAt: timeString,
    };

    if (isFirebaseConfigured && db) {
      const pathStr = `posts/${postId}/comments`;
      try {
        // Run a transaction to safely update commentsCount on post
        await runTransaction(db, async (transaction) => {
          const postRef = doc(db, 'posts', postId);
          const postDoc = await transaction.get(postRef);
          if (!postDoc.exists()) {
            throw new Error("Post does not exist!");
          }
          const currentCount = postDoc.data().commentsCount || 0;
          transaction.set(doc(db, `posts/${postId}/comments`, commentId), comment);
          transaction.update(postRef, { commentsCount: currentCount + 1 });
        });
        return comment;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, pathStr);
      }
    } else {
      saveLocalComment(comment);
      return comment;
    }
  },

  // Like / Unlike Post
  toggleLikePost: async (postId: string, userId: string) => {
    if (isFirebaseConfigured && db) {
      const pathStr = `posts/${postId}`;
      try {
        await runTransaction(db, async (transaction) => {
          const postRef = doc(db, 'posts', postId);
          const postDoc = await transaction.get(postRef);
          if (!postDoc.exists()) {
            throw new Error("Post does not exist!");
          }

          const data = postDoc.data();
          const likedBy: string[] = data.likedBy || [];
          const likesCount = data.likesCount || 0;

          const likedIndex = likedBy.indexOf(userId);
          if (likedIndex >= 0) {
            likedBy.splice(likedIndex, 1);
            transaction.update(postRef, {
              likedBy,
              likesCount: Math.max(0, likesCount - 1),
            });
          } else {
            likedBy.push(userId);
            transaction.update(postRef, {
              likedBy,
              likesCount: likesCount + 1,
            });
          }
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, pathStr);
      }
    } else {
      toggleLocalLike(postId, userId);
    }
  },
};

// USER IDENTITY MANAGEMENT BRIDGE
export const identityBridge = {
  // Google sign in helper or mock popup auth
  signIn: async (mockUserInfo?: { displayName: string; email: string; photoURL: string }) => {
    if (isFirebaseConfigured && auth) {
      const provider = new GoogleAuthProvider();
      try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        // Optionally save public user record in FireStore
        if (db) {
          const userProfile: UserProfile = {
            userId: user.uid,
            displayName: user.displayName || 'Anonymous Author',
            email: user.email || '',
            photoURL: user.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await setDoc(doc(db, 'users', user.uid), userProfile, { merge: true });
        }
        return user;
      } catch (error) {
        console.error("Firebase Authenticated Login error:", error);
        throw error;
      }
    } else {
      // Mock Sign In Dialog Mode or auto generated guest
      const finalUser = mockUserInfo || {
        displayName: 'James Morrison',
        email: 'james.morrison@example.com',
        photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120',
      };
      const mockResult: any = {
        uid: 'demo-user-' + finalUser.displayName.replace(/\s+/g, '-').toLowerCase(),
        displayName: finalUser.displayName,
        email: finalUser.email,
        photoURL: finalUser.photoURL,
        emailVerified: true,
      };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(mockResult));
      return mockResult;
    }
  },

  // Log outwards
  signOut: async () => {
    if (isFirebaseConfigured && auth) {
      await fbSignOut(auth);
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  },

  // Monitor identity changes
  subscribeToAuth: (onUserChanged: (user: any | null) => void) => {
    if (isFirebaseConfigured && auth) {
      return auth.onAuthStateChanged((user: FirebaseUser | null) => {
        onUserChanged(user);
      });
    } else {
      // Mock triggers
      const checkUser = () => {
        const stored = localStorage.getItem(STORAGE_KEYS.USER);
        onUserChanged(stored ? JSON.parse(stored) : null);
      };
      checkUser();
      const interval = setInterval(checkUser, 1000);
      return () => clearInterval(interval);
    }
  },
};
