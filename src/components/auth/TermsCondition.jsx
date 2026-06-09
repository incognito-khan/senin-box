"use client";

export default function TermsModal({
  isOpen,
  onClose,
  onAccept,
  isSignupPage = false,
}) {
  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-70"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-80 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-teal-900 text-white px-8 py-6 flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Terms &amp; Conditions</h2>
            <button
              onClick={onClose}
              className="text-white hover:opacity-80 transition text-2xl font-light"
            >
              ×
            </button>
          </div>

          {/* Content - Scrollable */}
          <div className="overflow-y-auto flex-1 px-8 py-6 text-gray-700 scrollbar-hide">
            <div className="space-y-6">

              <section>
                <p className="text-xs text-gray-500 mb-2">
                  <strong>Effective Date:</strong> 05-05-2026
                </p>
                <p className="text-xs leading-relaxed">
                  Welcome to <strong>Senin Box</strong>. By accessing or using our
                  services, you agree to comply with and be bound by the following
                  Terms &amp; Conditions. Please read them carefully before using
                  our platform.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  1. Acceptance of Terms
                </h3>
                <p className="text-xs leading-relaxed">
                  By creating an account or using Senin Box, you agree to these
                  Terms. If you do not agree, you must not use our services.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  2. About Senin Box
                </h3>
                <p className="text-xs leading-relaxed">
                  Senin Box is a cloud storage platform that provides services for:
                </p>
                <ul className="text-xs leading-relaxed list-disc list-inside mt-2 space-y-1">
                  <li>Individuals</li>
                  <li>Kids (under supervision)</li>
                  <li>Families</li>
                  <li>Corporate users</li>
                  <li>Schools and educational institutions</li>
                </ul>
                <p className="text-xs leading-relaxed mt-2">
                  We offer secure file storage, sharing, and collaboration tools.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  3. User Accounts
                </h3>
                <ul className="text-xs leading-relaxed list-disc list-inside space-y-1">
                  <li>You must provide accurate information when creating an account.</li>
                  <li>
                    You are responsible for maintaining the confidentiality of your
                    login credentials.
                  </li>
                  <li>Any activity under your account is your responsibility.</li>
                </ul>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  4. Account Types
                </h3>
                <p className="text-xs leading-relaxed">Senin Box supports:</p>
                <ul className="text-xs leading-relaxed list-disc list-inside mt-2 space-y-1">
                  <li>Individual Accounts</li>
                  <li>Kids Accounts (managed by parents/guardians or institutions)</li>
                  <li>Family Accounts (shared access under one management)</li>
                  <li>Corporate Accounts (managed by authorized administrators)</li>
                  <li>School/Educational Accounts (managed by institutions)</li>
                </ul>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  5. Storage Usage
                </h3>
                <ul className="text-xs leading-relaxed list-disc list-inside space-y-1">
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
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  6. Acceptable Use
                </h3>
                <p className="text-xs leading-relaxed">
                  You agree <strong>NOT</strong> to:
                </p>
                <ul className="text-xs leading-relaxed list-disc list-inside mt-2 space-y-1">
                  <li>Upload illegal, harmful, or copyrighted content without permission</li>
                  <li>Attempt to hack, disrupt, or damage the platform</li>
                  <li>Share malware, viruses, or harmful files</li>
                  <li>Use Senin Box for unlawful activities</li>
                </ul>
                <p className="text-xs leading-relaxed mt-2">
                  We reserve the right to suspend or terminate accounts violating
                  these rules.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  7. Content Ownership
                </h3>
                <ul className="text-xs leading-relaxed list-disc list-inside space-y-1">
                  <li>You retain ownership of all files you upload.</li>
                  <li>
                    By using Senin Box, you grant us permission to store and process
                    your files solely for providing services.
                  </li>
                  <li>We do not claim ownership of your data.</li>
                </ul>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  8. Kids Accounts
                </h3>
                <p className="text-xs leading-relaxed">
                  Kids accounts must be created and supervised by a parent, guardian,
                  or institution. We are not responsible for unsupervised use of such
                  accounts.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  9. Family &amp; Corporate Accounts
                </h3>
                <ul className="text-xs leading-relaxed list-disc list-inside space-y-1">
                  <li>Account administrators control access and permissions.</li>
                  <li>
                    The administrator is responsible for all users under their account.
                  </li>
                </ul>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  10. Security
                </h3>
                <p className="text-xs leading-relaxed">
                  We implement strong security measures, but you are responsible for
                  keeping your account credentials safe. We are not liable for
                  unauthorized access due to user negligence.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  11. Service Availability
                </h3>
                <p className="text-xs leading-relaxed">
                  We aim for uninterrupted service but do not guarantee 100% uptime.
                  Maintenance or technical issues may temporarily affect access.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  12. Termination
                </h3>
                <p className="text-xs leading-relaxed">
                  We reserve the right to suspend or terminate accounts that violate
                  these Terms or misuse the platform.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  13. Limitation of Liability
                </h3>
                <p className="text-xs leading-relaxed">
                  Senin Box is not responsible for any data loss, indirect damages, or
                  issues arising from misuse of the platform.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  14. Changes to Terms
                </h3>
                <p className="text-xs leading-relaxed">
                  We may update these Terms at any time. Continued use of Senin Box
                  means you accept the updated Terms.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  15. Contact Us
                </h3>
                <p className="text-xs leading-relaxed">
                  For any questions regarding these Terms, please contact us through
                  the official Senin Box support channel.
                </p>
              </section>

            </div>
          </div>

          {/* Footer - Sticky */}
          <div className="bg-gray-50 px-8 py-4 flex gap-3 justify-end border-t">
            <button
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition cursor-pointer"
            >
              Close
            </button>
            {isSignupPage && (
              <button
                onClick={() => {
                  onAccept(true);
                  onClose();
                }}
                className="px-6 py-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 transition cursor-pointer"
              >
                I Accept
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
