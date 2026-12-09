#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os, zipfile, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "moments-v0.1.2-deploy.zip")

# 需要完全跳过的目录名
SKIP_DIRS = {".git", "node_modules", ".next", ".workbuddy", "__pycache__"}
# 需要跳过的文件
SKIP_FILES = {".env", "tsconfig.tsbuildinfo", "moments-v0.1.0-deploy.zip",
              "moments-v0.1.1-deploy.zip", "moments-v0.1.2-deploy.zip", ".DS_Store"}

def rel_ok(path):
    base = os.path.basename(path)
    return base not in SKIP_FILES

count = 0
size = 0
with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED) as z:
    for dirpath, dirnames, filenames in os.walk(ROOT):
        # 过滤目录
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for fn in filenames:
            fp = os.path.join(dirpath, fn)
            if not rel_ok(fp):
                continue
            rel = os.path.relpath(fp, ROOT)
            if rel.startswith(".git"):
                continue
            z.write(fp, rel)
            count += 1
            size += os.path.getsize(fp)

print(f"已打包 {count} 个文件, 总大小 {size/1024:.1f} KB")
print(f"输出: {OUT}")
