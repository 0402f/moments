"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Camera, Loader2, Save } from "lucide-react";
import { useToast } from "@/components/ToastProvider";

// 个人中心 · 修改头像与昵称
export default function EditProfileForm({
  name: initialName,
  avatar: initialAvatar,
}: {
  name: string;
  avatar: string | null;
}) {
  const router = useRouter();
  const { update } = useSession();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(initialName || "");
  const [avatar, setAvatar] = useState<string | null>(initialAvatar);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const letter = (name || "我").slice(0, 1).toUpperCase();
  const dirty =
    name.trim() !== (initialName || "").trim() || avatar !== initialAvatar;

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await fetch("/api/me/avatar", { method: "POST", body: fd });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "上传失败");
      }
      const d = await res.json();
      setAvatar(d.url);
    } catch (err: any) {
      toast("error", err.message || "上传出错");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function save() {
    if (!name.trim()) {
      toast("error", "请填写昵称");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), avatar }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "保存失败");
      }
      await update({ name: name.trim(), image: avatar });
      toast("success", "资料已更新");
      router.refresh();
    } catch (err: any) {
      toast("error", err.message || "保存出错");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="me-panel space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text)]">
            编辑资料
          </h2>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            头像与昵称会显示在说说与评论中
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="group relative shrink-0 disabled:opacity-60"
          aria-label="更换头像"
        >
          <div className="me-avatar-ring me-avatar-ring-sm">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" className="me-avatar-img" />
            ) : (
              <div className="me-avatar-fallback text-xl">{letter}</div>
            )}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--card)] text-[var(--brand)] shadow-sm">
            {uploading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Camera size={13} />
            )}
          </span>
        </button>

        <div className="min-w-0 flex-1 space-y-1.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="text-sm font-medium text-[var(--brand)] disabled:opacity-50"
          >
            {uploading ? "上传中…" : avatar ? "更换头像" : "上传头像"}
          </button>
          {avatar && (
            <button
              type="button"
              onClick={() => setAvatar(null)}
              className="block text-xs text-[var(--muted)] transition hover:text-red-500"
            >
              移除头像
            </button>
          )}
          <p className="text-[11px] text-[var(--muted)]">支持常见图片格式</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={onAvatar}
            className="hidden"
          />
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-sm text-[var(--muted)]">昵称</label>
          <span className="text-[11px] tabular-nums text-[var(--muted)]">
            {name.length}/30
          </span>
        </div>
        <input
          className="dash-input w-full px-3.5 py-2.5 text-[15px]"
          value={name}
          maxLength={30}
          onChange={(e) => setName(e.target.value)}
          placeholder="你的昵称"
        />
      </div>

      <button
        type="button"
        onClick={save}
        disabled={saving || !dirty}
        className="me-primary-btn flex w-full disabled:cursor-not-allowed disabled:opacity-45"
      >
        {saving ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Save size={16} />
        )}
        {saving ? "保存中…" : dirty ? "保存修改" : "已是最新"}
      </button>
    </section>
  );
}
