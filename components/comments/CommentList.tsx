"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useLoginModal } from "@/components/auth/LoginModalProvider";
import { usePostCounts } from "@/components/PostCountsProvider";

interface CommentNode {
  id: string;
  content: string;
  createdAt: string;
  user: { name?: string | null; avatar?: string | null };
  parentId?: string | null;
  replies?: CommentNode[];
}

function CommentItem({
  node,
  postId,
  onReplied,
}: {
  node: CommentNode;
  postId: string;
  onReplied: () => void;
}) {
  const { data: session } = useSession();
  const { setPostCount } = usePostCounts();
  const [replying, setReplying] = useState(false);
  const [text, setText] = useState("");

  const name = node.user?.name || "游客";
  const avatar = node.user?.avatar;
  const letter = name.slice(0, 1).toUpperCase();

  async function reply() {
    if (!text.trim()) return;
    const res = await fetch(`/api/posts/${postId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text, parentId: node.id }),
    });
    if (res.ok) {
      const d = await res.json().catch(() => ({}));
      if (typeof d.count === "number") setPostCount(postId, { comments: d.count });
    }
    setText("");
    setReplying(false);
    onReplied();
  }

  return (
    <div className="border-l-2 border-[var(--hairline)] pl-3">
      <div className="flex items-start gap-2.5 py-1.5">
        {/* 头像 */}
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt=""
            className="h-7 w-7 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-xs font-semibold text-white">
            {letter}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{name}</span>
            <span className="text-xs text-[var(--muted)]">
              {new Date(node.createdAt).toLocaleString("zh-CN")}
            </span>
          </div>
          <p className="text-sm break-words">{node.content}</p>
          {session?.user && (
            <button
              className="mt-0.5 text-xs text-[var(--muted)] hover:text-[var(--brand)]"
              onClick={() => setReplying((v) => !v)}
            >
              {replying ? "取消" : "回复"}
            </button>
          )}
          {replying && (
            <div className="mt-1.5 flex gap-2">
              <input
                className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-sm outline-none focus:border-[var(--brand)]"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="回复…"
              />
              <button
                className="rounded-lg bg-[var(--brand)] px-3 py-1 text-xs font-medium text-white"
                onClick={reply}
              >
                发送
              </button>
            </div>
          )}
        </div>
      </div>
      {node.replies?.map((r) => (
        <CommentItem key={r.id} node={r} postId={postId} onReplied={onReplied} />
      ))}
    </div>
  );
}

// 评论列表 + 输入框 (楼中楼); 未登录提示登录
export default function CommentList({ postId }: { postId: string }) {
  const { data: session, status } = useSession();
  const { openLogin } = useLoginModal();
  const { setPostCount } = usePostCounts();
  const [list, setList] = useState<CommentNode[]>([]);
  const [text, setText] = useState("");

  async function load() {
    const res = await fetch(`/api/posts/${postId}/comment`);
    if (res.ok) setList(await res.json());
  }

  useEffect(() => {
    load();
  }, [postId]);

  async function submit() {
    if (!text.trim()) return;
    const res = await fetch(`/api/posts/${postId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    });
    if (res.ok) {
      const d = await res.json().catch(() => ({}));
      if (typeof d.count === "number") setPostCount(postId, { comments: d.count });
    }
    setText("");
    load();
  }

  return (
    <div className="space-y-3">
      <h2 className="font-semibold">评论 ({list.length})</h2>

      {status === "authenticated" ? (
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--brand)]"
            placeholder="参与评论…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            onClick={submit}
            className="rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white"
          >
            发送
          </button>
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)]">
          请
          <button onClick={openLogin} className="text-[var(--brand)]">
            登录
          </button>
          后参与评论。
        </p>
      )}

      <div className="space-y-2">
        {list.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">还没有评论，来抢沙发。</p>
        ) : (
          list.map((c) => (
            <CommentItem key={c.id} node={c} postId={postId} onReplied={load} />
          ))
        )}
      </div>
    </div>
  );
}