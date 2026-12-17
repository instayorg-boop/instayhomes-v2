import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmailSignIn } from "@/components/email-sign-in";
import { resendSignupCode, signUp, verifySignupCode } from "@/lib/auth";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: React.PropsWithChildren<{ to: string }>) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@posthog/react", () => ({ usePostHog: () => ({ capture: vi.fn() }) }));
vi.mock("@/lib/auth", () => ({
  logIn: vi.fn(),
  resendSignupCode: vi.fn(),
  signUp: vi.fn(),
  verifySignupCode: vi.fn(),
}));

describe("EmailSignIn email verification", () => {
  const onSignedIn = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(signUp).mockResolvedValue({ error: null, needsEmailVerification: true });
    vi.mocked(resendSignupCode).mockResolvedValue({ error: null });
    vi.mocked(verifySignupCode).mockResolvedValue({ error: null });
  });

  it.each(["signup", "login"] as const)(
    "explains returning users need a new account in %s mode",
    (initialMode) => {
      render(
        <EmailSignIn
          initialMode={initialMode}
          heading={(title, description) => (
            <>
              <h1>{title}</h1>
              <p>{description}</p>
            </>
          )}
        />,
      );

      expect(screen.getByRole("note")).toHaveTextContent(
        "We’ve moved to a new system, so old accounts weren’t carried over.",
      );
      expect(screen.getByRole("note")).toHaveTextContent(
        initialMode === "signup"
          ? "Please create a new account, even if you signed up before."
          : "Choose Sign up below to create a new account.",
      );
    },
  );

  it("requires the signup code, supports resend, and signs in after verification", async () => {
    render(
      <EmailSignIn
        heading={(title, description) => (
          <>
            <h1>{title}</h1>
            <p>{description}</p>
          </>
        )}
        onSignedIn={onSignedIn}
      />,
    );

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Amina Banda" } });
    fireEvent.change(screen.getByLabelText("WhatsApp number"), {
      target: { value: "097 123 4567" },
    });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "amina@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    await screen.findByText("Check your email");
    expect(signUp).toHaveBeenCalledWith(
      "Amina Banda",
      "amina@example.com",
      "password123",
      "+260971234567",
    );
    expect(onSignedIn).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Resend code" }));
    await waitFor(() => expect(resendSignupCode).toHaveBeenCalledWith("amina@example.com"));
    expect(screen.getByRole("status")).toHaveTextContent("A new verification code has been sent.");

    fireEvent.change(screen.getByLabelText("6-digit verification code"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Verify email" }));

    await waitFor(() =>
      expect(verifySignupCode).toHaveBeenCalledWith("amina@example.com", "123456"),
    );
    await waitFor(() => expect(onSignedIn).toHaveBeenCalledOnce());
  });

  it("explains that the email is already in use when signup is obfuscated", async () => {
    vi.mocked(signUp).mockResolvedValue({
      error: "Email already registered.",
      needsEmailVerification: false,
    });

    render(
      <EmailSignIn
        heading={(title, description) => (
          <>
            <h1>{title}</h1>
            <p>{description}</p>
          </>
        )}
      />,
    );

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Amina Banda" } });
    fireEvent.change(screen.getByLabelText("WhatsApp number"), { target: { value: "0971234567" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "amina@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "An account with that email already exists. Log in instead, or use a different email.",
    );
    expect(screen.getByText("Email already in use")).toBeInTheDocument();
  });

  it("asks for a valid WhatsApp number before creating the account", async () => {
    render(<EmailSignIn heading={(title) => <h1>{title}</h1>} />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Amina Banda" } });
    fireEvent.change(screen.getByLabelText("WhatsApp number"), { target: { value: "123" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "amina@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.submit(screen.getByRole("button", { name: "Sign up" }).closest("form")!);

    expect(await screen.findByText(/Enter a WhatsApp number like/)).toBeInTheDocument();
    expect(signUp).not.toHaveBeenCalled();
  });

  it("keeps another country's number when it starts with +", async () => {
    render(<EmailSignIn heading={(title) => <h1>{title}</h1>} />);

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Ada Obi" } });
    fireEvent.change(screen.getByLabelText("WhatsApp number"), {
      target: { value: "+234 803 123 4567" },
    });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ada@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign up" }));

    await screen.findByText("Check your email");
    expect(signUp).toHaveBeenCalledWith(
      "Ada Obi",
      "ada@example.com",
      "password123",
      "+2348031234567",
    );
  });
});
