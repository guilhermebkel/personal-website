import type { Post, PostOrder } from "@/Protocols/PostProtocol.ts";

export class PostOrderUtil {
  static sortPosts(posts: Post[], order: PostOrder): Post[] {
    // Why: the copy keeps the posts the caller passed in as they were; the newest post comes first, and "oldest" is that same list reversed.
    const sorted = [...posts].sort((first, second) => second.date.localeCompare(first.date));
    if (order === "recent") {
      return sorted;
    }
    return sorted.reverse();
  }
}
