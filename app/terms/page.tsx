import type { Metadata } from "next";
import Link from "next/link";
import { ContactLink, LegalPage } from "@/components/legal-page";
import { REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms",
  description: "The rules for using the Patchmade demo.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      updated="December 12, 2026"
      summary={
        <p>
          Patchmade is a free practice tool made for a class. Use made-up information only, don&apos;t try to break it
          for others, and don&apos;t rely on it for anything important.
        </p>
      }
    >
      <h2>The agreement</h2>
      <p>
        These terms cover the demo at patchmade.app. You accept them when you press &ldquo;Start the demo&rdquo; or sign
        in. If you don&apos;t agree, please don&apos;t use it. You must be at least 13. If you&apos;re under 18, a parent
        or guardian must agree to these terms for you.
      </p>

      <h2>What you get</h2>
      <p>
        A temporary workspace for trying out an email tool. <strong>It doesn&apos;t send email.</strong> Every campaign,
        delivery and report is simulated. Guest workspaces are deleted after 24 hours and can&apos;t be recovered.
      </p>

      <h2>What we ask of you</h2>
      <ul>
        <li>Don&apos;t enter real people&apos;s information, or anything secret or sensitive.</li>
        <li>Don&apos;t add content that is illegal, harassing or misleading, or that belongs to someone else.</li>
        <li>Don&apos;t pretend to be another person or organization, or use the demo to prepare spam or scams.</li>
        <li>Don&apos;t get around the bot check, overload the service or try to reach other people&apos;s workspaces.</li>
      </ul>
      <p>We may remove content or block access if these are broken.</p>

      <h2 id="security">If you find a security problem</h2>
      <p>
        Thank you. Please tell us privately at <ContactLink />, don&apos;t look at other people&apos;s data, and give us
        time to fix it.
      </p>

      <h2>Your content and ours</h2>
      <p>
        What you write stays yours. You let us store and show it only to run the demo for you. If something here copies
        your work without permission, write to <ContactLink /> with a link and we&apos;ll look into it. Patchmade&apos;s
        code is shared under the <a href={`${REPO_URL}/blob/main/LICENSE`}>MIT License</a>.
      </p>

      <h2>No advice</h2>
      <p>
        Patchmade&apos;s checks catch common slips. They don&apos;t catch everything, and they aren&apos;t legal advice.
        Whoever sends an email is responsible for following the law, including the rules on permission and
        unsubscribing.
      </p>

      <h2>No promises</h2>
      <p>
        The demo is free and provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent the law allows, we
        make no warranties of any kind, including implied warranties of merchantability, fitness for a particular purpose
        and non-infringement. It may have mistakes, change or stop at any time.
      </p>

      <h2>Limit of responsibility</h2>
      <p>
        To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, or for lost data,
        profits or goodwill, that come from using the demo. Some places don&apos;t allow these limits, so they may not
        all apply to you. Nothing here removes rights that the law says can&apos;t be given up.
      </p>

      <h2>The name</h2>
      <p>
        Other businesses use the name Patchmade for other products. This project isn&apos;t connected with or endorsed by
        any of them.
      </p>

      <h2>Changes and questions</h2>
      <p>
        If we change these terms, we&apos;ll update the date above, and the new version applies the next time you start
        the demo. Our <Link href="/privacy">privacy page</Link> explains what happens to information. Questions go to{" "}
        <ContactLink />.
      </p>
    </LegalPage>
  );
}
