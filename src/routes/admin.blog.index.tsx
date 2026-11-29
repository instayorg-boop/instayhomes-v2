import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Plus } from "lucide-react";
import {
  ActionButton, adminHead, CellStack, focusRing, PageHeader, StatusPill, TableCard, TableEmpty, Td, Th, THead, Tr,
} from "@/components/admin-ui";
import { cn } from "@/lib/utils";
import { adminPosts } from "@/lib/admin-sample";
import { formatGuideDate } from "@/lib/guides-content";

export const Route = createFileRoute("/admin/blog/")({
  head: () => adminHead("Blog posts", "Write and publish guides for tenants."),
  component: Posts,
});

function Posts() {
  const newPost = (
    <ActionButton asChild>
      <Link to="/admin/blog/$slug" params={{ slug: "new" }}><Plus className="size-4" aria-hidden /> New post</Link>
    </ActionButton>
  );
  return (
    <>
      <PageHeader title="Blog posts" sub={`${adminPosts.length} posts`} action={newPost} />
      <TableCard label="Blog posts" minWidth={640}>
        <THead>
          <Th>Post</Th><Th>Category</Th><Th>Published</Th><Th>Status</Th>
        </THead>
        <tbody>
          {adminPosts.length === 0 && (
            <TableEmpty colSpan={4} icon={FileText} title="No posts yet" action={newPost}>Write a guide for tenants and publish it when it's ready.</TableEmpty>
          )}
          {adminPosts.map((p) => (
            <Tr key={p.slug}>
              <Td>
                <div className="flex min-w-0 items-center gap-3">
                  <img src={p.image} alt="" className="hidden h-10 w-14 shrink-0 rounded-md object-cover ring-1 ring-inset ring-foreground/10 sm:block" />
                  <CellStack
                    className="max-w-md"
                    primary={
                      <Link to="/admin/blog/$slug" params={{ slug: p.slug }} className={cn("rounded-sm hover:underline underline-offset-4", focusRing)} title={p.title}>{p.title}</Link>
                    }
                    secondary={p.dek}
                  />
                </div>
              </Td>
              <Td className="whitespace-nowrap">{p.category}</Td>
              <Td className="whitespace-nowrap tabular-nums text-muted-foreground">{formatGuideDate(p.published)}</Td>
              <Td><StatusPill status={p.status} /></Td>
            </Tr>
          ))}
        </tbody>
      </TableCard>
    </>
  );
}
