import { useState } from "react";
import type { PostBrowserState, PostView } from "@components/PostBrowser/PostBrowserContext.ts";
import { PostOrderUtil } from "@/Utils/PostOrderUtil.ts";
import type { Post, PostOrder } from "@/Protocols/PostProtocol.ts";

const PAGE_SIZE = 6;

export const usePostBrowser = (posts: Post[]): PostBrowserState => {
  const [order, setOrder] = useState<PostOrder>("recent");
  const [view, setView] = useState<PostView>("grid");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visible = PostOrderUtil.sortPosts(posts, order).slice(0, visibleCount);
  const hasMore = visibleCount < posts.length;
  const showMore = () => {
    setVisibleCount(visibleCount + PAGE_SIZE);
  };
  return { order, setOrder, view, setView, visible, hasMore, showMore };
};
