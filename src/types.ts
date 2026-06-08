export interface UserProfile {
  userId: string;
  displayName: string;
  email: string;
  photoURL: string;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  postId: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  likesCount: number;
  commentsCount: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  likedBy?: string[]; // list of user ids who liked this post
}

export interface Comment {
  commentId: string;
  postId: string;
  content: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  createdAt: string;
  updatedAt: string;
}
