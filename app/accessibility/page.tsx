import type { Metadata } from "next";
import { ContactLink, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "How Patchmade is built for everyone, what we've tested and what we haven't.",
  alternates: { canonical: "/accessibility" },
};

export default function AccessibilityPage() {
  return (
    <LegalPage
      title="Accessibility"
      updated="December 17, 2026"
      summary={
        <p>
          Everyone should be able to use Patchmade. If something gets in your way, write to <ContactLink /> and tell us
          which page you were on. We&apos;ll help you and fix what we can.
        </p>
      }
    >
      <h2>What we aim for</h2>
      <p>
        We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA, on this website, in the demo and
        in the emails it builds. This is our goal, not a formal certification.
      </p>

      <h2>What we do</h2>
      <ul>
        <li>Everything works with a keyboard, and you can always see where you are.</li>
        <li>Text is set in Atkinson Hyperlegible, a typeface designed by the Braille Institute for easier reading.</li>
        <li>Color is never the only sign that something is right or wrong.</li>
        <li>Pages work at 360 pixels wide, and animations stop if your device asks for reduced motion.</li>
        <li>
          The home page has a moving background and a scrolling banner. A button labelled &ldquo;Pause animations&rdquo;
          stops them, and it forgets your choice when you leave the page.
        </li>
      </ul>

      <h2>How we test</h2>
      <p>
        Automated checks run on our pages every time the code changes, along with tests that use only the keyboard.
        Automated checks find only some of the problems people run into.
      </p>

      <h2>What we haven&apos;t done yet</h2>
      <ul>
        <li>We haven&apos;t tested with screen readers or with people who use assistive technology.</li>
        <li>The bot check on the demo is made by Cloudflare, so we can&apos;t change how it works.</li>
        <li>Templates can include images. The person writing the email has to describe them.</li>
      </ul>
      <p>If the bot check stops you from opening the demo, write to us and we&apos;ll find another way in.</p>
    </LegalPage>
  );
}
