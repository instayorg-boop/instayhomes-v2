// Compose and send the one launch SMS to the launch sign-up list. Owners and managers only.
// Flow: write the message, check the recipient count, send a test to one number, then send to all.
// Every rule that decides who gets a message is enforced again in the send-launch-sms Edge Function.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { buttonCls, inputCls, noteCls, Panel, textareaCls } from "@/components/admin-ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { previewLaunchSmsFn, sendLaunchSmsFn, testLaunchSmsFn } from "@/lib/db/launch-sms";
import {
  LAUNCH_SMS_MAX,
  smsSegments,
  SUGGESTED_LAUNCH_SMS,
  textableNumber,
} from "@/lib/launch-sms";

const previewKey = ["admin", "launch-sms", "preview"] as const;

export function LaunchSmsComposer() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState(SUGGESTED_LAUNCH_SMS);
  const [testPhone, setTestPhone] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const preview = useQuery({
    queryKey: previewKey,
    queryFn: async () => {
      const result = await previewLaunchSmsFn();
      if (!result.ok) throw new Error(result.error);
      return result;
    },
    staleTime: 10_000,
  });

  const trimmed = message.trim();
  const { segments, unicode } = smsSegments(trimmed);
  const messageOk = trimmed.length >= 1 && trimmed.length <= LAUNCH_SMS_MAX;
  const testNumber = textableNumber(testPhone);
  const config = preview.data?.config;
  const ready = Boolean(config && (config.configured || config.devMode));
  const pending = preview.data?.pending ?? 0;

  const test = useMutation({
    mutationFn: () => testLaunchSmsFn({ data: { message: trimmed, phone: testNumber ?? "" } }),
    onSuccess: (result) =>
      setNotice(
        result.ok
          ? {
              tone: "ok",
              text: result.dev
                ? "Dev mode is on, so the test was logged but not sent."
                : `Test sent to ${testNumber}.`,
            }
          : { tone: "error", text: result.error },
      ),
    onError: (error) => setNotice({ tone: "error", text: error.message }),
  });

  const send = useMutation({
    mutationFn: () => sendLaunchSmsFn({ data: { message: trimmed, expectedCount: pending } }),
    onSuccess: (result) => {
      setNotice(
        result.ok
          ? {
              tone: result.failed ? "error" : "ok",
              text:
                `${result.sent} sent, ${result.failed} failed, ${result.skipped} skipped` +
                (result.dev ? `, ${result.dev} logged in dev mode` : "") +
                (result.remaining ? `. ${result.remaining} still waiting: send again.` : "."),
            }
          : { tone: "error", text: result.error },
      );
      void queryClient.invalidateQueries({ queryKey: previewKey });
    },
    onError: (error) => setNotice({ tone: "error", text: error.message }),
  });

  const busy = test.isPending || send.isPending;

  return (
    <Panel
      title="Text the launch list"
      description="One SMS per number, ever. People signed up for a single message when browsing opens."
      className="mb-4"
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="launch-sms-message" className="mb-1 block text-[13px] font-medium">
            Message
          </label>
          <textarea
            id="launch-sms-message"
            className={textareaCls}
            value={message}
            maxLength={LAUNCH_SMS_MAX}
            onChange={(e) => setMessage(e.target.value)}
          />
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {trimmed.length}/{LAUNCH_SMS_MAX} characters, {segments} SMS per person
            {unicode
              ? " (a special character makes this cost more: avoid emoji and curly quotes)"
              : ""}
          </p>
        </div>

        {preview.isPending ? (
          <p className={noteCls} role="status">
            Counting recipients…
          </p>
        ) : preview.isError ? (
          <p className={noteCls} role="alert">
            We couldn’t check the list: {preview.error.message}
          </p>
        ) : (
          <div className={noteCls}>
            <p>
              <strong className="text-foreground">{pending}</strong> numbers will get this message
              {preview.data.otherCountry
                ? `, including ${preview.data.otherCountry} outside Zambia (these can cost more per SMS)`
                : ""}
              .
              {preview.data.alreadySent
                ? ` ${preview.data.alreadySent} already got the launch SMS.`
                : ""}
              {preview.data.invalid
                ? ` ${preview.data.invalid} can’t receive an SMS and are left out.`
                : ""}
            </p>
            {!ready && (
              <p className="mt-1 text-destructive">
                SMS isn’t set up yet: add the Africa’s Talking secrets in Supabase first.
              </p>
            )}
            {config?.devMode && <p className="mt-1">Dev mode is on: nothing will reach a phone.</p>}
            {config && config.configured && config.sandbox && !config.devMode && (
              <p className="mt-1">
                Sandbox account: messages go to the simulator, not real phones.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-48 flex-1">
            <label htmlFor="launch-sms-test" className="mb-1 block text-[13px] font-medium">
              Send a test first
            </label>
            <input
              id="launch-sms-test"
              className={inputCls}
              inputMode="tel"
              placeholder="0977 123 456 or +27…"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
            />
          </div>
          <button
            type="button"
            className={buttonCls("outline")}
            disabled={!messageOk || !testNumber || !ready || busy}
            onClick={() => {
              setNotice(null);
              test.mutate();
            }}
          >
            {test.isPending ? "Sending test…" : "Send test"}
          </button>
          <button
            type="button"
            className={buttonCls("primary")}
            disabled={!messageOk || !ready || pending === 0 || busy}
            onClick={() => setConfirming(true)}
          >
            {send.isPending ? "Sending…" : `Send to ${pending}`}
          </button>
        </div>

        {notice && (
          <p
            className={notice.tone === "error" ? "text-sm text-destructive" : "text-sm"}
            role={notice.tone === "error" ? "alert" : "status"}
          >
            {notice.text}
          </p>
        )}
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Text {pending} students?</AlertDialogTitle>
            <AlertDialogDescription>
              This sends the message below to {pending} numbers and can’t be undone. Each number
              only ever gets one launch SMS.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <p className="whitespace-pre-wrap rounded-lg bg-subtle px-3 py-2 text-sm">{trimmed}</p>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setNotice(null);
                send.mutate();
              }}
            >
              Send to {pending}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}
