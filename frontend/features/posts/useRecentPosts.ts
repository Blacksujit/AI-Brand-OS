"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LocalJsonStore, type JsonStore } from "@/lib/storage/local";
import { activePersonKey } from "@/features/people/activeKey";
import {
  addRecentPost,
  emptyRecentPosts,
  parseRecentPosts,
  recentPostFrom,
  type FinishedRewrite,
  type RecentPost,
  type RecentPosts,
} from "@/lib/posts/recent";

/** Per person (activePersonKey) and on this device only: not a sync target (spec 036 decision B). */
export const RECENT_POSTS_STORAGE_KEY = "plainspoke-recent-posts";

export interface RecentPostsState {
  /** Newest first. */
  posts: RecentPost[];
  /** False until the browser's list has been read. */
  loaded: boolean;
  /** Keeps a finished rewrite. A refused write (private mode, full storage) loses only this entry. */
  add(rewrite: FinishedRewrite): void;
}

export function useRecentPosts(): RecentPostsState {
  const storeRef = useRef<JsonStore<RecentPosts> | null>(null);
  const [list, setList] = useState<RecentPosts>(emptyRecentPosts);
  const [loaded, setLoaded] = useState(false);

  // Created after mount: window does not exist during server rendering. A damaged list loads empty.
  useEffect(() => {
    storeRef.current = new LocalJsonStore(window.localStorage, activePersonKey(RECENT_POSTS_STORAGE_KEY), parseRecentPosts);
    setList(storeRef.current.load() ?? emptyRecentPosts());
    setLoaded(true);
  }, []);

  const add = useCallback((rewrite: FinishedRewrite): void => {
    const store = storeRef.current;
    // Re-read first: another tab may have added a post since this one loaded.
    const current = store?.load() ?? emptyRecentPosts();
    const next = addRecentPost(current, recentPostFrom(rewrite, new Date().toISOString(), crypto.randomUUID()));
    setList(next);
    store?.save(next);
  }, []);

  return { posts: list.posts, loaded, add };
}
