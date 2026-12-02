import { InfiniteData, QueryClient, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type {
  ActivityItem, AuthorProfile, ConversationItem, Cooldown, MessageItem, Page, Post, ReactionType, RelationItem, Reply, SearchResult, Suggestions,
} from "./types";

const LIMIT = 20;

/** Applies a change to a post wherever it sits in any cached list or detail. */
export function patchPost(qc: QueryClient, id: string, fn: (p: Post) => Post) {
  for (const [key, data] of qc.getQueriesData<any>({ queryKey: ["posts"] })) {
    if (!data) continue;
    if (data.pages) {
      qc.setQueryData<InfiniteData<Page<Post>>>(key, {
        ...data,
        pages: data.pages.map((pg: Page<Post>) => ({ ...pg, items: pg.items.map((p) => (p.id === id ? fn(p) : p)) })),
      });
    } else if (data.id === id) {
      qc.setQueryData(key, fn(data));
    }
  }
}

export function removePost(qc: QueryClient, id: string) {
  for (const [key, data] of qc.getQueriesData<any>({ queryKey: ["posts"] })) {
    if (data?.pages) {
      qc.setQueryData<InfiniteData<Page<Post>>>(key, {
        ...data,
        pages: data.pages.map((pg: Page<Post>) => ({ ...pg, items: pg.items.filter((p) => p.id !== id) })),
      });
    }
  }
  qc.removeQueries({ queryKey: ["posts", "detail", id] });
}

function infinitePosts(key: unknown[], path: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: key,
    enabled,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<Page<Post>>(path, { page: pageParam, limit: LIMIT }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

export const useFeed = (mode: "recent" | "popular") => infinitePosts(["posts", "feed", mode], mode === "recent" ? "/posts/feed" : "/posts/popular");
export const useMyPosts = () => infinitePosts(["posts", "mine"], "/posts/mine");
export const useSaved = () => infinitePosts(["posts", "saved"], "/saved");
export const useAuthorPosts = (handle: string) => infinitePosts(["posts", "author", handle], `/posts/by-handle/${encodeURIComponent(handle)}`);

export function useTopicPosts(kind: "mood" | "hashtag", value: string) {
  const path = kind === "mood" ? `/moods/${encodeURIComponent(value)}/posts` : `/hashtags/${encodeURIComponent(value)}/posts`;
  return useInfiniteQuery({
    queryKey: ["posts", kind, value],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<Page<Post> & { count: number }>(path, { page: pageParam, limit: LIMIT }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

export const usePost = (id: string) => useQuery({ queryKey: ["posts", "detail", id], queryFn: () => api.get<Post>(`/posts/${id}`) });
export const useReplies = (id: string) => useQuery({ queryKey: ["replies", id], queryFn: () => api.get<{ items: Reply[] }>(`/posts/${id}/replies`) });
export const useCooldown = () => useQuery({ queryKey: ["cooldown"], queryFn: () => api.get<Cooldown>("/posts/cooldown"), staleTime: 15_000 });
export const useAuthorProfile = (handle: string) => useQuery({ queryKey: ["author", handle], queryFn: () => api.get<AuthorProfile>(`/users/by-handle/${encodeURIComponent(handle)}`) });
export const useSuggestions = () => useQuery({ queryKey: ["explore"], queryFn: () => api.get<Suggestions>("/explore") });
export const useSearch = (q: string) => useQuery({ queryKey: ["search", q], enabled: q.trim().length > 0, queryFn: () => api.get<SearchResult>("/search", { q }) });
export const useRelations = () => useQuery({ queryKey: ["relations"], queryFn: () => api.get<{ items: RelationItem[] }>("/relations") });
export const useActivityCount = () => useQuery({ queryKey: ["activity", "count"], queryFn: () => api.get<{ count: number }>("/activity/count"), staleTime: 10_000 });

export function useActivity() {
  return useInfiniteQuery({
    queryKey: ["activity", "list"],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<Page<ActivityItem>>("/activity", { page: pageParam, limit: 30 }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

export function useConversations() {
  return useQuery({ queryKey: ["chats"], queryFn: () => api.get<Page<ConversationItem>>("/chats", { limit: 50 }) });
}
export function useMessages(id: string) {
  return useInfiniteQuery({
    queryKey: ["messages", id],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<Page<MessageItem>>(`/chats/${id}/messages`, { page: pageParam, limit: 30 }),
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

/** Actions on a post, shared by the card and the detail screen. */
export function usePostActions() {
  const qc = useQueryClient();
  const react = useMutation({
    mutationFn: ({ id, type }: { id: string; type: ReactionType }) =>
      api.post<{ reaction: ReactionType | null; counts: Post["counts"] }>(`/posts/${id}/reaction`, { type }),
    onSuccess: (r, { id }) => patchPost(qc, id, (p) => ({ ...p, counts: r.counts, me: { ...p.me, reaction: r.reaction } })),
  });
  const cap = useMutation({
    mutationFn: (id: string) => api.post<{ capped: boolean; counts: Post["counts"] }>(`/posts/${id}/cap`),
    onSuccess: (r, id) => patchPost(qc, id, (p) => ({ ...p, counts: r.counts, me: { ...p.me, capped: r.capped } })),
  });
  const save = useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) => (saved ? api.post(`/saved/${id}`) : api.del(`/saved/${id}`)),
    onSuccess: (_r, { id, saved }) => {
      patchPost(qc, id, (p) => ({ ...p, me: { ...p.me, saved }, counts: { ...p.counts, saves: Math.max(0, p.counts.saves + (saved ? 1 : -1)) } }));
      void qc.invalidateQueries({ queryKey: ["posts", "saved"] });
    },
  });
  return { react, cap, save };
}
