import React from "react";

const Section = ({ title, children }) => (
  <section className="mb-10">
    <h2 className="text-xl font-semibold text-foreground mb-3">{title}</h2>
    <div className="text-foreground/70 leading-relaxed space-y-3">{children}</div>
  </section>
);

export default function TermsAndConditions() {
  return (
    <div className="min-h-screen text-foreground px-6 py-12">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold mb-4">Terms &amp; Conditions</h1>
          <p className="text-foreground/70">
            Effective Date:{" "}
            <span className="text-foreground/60">05-05-2026</span>
          </p>
          <p className="mt-4 text-foreground/70">
            Welcome to <strong>Senin Box</strong>. By accessing or using our
            services, you agree to comply with and be bound by the following
            Terms &amp; Conditions. Please read them carefully before using our
            platform.
          </p>
        </div>

        <Section title="1. Acceptance of Terms">
          <p>
            By creating an account or using Senin Box, you agree to these
            Terms. If you do not agree, you must not use our services.
          </p>
        </Section>

        <Section title="2. About Senin Box">
          <p>
            Senin Box is a cloud storage platform that provides services for
            individuals, kids (under supervision), families, corporate users,
            schools, and educational institutions. We offer secure file storage,
            sharing, and collaboration tools.
          </p>
        </Section>

        <Section title="3. User Accounts">
          <ul className="list-disc list-inside space-y-1">
            <li>You must provide accurate information when creating an account.</li>
            <li>
              You are responsible for maintaining the confidentiality of your
              login credentials.
            </li>
            <li>Any activity under your account is your responsibility.</li>
          </ul>
        </Section>

        <Section title="4. Account Types">
          <p>Senin Box supports:</p>
          <ul className="list-disc list-inside space-y-1 mt-2">
            <li>Individual Accounts</li>
            <li>
              Kids Accounts (must be managed by parents/guardians or institutions)
            </li>
            <li>Family Accounts (shared access under one management)</li>
            <li>Corporate Accounts (managed by authorized administrators)</li>
            <li>School/Educational Accounts (managed by institutions)</li>
          </ul>
        </Section>

        <Section title="5. Storage Usage">
          <ul className="list-disc list-inside space-y-1">
            <li>
              Every user receives <strong>25 GB free storage</strong> upon
              registration.
            </li>
            <li>
              Users may upgrade to <strong>Premium Storage Plans</strong> for
              additional space and features.
            </li>
            <li>
              You agree not to misuse storage for illegal, harmful, or
              unauthorized content.
            </li>
          </ul>
        </Section>

        <Section title="6. Acceptable Use">
          <p>
            You agree <strong>NOT</strong> to:
          </p>
          <ul className="list-disc list-inside space-y-1 mt-2">
            <li>
              Upload illegal, harmful, or copyrighted content without permission
            </li>
            <li>Attempt to hack, disrupt, or damage the platform</li>
            <li>Share malware, viruses, or harmful files</li>
            <li>Use Senin Box for unlawful activities</li>
          </ul>
          <p className="mt-3">
            We reserve the right to suspend or terminate accounts violating
            these rules.
          </p>
        </Section>

        <Section title="7. Content Ownership">
          <ul className="list-disc list-inside space-y-1">
            <li>You retain ownership of all files you upload.</li>
            <li>
              By using Senin Box, you grant us permission to store and process
              your files solely for providing services.
            </li>
            <li>We do not claim ownership of your data.</li>
          </ul>
        </Section>

        <Section title="8. Kids Accounts">
          <p>
            Kids accounts must be created and supervised by a parent, guardian,
            or institution. We are not responsible for unsupervised use of such
            accounts.
          </p>
        </Section>

        <Section title="9. Family &amp; Corporate Accounts">
          <ul className="list-disc list-inside space-y-1">
            <li>Account administrators control access and permissions.</li>
            <li>
              The administrator is responsible for all users under their account.
            </li>
          </ul>
        </Section>

        <Section title="10. Security">
          <p>
            We implement strong security measures, but you are responsible for
            keeping your account credentials safe. We are not liable for
            unauthorized access due to user negligence.
          </p>
        </Section>

        <Section title="11. Service Availability">
          <p>
            We aim for uninterrupted service but do not guarantee 100% uptime.
            Maintenance or technical issues may temporarily affect access.
          </p>
        </Section>

        <Section title="12. Termination">
          <p>
            We reserve the right to suspend or terminate accounts that violate
            these Terms or misuse the platform.
          </p>
        </Section>

        <Section title="13. Limitation of Liability">
          <p>
            Senin Box is not responsible for any data loss, indirect damages, or
            issues arising from misuse of the platform.
          </p>
        </Section>

        <Section title="14. Changes to Terms">
          <p>
            We may update these Terms at any time. Continued use of Senin Box
            means you accept the updated Terms.
          </p>
        </Section>

        <Section title="15. Contact Us">
          <p>
            For any questions regarding these Terms, please contact us through
            the official Senin Box support channel.
          </p>
          <p>
            Email:{" "}
            <span className="text-teal-600 dark:text-teal-400">
              support@softexsolutions.com
            </span>
          </p>
        </Section>

        {/* Footer */}
        <div className="border-t border-border/50 pt-6 mt-12 text-foreground/40 text-sm">
          © {new Date().getFullYear()} Senin Box. All rights reserved.
        </div>

      </div>
    </div>
  );
}
