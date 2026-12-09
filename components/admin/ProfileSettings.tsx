"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Upload, Save, Trash2, Check, AlertTriangle, Image as ImageIcon, Video } from "lucide-react";

interface Props {
  profile: {
    nickname: string;
    slogan: string;
    avatar: string | null;
    coverType: string;
    coverUrl: string | null;
    coverThumbUrl: string | null;
  };
}

// 个人信息设置: 头像 / 昵称 / 签名 / 封面背景(图片或视频)
export default function ProfileSettings({ profile }: Props) {
  const router = useRouter();
  const avatarRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);

  const [nickname, setNickname] = useState(profile.nickname || "此刻");
  const [slogan, setSlogan] = useState(profile.slogan || "记录生活的每一刻");
  const [avatar, setAvatar] = useState<string | null>(profile.avatar);
  const [coverType, setCoverType] = useState(profile.coverType || "none");
  const [coverUrl, setCoverUrl] = useState<string | null>(profile.coverUrl);
  const [coverThumbUrl, setCoverThumbUrl] = useState<string | null>(
    profile.coverThumbUrl
  );

  const [uploading, setUploading] = useState<"avatar" | "cover" | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<
    { kind: "success" | "error"; message: string } | null
  >(null);

  async function upload(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error(d.error || "上传失败");
    }
    return res.json();
  }

  async function onAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading("avatar");
    setError("");
    try {
      const d = await upload(f);
      if (d.type !== "image") throw new Error("头像请选择图片文件");
      setAvatar(d.url);
    } catch (err: any) {
      setError(err.message || "上传出错");
    } finally {
      setUploading(null);
      e.target.value = "";
    }
  }

  async function onCover(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setUploading("cover");
    setError("");
    try {
      const d = await upload(f);
      if (d.type === "image") {
        setCoverType("image");
        setCoverUrl(d.url);
        setCoverThumbUrl(d.thumbUrl || d.url);
      } else if (d.type === "video") {
        setCoverType("video");
        setCoverUrl(d.url);
        setCoverThumbUrl(null);
      } else {
        throw new Error("封面请选择图片或视频");
      }
    } catch (err: any) {
      setError(err.message || "上传出错");
    } finally {
      setUploading(null);
      e.target.value = "";
    }
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/site", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nickname,
          slogan,
          avatar,
          coverType,
          coverUrl,
          coverThumbUrl,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "保存失败");
      }
      setDialog({
        kind: "success",
        message: "个人信息已保存，访客刷新公开站点后即可看到新的头像、昵称与封面。",
      });
      router.refresh();
    } catch (err: any) {
      setDialog({ kind: "error", message: err.message || "保存出错" });
    } finally {
      setSaving(false);
    }
  }

  function clearCover() {
    setCoverType("none");
    setCoverUrl(null);
    setCoverThumbUrl(null);
  }

  const letter = (nickname || "此").slice(0, 1).toUpperCase();

  return (
    <div className="space-y-5">
      {error && (
        <p className="rounded-2xl bg-red-500/10 px-4 py-2 text-sm text-red-400">
          {error}
        </p>
      )}

      {/* 头像 */}
      <div className="dash-card p-5">
        <p className="mb-3 text-sm font-semibold text-[var(--muted)]">头像</p>
        <div className="flex items-center gap-4">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatar}
              alt=""
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-2xl font-bold text-white">
              {letter}
            </div>
          )}
          <button
            type="button"
            onClick={() => avatarRef.current?.click()}
            disabled={uploading === "avatar"}
            className="dash-btn inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 py-2 text-sm text-[var(--brand)] disabled:opacity-50"
          >
            <Upload size={15} />
            {uploading === "avatar" ? "上传中…" : avatar ? "更换头像" : "上传头像"}
          </button>
          {avatar && (
            <button
              type="button"
              onClick={() => setAvatar(null)}
              className="text-sm text-[var(--muted)] hover:text-red-400"
            >
              移除
            </button>
          )}
          <input
            ref={avatarRef}
            type="file"
            accept="image/*"
            onChange={onAvatar}
            className="hidden"
          />
        </div>
      </div>

      {/* 昵称 */}
      <div className="dash-card p-5">
        <p className="mb-3 text-sm font-semibold text-[var(--muted)]">昵称</p>
        <input
          className="dash-input w-full px-4 py-2.5 text-[15px]"
          value={nickname}
          maxLength={30}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="主人昵称"
        />
      </div>

      {/* 签名 */}
      <div className="dash-card p-5">
        <p className="mb-3 text-sm font-semibold text-[var(--muted)]">
          签名
        </p>
        <input
          className="dash-input w-full px-4 py-2.5 text-[15px]"
          value={slogan}
          maxLength={60}
          onChange={(e) => setSlogan(e.target.value)}
          placeholder="记录生活的每一刻"
        />
        <p className="mt-2 text-xs text-[var(--muted)]">
          显示在首页昵称下方，留空则使用默认「记录生活的每一刻」。
        </p>
      </div>

      {/* 封面背景 */}
      <div className="dash-card p-5">
        <p className="mb-3 text-sm font-semibold text-[var(--muted)]">
          封面背景（图片或视频）
        </p>

        {/* 预览 */}
        <div className="relative mb-4 h-40 w-full overflow-hidden rounded-2xl">
          {coverType === "image" && coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={coverUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : coverType === "video" && coverUrl ? (
            <video
              src={coverUrl}
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="feed-hero h-full w-full" />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => coverRef.current?.click()}
            disabled={uploading === "cover"}
            className="dash-btn inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-4 py-2 text-sm text-[var(--brand)] disabled:opacity-50"
          >
            <Upload size={15} />
            {uploading === "cover" ? "上传中…" : "上传背景"}
          </button>
          <span className="text-xs text-[var(--muted)]">
            支持图片 / 视频
          </span>
          {coverType !== "none" && (
            <button
              type="button"
              onClick={clearCover}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm text-[var(--muted)] hover:text-red-400"
            >
              <Trash2 size={15} /> 恢复默认背景
            </button>
          )}
          <input
            ref={coverRef}
            type="file"
            accept="image/*,video/*"
            onChange={onCover}
            className="hidden"
          />
        </div>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-[var(--muted)]">
          {coverType === "image" && <ImageIcon size={14} />}
          {coverType === "video" && <Video size={14} />}
          {coverType === "none"
            ? "当前使用默认渐变背景"
            : `当前为${coverType === "image" ? "图片" : "视频"}背景`}
        </div>
      </div>

      {/* 保存 */}
      <button
        type="button"
        onClick={save}
        disabled={saving}
        className="dash-btn dash-btn-primary flex w-full items-center justify-center gap-2 py-3 text-[15px] font-semibold disabled:opacity-50"
      >
        <Save size={17} />
        {saving ? "保存中…" : "保存设置"}
      </button>

      {/* 保存结果弹窗 */}
      {dialog && <ResultDialog dialog={dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}

/* ---------- 结果弹窗 ---------- */

function ResultDialog({
  dialog,
  onClose,
}: {
  dialog: { kind: "success" | "error"; message: string };
  onClose: () => void;
}) {
  const isSuccess = dialog.kind === "success";

  // 锁定背景滚动
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ESC 关闭
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* 背景 */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-sm animate-[fadeIn_0.15s_ease]"
        onClick={onClose}
      />
      {/* 弹窗主体 */}
      <div className="admin-panel relative w-full max-w-sm space-y-4 p-6 animate-[modalIn_0.2s_ease]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full ${
              isSuccess
                ? "bg-emerald-500/15 text-emerald-500"
                : "bg-red-500/15 text-red-500"
            }`}
          >
            {isSuccess ? <Check size={24} /> : <AlertTriangle size={24} />}
          </div>
          <h3 className="text-[15px] font-semibold text-[var(--text)]">
            {isSuccess ? "设置保存成功" : "设置保存失败"}
          </h3>
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            {dialog.message}
          </p>
        </div>
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--brand)] px-6 py-2 text-xs font-medium text-white shadow-sm transition hover:brightness-110"
          >
            好的
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
