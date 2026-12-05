import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalList,
  LegalPage,
  LegalSection,
} from "@/components/legal/LegalPage";
import { CONTACT_EMAIL, LEGAL_LAST_UPDATED } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What Philatrail collects, why, how long it is kept, and how to delete your account and data.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated={LEGAL_LAST_UPDATED}>
      <p>
        Philatrail helps you find post offices on the map and keep a record of
        the ones you have visited. This page explains what we keep about you and
        why, in plain words.
      </p>

      <LegalSection heading="What we collect">
        <LegalList
          items={[
            <>
              <strong>Your account.</strong> If you sign in, we receive your
              email address and, with Google, your name and profile photo.
            </>,
            <>
              <strong>Your passport.</strong> The post offices you mark as
              visited, the date, and any note or stamp photo you choose to add.
            </>,
            <>
              <strong>How the site and app are used.</strong> We use Google
              Analytics to count visits and see which parts are used: the pages
              you open, your device and browser type, roughly where you are
              (city level), and a few actions such as finishing the tour or
              collecting a stamp. We do not send your name, email address, notes
              or photos to Google Analytics.
            </>,
            <>
              <strong>On your own device.</strong> Stamps you collect before
              signing in, and your &quot;planned&quot; list, are kept in your
              browser&apos;s storage. Signing in moves your stamps to your
              account. Your planned list stays on this device only.
            </>,
          ]}
        />
        <p>
          Your location is used only when you tap &quot;Near me&quot;. It is
          worked out on your device to sort the list and is not sent to us or
          stored. If you switch on nearby stamp alerts in the Android app, the
          app also checks your location in the background, on your device only,
          to tell you when a post office is close. That is optional, you can
          switch it off in your phone&apos;s settings, and the location is never
          sent to us.
        </p>
      </LegalSection>

      <LegalSection heading="How we use it">
        <p>
          To show your passport on any device, keep your notes and photos safe,
          and let you pick up where you left off. We do not sell your
          information and we do not show ads.
        </p>
      </LegalSection>

      <LegalSection heading="Who can see it">
        <LegalList
          items={[
            "Your notes and photos are private by default. Only you can see them.",
            "If you choose Public on a visit, its note, photo, visit date, your display name and your profile photo can be shown to other people, including people who are not signed in. Make the visit private again, or delete it, and it disappears.",
            "The person who runs this service can see account details and passport data in the database in order to keep it working.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Reporting public notes">
        <p>
          Every public note has a Report button. When you report a note, it is
          hidden from you straight away, and we record who reported which note.
          A note that three different people report is hidden from everyone
          until we have looked at it. We may remove notes or photos that break
          our terms, and close accounts that keep posting them. To report
          something else, or to ask us to remove a note, email{" "}
          <a
            className="font-semibold text-focus underline"
            href={`mailto:${CONTACT_EMAIL}`}
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Services we rely on">
        <LegalList
          items={[
            "Supabase stores accounts, visits, notes and photos.",
            "Vercel hosts the website.",
            "Google handles sign-in when you choose Continue with Google.",
            "Google Analytics measures how the website and app are used, so we can improve them.",
            "OpenStreetMap supplies the map pictures, so it sees that your browser asked for a map area.",
            "Google Maps opens only if you tap Directions.",
          ]}
        />
      </LegalSection>

      <LegalSection heading="Cookies and browser storage">
        <p>
          We use cookies to keep you signed in, and browser storage for your
          guest stamps and planned list. Google Analytics sets cookies so it can
          tell visits apart and count them. We do not use advertising cookies.
          You can block analytics cookies in your browser settings or with a
          content blocker, and Philatrail will still work.
        </p>
      </LegalSection>

      <LegalSection heading="Keeping and deleting your data">
        <p>
          Your information stays until you remove it. You can delete any visit,
          with its note and photo, at any time from your passport. To delete
          your whole account and everything in it, open the Account page and
          choose Delete my account. It removes your stamps, notes and photos
          straight away. You can also email us and we will do it for you. The
          steps are also set out on one page:{" "}
          <Link
            className="font-semibold text-focus underline"
            href="/delete-account"
          >
            how to delete your account
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Changes and contact">
        <p>
          If this policy changes, we will update the date at the top. Questions
          or requests about your data:{" "}
          <a
            className="font-semibold text-focus underline"
            href={`mailto:${CONTACT_EMAIL}`}
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
