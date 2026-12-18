import type { Metadata } from "next";
import { ContactLink, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Patchmade collects, why, who handles it and when it's deleted.",
  alternates: { canonical: "/privacy" },
};

// Keep this in step with the code. Change it before adding analytics, real email, accounts or a new service.
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      updated="December 17, 2026"
      summary={
        <p>
          We don&apos;t sell or share your information for advertising, and there are no ads or analytics here. The demo
          doesn&apos;t ask who you are, and guest workspaces are deleted after 24 hours.
        </p>
      }
    >
      <h2>Who runs this</h2>
      <p>
        Patchmade is a class project run by one student in the United States. For anything about your information, write
        to <ContactLink />.
      </p>

      <h2>When you visit the site</h2>
      <p>
        Like every website, ours receives your IP address, browser type and the page you asked for. Our host,
        Cloudflare, uses these to deliver the site and block attacks. Our own server logs are kept for seven days at most. The
        examples on the home page run in your browser. What you type into them isn&apos;t sent or saved.
      </p>

      <h2>When you use the demo</h2>
      <ul>
        <li>
          <strong>A temporary guest login.</strong> It&apos;s a random ID. We don&apos;t ask for your name or email
          address. Our database company also records technical details of the sign-in, such as your IP address.
        </li>
        <li>
          <strong>What you put in.</strong> Contacts, templates and practice campaigns are stored in your workspace. The
          demo only accepts made-up addresses at example.com, example.org and example.net. Please don&apos;t enter
          anything about real people, including in names and notes.
        </li>
        <li>
          <strong>A check that you&apos;re a person.</strong> Cloudflare Turnstile uses signals such as your IP
          address and browser type to keep bots out. It doesn&apos;t read what you type. Cloudflare explains it in its{" "}
          <a href="https://www.cloudflare.com/turnstile-privacy-policy/">Turnstile privacy notice</a>.
        </li>
      </ul>
      <p>
        If you add an image to a template, your browser loads it from the website it lives on, and that website can see
        your IP address.
      </p>

      <h2>When you ask to join a list</h2>
      <p>
        A workspace can have a public sign-up page. If you use one, you give an email address and, if you want, your
        first and last name. Only people in that workspace can see them. Someone there decides whether to add you, and
        until they do, you are not on any list. Today every workspace is a practice one, so please use an example.com,
        example.org or example.net address, and these requests are deleted with the workspace after 24 hours. Patchmade
        can&apos;t send email, so nothing is sent to you. The page holds a hidden field that only programs fill in, to
        keep bots out; it collects nothing from you.
      </p>

      <h2>When you sign in as a presenter</h2>
      <p>
        We create these accounts by hand. They store an email address and a protected form of the password, and they stay
        until we remove them or you ask us to.
      </p>

      <h2>When you email us</h2>
      <p>We see your address and what you wrote, use them to answer you, and delete the conversation if you ask.</p>

      <h2>Cookies</h2>
      <p>
        We set cookies only to keep you signed in to the demo, so they appear only after you start it. Cloudflare may set
        its own for security. None are for advertising or for following you across other websites, so we don&apos;t
        respond differently to Do Not Track signals: there is nothing to turn off.
      </p>

      <h2>Who handles the information</h2>
      <ul>
        <li>
          <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare</a> hosts the site and runs the bot check.
        </li>
        <li>
          <a href="https://supabase.com/privacy">Supabase</a> stores the demo&apos;s data and handles sign-in.
        </li>
        <li>Google provides the mailbox for our contact address.</li>
      </ul>
      <p>
        We don&apos;t give information to anyone else unless the law requires it. These companies may process it in the
        United States and other countries.
      </p>

      <h2>When it&apos;s deleted</h2>
      <p>
        An hourly job deletes guest logins and workspaces once they&apos;re 24 hours old. Copies can stay in our
        providers&apos; logs and backups a while longer, until those expire.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask us what we hold about you, or to correct or delete it, wherever you live. Write to <ContactLink />.
        Because guests are anonymous, we may not be able to tell which workspace was yours, but it will be gone within
        about a day.
      </p>

      <h2>Children</h2>
      <p>
        Patchmade isn&apos;t for children under 13, and we don&apos;t knowingly collect their information. If you think a
        child has sent us some, tell us and we&apos;ll delete it.
      </p>

      <h2>Security</h2>
      <p>
        Connections are encrypted, and database rules keep each workspace separate. No service can promise perfect
        security, which is another reason to keep real people&apos;s details out of the demo.
      </p>

      <h2>Changes</h2>
      <p>
        If what we do changes, we&apos;ll update this page and its date first. Earlier versions can be seen in our public
        code on GitHub.
      </p>
    </LegalPage>
  );
}
