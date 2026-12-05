"use client";

import { useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { usePhotoUrl } from "@/hooks/usePhotoUrl";
import { loadSupabase } from "@/lib/supabase/lazy";
import { reportPublicNote } from "@/lib/visits/remote-store";
import { formatVisitDate } from "@/lib/date";
import type { PublicVisitNote } from "@/lib/visits/remote-store";

/** One public note: Google-Maps-review style — avatar, name, date, text, optional photo. */
export function PublicNoteRow({
  note,
  officeId,
}: {
  note: PublicVisitNote;
  officeId: number;
}) {
  const photoUrl = usePhotoUrl(note.photoPath);
  const { user, openSignIn } = useAuth();
  const [report, setReport] = useState<"idle" | "asking" | "sent" | "failed">(
    "idle"
  );
  const isOwn = user?.id === note.userId;

  async function sendReport() {
    try {
      const supabase = await loadSupabase();
      await reportPublicNote(supabase, officeId, note.userId);
      setReport("sent");
    } catch {
      setReport("failed");
    }
  }

  const name = note.author?.fullName?.trim() || "A collector";
  const initial = name.charAt(0).toUpperCase();
  return (
    <div className="flex gap-3 border-b border-ink/[0.06] py-3.5 last:border-b-0">
      {note.author?.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed URL, not a static asset
        <img
          src={note.author.avatarUrl}
          alt=""
          className="size-9 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-postal-soft text-sm font-bold text-postal">
          {initial}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="truncate text-[13px] font-semibold">{name}</p>
          <p className="shrink-0 text-[12px] text-muted">
            {formatVisitDate(note.visitedAt)}
          </p>
        </div>
        <p className="mt-1 whitespace-pre-line text-sm leading-[21px]">
          {note.note}
        </p>
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed URL, not a static asset
          <img
            src={photoUrl}
            alt=""
            className="mt-2 h-32 w-full rounded-xl object-cover"
          />
        ) : null}
        {isOwn ? null : report === "sent" ? (
          <p className="mt-2 text-[12px] text-muted">
            Thanks. We will review this note and it is hidden for you now.
          </p>
        ) : report === "asking" || report === "failed" ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
            <span className="text-muted">
              {report === "failed"
                ? "Could not send. Try again?"
                : "Report this note as inappropriate?"}
            </span>
            <button
              type="button"
              onClick={sendReport}
              className="min-h-11 font-semibold text-postal"
            >
              Report
            </button>
            <button
              type="button"
              onClick={() => setReport("idle")}
              className="min-h-11 text-muted"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => (user ? setReport("asking") : openSignIn("manual"))}
            className="mt-1 min-h-11 text-[12px] text-muted underline"
          >
            Report
          </button>
        )}
      </div>
    </div>
  );
}
