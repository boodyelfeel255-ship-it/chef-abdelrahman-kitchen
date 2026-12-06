'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { PostRecord } from '@/lib/types';

export default function BlogDetailClient({ initialPost }: { initialPost: PostRecord }) {
  const [post, setPost] = useState(initialPost);
  const isOwner = post.author_role === 'owner';

  async function toggleLike() {
    const res = await fetch(`/api/posts/${post.id}/like`, { method: 'POST' });
    if (!res.ok) return;
    const data = await res.json();
    setPost((prev) => ({ ...prev, likes_count: data.likes_count, liked_by_me: data.liked }));
  }

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-md sm:px-gutter-xl py-gutter-xl pb-24 flex flex-col gap-gutter-lg">
      <Link
        href="/#feed"
        className="inline-flex items-center gap-gutter-xs text-on-surface-variant hover:text-on-surface font-label text-label-md self-start"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          arrow_forward
        </span>
        <span>العودة لمدونة الشيف</span>
      </Link>

      <article className="p-gutter-lg sm:p-gutter-xl rounded-xl bg-surface-container border border-outline-variant flex flex-col gap-gutter-lg">
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center font-headline text-title-lg ${
                isOwner ? 'bg-primary-container text-on-primary-container' : 'bg-secondary-container text-on-secondary-container'
              }`}
            >
              {post.author_name.slice(0, 1)}
            </div>
            <div>
              <h2 className="font-title text-title-md text-on-surface">{post.author_name}</h2>
              <p className="font-body text-label-md text-on-surface-variant">
                {post.created_at} • {post.category}
              </p>
            </div>
          </div>

          <span
            className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${
              isOwner ? 'bg-primary-container text-on-primary-container' : 'bg-secondary-container text-on-secondary-container'
            }`}
          >
            {isOwner ? 'Owner (المالك)' : 'Moderator (مشرف)'}
          </span>
        </header>

        <h1 className="font-headline text-headline-md sm:text-headline-lg text-on-surface">{post.title}</h1>

        {post.image_url && (
          <div className="rounded-lg overflow-hidden border border-outline-variant">
            <img src={post.image_url} alt={post.title} className="w-full h-64 sm:h-80 object-cover" />
          </div>
        )}

        <div className="flex flex-col gap-gutter-md font-body text-body-lg text-on-surface-variant leading-relaxed whitespace-pre-line">
          {post.content}
        </div>

        <footer className="flex items-center justify-between pt-gutter-md border-t border-outline-variant">
          <button
            type="button"
            onClick={toggleLike}
            className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-surface-container-low border transition-colors ${
              post.liked_by_me
                ? 'text-secondary border-secondary'
                : 'text-on-surface-variant border-outline-variant hover:text-on-surface'
            }`}
          >
            <span
              className="material-symbols-outlined text-title-md"
              style={{ fontVariationSettings: post.liked_by_me ? "'FILL' 1" : "'FILL' 0" }}
              aria-hidden="true"
            >
              favorite
            </span>
            <span className="font-label text-label-lg tabular-nums">{post.likes_count} إعجاب</span>
          </button>

          <span className="font-label text-label-md text-on-surface-variant tabular-nums">
            {post.views_count.toLocaleString('ar-EG')} قراءة
          </span>
        </footer>
      </article>
    </main>
  );
}
