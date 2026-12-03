export type Intent = "JUST_SHARING" | "ADVICE" | "VENT";
export type ReactionType = "LIKE" | "DISLIKE";

export type Me = { id: string; email: string; handle: string; avatarId: string; bio: string | null; createdAt: string };
export type Session = { access_token: string; user: Me };

export type PostImage = { id: string; position: number; width: number; height: number; placeholder: string | null; url: string; thumbUrl: string };
export type Post = {
  id: string;
  text: string;
  mood: string;
  intent: Intent | null;
  hashtags: string[];
  images: PostImage[];
  author: { id: string; handle: string; avatarId: string };
  createdAt: string;
  counts: { likes: number; dislikes: number; caps: number; replies: number; saves: number };
  me: { reaction: ReactionType | null; capped: boolean; saved: boolean; isAuthor: boolean; report?: { reason: string | null } | null };
};
export type Page<T> = { items: T[]; page: number; hasMore: boolean };

export type Reply = {
  id: string; postId: string; text: string;
  author: { id: string; handle: string; avatarId: string };
  createdAt: string; helpful: boolean; likes: number;
  me: { liked: boolean; isAuthor: boolean };
  canMarkHelpful: boolean;
};

export type Cooldown = { canPost: boolean; retryAfterSeconds: number; nextPostAt: string | null; lastPostAt: string | null };

export type AuthorProfile = {
  id: string; handle: string; avatarId: string; bio: string | null; joinedAt: string; moodWords: string[]; relation: "MUTE" | "BLOCK" | null;
};
export type PersonHit = { id: string; handle: string; avatarId: string; joinedAt: string };
export type SearchResult = {
  moods: { word: string; count: number }[];
  hashtags: { slug: string; count: number }[];
  people: PersonHit[];
  posts: Post[];
};
export type Suggestions = { moods: { word: string; count: number }[]; hashtags: { slug: string; count: number }[] };

export type ActivityItem = {
  id: string; type: "reply" | "helpful" | "likes"; at: string; isNew: boolean;
  actor?: { handle: string; avatarId: string }; count?: number;
  target: "post" | "reply"; postId: string; replyId?: string; snippet: string;
};

export type RelationItem = { kind: "MUTE" | "BLOCK"; createdAt: string; user: { id: string; handle: string; avatarId: string } };

export type ConversationItem = {
  id: string;
  peer: { id: string; handle: string; avatarId: string } | null;
  unread: number;
  last: { body: string; hasPhoto: boolean; authorId: string; createdAt: string } | null;
  updatedAt: string;
};
export type MessageItem = { id: string; conversationId: string; authorId: string; body: string; attachmentUrl: string | null; createdAt: string };
