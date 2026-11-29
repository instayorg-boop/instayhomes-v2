import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ActionButton, adminHead, BackLink, DetailLayout, Field, fieldSelectCls, focusRing, PageHeader, Panel, StatusPill, Toolbar,
} from "@/components/admin-ui";
import { cn } from "@/lib/utils";
import { adminPosts } from "@/lib/admin-sample";
import { guideCategories } from "@/lib/guides-content";

export const Route = createFileRoute("/admin/blog/$slug")({
  head: () => adminHead("Edit post", "Write or edit a blog post."),
  component: EditPost,
});

function EditPost() {
  const { slug } = Route.useParams();
  const post = adminPosts.find((p) => p.slug === slug);
  const [title, setTitle] = useState(post?.title ?? "");
  const [dek, setDek] = useState(post?.dek ?? "");
  const [category, setCategory] = useState<string>(post?.category ?? guideCategories[0]!);
  const [body, setBody] = useState(post ? post.body.map((b) => ("text" in b ? (b.type === "h2" ? `## ${b.text}` : b.text) : b.items.map((i) => `- ${typeof i === "string" ? i : `${i.lead} ${i.text}`}`).join("\n"))).join("\n\n") : "");
  return (
    <>
      <PageHeader
        eyebrow={<BackLink to="/admin/blog">All posts</BackLink>}
        title={post ? "Edit post" : "New post"}
        meta={post && <StatusPill status={post.status} />}
        action={
          <Toolbar>
            <ActionButton variant="outline" onClick={() => toast("Saved as draft (demo)")}>Save draft</ActionButton>
            <ActionButton onClick={() => toast.success("Post published (demo)")}>Publish</ActionButton>
          </Toolbar>
        }
      />
      <DetailLayout
        aside={
          <>
            <Panel title="Cover image">
              {post && <img src={post.image} alt="" className="aspect-video w-full rounded-lg object-cover ring-1 ring-inset ring-foreground/10" />}
              <button
                type="button"
                onClick={() => toast("Image upload comes with Lovable Cloud")}
                className={cn(
                  "flex w-full items-center justify-center gap-2 rounded-lg border border-dashed py-4 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:bg-muted/60 hover:text-foreground",
                  post && "mt-3",
                  focusRing,
                )}
              >
                <ImagePlus className="size-4" aria-hidden /> {post ? "Change image" : "Add image"}
              </button>
            </Panel>
            <Panel title="Category">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={fieldSelectCls} aria-label="Category">
                {guideCategories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Panel>
          </>
        }
      >
        <Panel>
          <div className="space-y-4">
            <Field label="Title" id="post-title">
              <Input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="h-11 text-lg font-medium tracking-[-0.02em]" />
            </Field>
            <Field label="Summary" id="post-dek">
              <Textarea id="post-dek" value={dek} onChange={(e) => setDek(e.target.value)} rows={2} placeholder="One line on what the reader gets from this" />
            </Field>
            <Field label="Body" id="post-body" hint="Start a line with ## for a heading, - for a list.">
              <Textarea id="post-body" value={body} onChange={(e) => setBody(e.target.value)} rows={18} placeholder="Write here. Start a line with ## for a heading, - for a list." className="font-mono text-sm" />
            </Field>
          </div>
        </Panel>
      </DetailLayout>
    </>
  );
}
