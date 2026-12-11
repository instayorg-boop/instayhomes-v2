import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminDeleteConfirmation } from "@/components/admin-delete-confirmation";
import { deleteListing } from "@/lib/admin-listings";
import { requestAdminDeletionCode } from "@/lib/db/admin-deletion";

vi.mock("@/lib/admin-listings", () => ({ deleteListing: vi.fn() }));
vi.mock("@/lib/admin-landlords", () => ({ deleteLandlord: vi.fn() }));
vi.mock("@/lib/db/admin-deletion", () => ({ requestAdminDeletionCode: vi.fn() }));

describe("AdminDeleteConfirmation", () => {
  beforeEach(() => {
    vi.mocked(requestAdminDeletionCode).mockReset();
    vi.mocked(deleteListing).mockReset();
    vi.mocked(requestAdminDeletionCode).mockResolvedValue({
      challengeId: "c65027d7-7eb5-4c48-b52a-393f8f2f47d5",
      expiresAt: "2026-12-10T18:00:00.000Z",
      sentTo: "instayorg@gmail.com",
    });
    vi.mocked(deleteListing).mockResolvedValue(undefined);
  });

  it("requires the emailed code and exact DELETE phrase before deletion", async () => {
    render(
      <AdminDeleteConfirmation
        targetType="listing"
        targetId="listing-1"
        targetLabel="Test listing"
        open
        onOpenChange={vi.fn()}
        onDeleted={vi.fn()}
      />,
    );

    expect(screen.getByText(/R2 photos will not be deleted/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Email confirmation code" }));
    await waitFor(() => expect(requestAdminDeletionCode).toHaveBeenCalledOnce());

    const deleteButton = screen.getByRole("button", { name: "Delete permanently" });
    expect(deleteButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText("8-digit email code"), {
      target: { value: "12345678" },
    });
    fireEvent.change(screen.getByLabelText(/Type DELETE to continue/), {
      target: { value: "delete" },
    });
    expect(deleteButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Type DELETE to continue/), {
      target: { value: "DELETE" },
    });
    expect(deleteButton).toBeEnabled();
    expect(deleteListing).not.toHaveBeenCalled();

    fireEvent.click(deleteButton);
    await waitFor(() =>
      expect(deleteListing).toHaveBeenCalledWith(
        "listing-1",
        "c65027d7-7eb5-4c48-b52a-393f8f2f47d5",
        "12345678",
        "DELETE",
      ),
    );
  });
});
