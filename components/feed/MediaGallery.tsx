"use client";

import { useState } from "react";
import VideoPlayer from "./VideoPlayer";
import ImageViewer from "./ImageViewer";

// 媒体渲染: 朋友圈式九宫格图片(可点击放大) + 视频
export default function MediaGallery({ media }: { media: any[] }) {
  const images = media.filter((m) => m.type === "image");
  const videos = media.filter((m) => m.type === "video");
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // 朋友圈九宫格列数: 1 张单图 / 2 或 4 张两列 / 其余三列
  const n = images.length;
  const cols = n === 1 ? 1 : n === 2 || n === 4 ? 2 : 3;

  const imageList = images.map((m) => ({ id: m.id, url: m.url }));

  return (
    <div className="feed-media mt-3 space-y-2">
      {n > 0 && (
        <div
          className="grid gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            ...(n === 1 ? { maxWidth: "72%" } : {}),
          }}
        >
          {images.map((m, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={m.id}
              src={m.thumbUrl || m.url}
              alt=""
              onClick={() => setViewerIndex(i)}
              className={`w-full cursor-pointer rounded-lg object-cover transition hover:opacity-90 ${
                n === 1 ? "aspect-[4/3]" : "aspect-square"
              }`}
            />
          ))}
        </div>
      )}

      {videos.map((m) => (
        <VideoPlayer key={m.id} src={m.url} poster={m.thumbUrl} />
      ))}

      {viewerIndex !== null && (
        <ImageViewer
          images={imageList}
          index={viewerIndex}
          onClose={() => setViewerIndex(null)}
        />
      )}
    </div>
  );
}
