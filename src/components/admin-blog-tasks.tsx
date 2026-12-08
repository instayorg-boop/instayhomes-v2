// Task windows for a blog post: publish, unpublish and delete. Wide on desktop with the post's card
// on the left and the decision on the right; a bottom drawer on phones.
import { Eye, EyeOff, FileText, Trash2 } from "@/components/admin-icons";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  dangerButton,
  primaryButton,
  ResponsiveModal,
  secondaryButton,
  softField,
} from "@/components/admin-overlay";
import { Label } from "@/components/admin-users-kit";
import { RoundIcon } from "@/components/admin-reports-kit";
import {
  deletePost,
  postBySlug,
  readingMinutes,
  setPostStatus,
  usePosts,
  wordCount,
  type AdminPost,
} from "@/components/admin-blog-store";
import { cn } from "@/lib/utils";

export type PostTask = { kind: "publish" | "unpublish" | "delete"; slug: string };

export function PostTasks({
  task,
  onClose,
  onDone,
}: {
  task: PostTask | null;
  onClose: () => void;
  onDone?: (t: PostTask) => void;
}) {
  const posts = usePosts();
  const [last, setLast] = useState<PostTask | null>(task);
  const [opened, setOpened] = useState(0);
  if (task && task !== last) {
    setLast(task);
    setOpened((n) => n + 1);
  }
  const t = task ?? last;
  const post = t ? postBySlug(posts, t.slug) : null;
  if (!t || !post) return null;
  return (
    <PostModal
      key={opened}
      task={t}
      post={post}
      open={task !== null}
      onClose={onClose}
      onDone={onDone}
    />
  );
}

/** The post as it shows on the blog's cards. */
export function PostCardPreview({
  post,
}: {
  post: Pick<AdminPost, "title" | "dek" | "category" | "image" | "body">;
}) {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card">
      {post.image ? (
        <img src={post.image} alt="" className="aspect-[16/9] w-full object-cover" />
      ) : (
        <div className="flex aspect-[16/9] w-full items-center justify-center bg-muted text-muted-foreground">
          <FileText className="size-6" aria-hidden />
        </div>
      )}
      <div className="p-4">
        <p className="text-xs font-semibold text-muted-foreground">
          {post.category} · {readingMinutes(post.body)} min read
        </p>
        <p className="mt-1 font-semibold leading-snug">{post.title || "Untitled"}</p>
        {post.dek && (
          <p className="mt-1 line-clamp-2 text-pretty text-sm text-muted-foreground">{post.dek}</p>
        )}
      </div>
    </div>
  );
}

function PostModal({
  task,
  post,
  open,
  onClose,
  onDone,
}: {
  task: PostTask;
  post: AdminPost;
  open: boolean;
  onClose: () => void;
  onDone?: ((t: PostTask) => void) | undefined;
}) {
  const [reason, setReason] = useState("");
  const id = useId();
  const copy = {
    publish: {
      title: "Publish this post?",
      icon: Eye,
      tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
      button: "Publish",
      desc: "It goes on the blog for everyone to read, with this card.",
      points: [
        "Shows on /blog straight away",
        "Students can share the link",
        "You can unpublish it any time",
      ],
    },
    unpublish: {
      title: "Unpublish this post?",
      icon: EyeOff,
      tone: "bg-muted text-foreground/70",
      button: "Unpublish",
      desc: "It goes back to being a draft. Nothing is deleted.",
      points: [
        "Taken off the blog straight away",
        "Links to it stop working",
        "Publish it again whenever you like",
      ],
    },
    delete: {
      title: "Delete this post?",
      icon: Trash2,
      tone: "bg-destructive/10 text-destructive",
      button: "Delete post",
      desc: "This can't be undone. If you might want it later, unpublish it instead.",
      points:
        post.status === "published"
          ? ["Taken off the blog straight away", "The text and settings are gone for good"]
          : ["The draft is gone for good"],
    },
  }[task.kind];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const why = reason.trim() || null;
    if (task.kind === "delete") {
      deletePost(post.slug, why);
      toast.success(`Deleted “${post.title}”`);
    } else {
      setPostStatus(post.slug, task.kind === "publish" ? "published" : "draft", why);
      toast.success(task.kind === "publish" ? "Published" : "Unpublished, now a draft");
    }
    onDone?.(task);
    onClose();
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      icon={<RoundIcon icon={copy.icon} tone={copy.tone} />}
      title={copy.title}
      description={copy.desc}
      footer={
        <>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Cancel
          </button>
          <button
            type="submit"
            form={`${id}-form`}
            className={task.kind === "delete" ? dangerButton : primaryButton}
          >
            {copy.button}
          </button>
        </>
      }
    >
      <form id={`${id}-form`} onSubmit={submit} className="grid gap-6 md:grid-cols-2 md:gap-8">
        <div className="max-md:hidden">
          <PostCardPreview post={post} />
        </div>
        <div className="space-y-5">
          <p className="font-semibold md:hidden">{post.title}</p>
          <ul className="space-y-2 text-sm">
            {copy.points.map((p) => (
              <li key={p} className="flex gap-2.5">
                <span aria-hidden className="mt-2 h-px w-3 shrink-0 bg-foreground/40" />
                {p}
              </li>
            ))}
          </ul>
          {task.kind === "publish" && (
            <dl className="space-y-2 rounded-2xl bg-muted/60 px-4 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Category</dt>
                <dd>{post.category}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Length</dt>
                <dd>
                  {wordCount(post.body)} words · {readingMinutes(post.body)} min read
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="shrink-0 text-muted-foreground">Address</dt>
                <dd className="min-w-0 truncate">/blog/{post.slug}</dd>
              </div>
            </dl>
          )}
          {task.kind !== "publish" && (
            <div>
              <Label htmlFor={`${id}-reason`} hint="Optional · goes in the log">
                Reason
              </Label>
              <textarea
                id={`${id}-reason`}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  task.kind === "delete"
                    ? "e.g. Written twice by mistake"
                    : "e.g. Prices in it are out of date"
                }
                className={cn(softField, "resize-none")}
              />
            </div>
          )}
        </div>
      </form>
    </ResponsiveModal>
  );
}
