"use client";

export default function PrivacyModal({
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
            <h2 className="text-2xl font-semibold">Privacy Policy</h2>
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
                <p className="text-xs leading-relaxed">
                  <b>Last Updated: 13 March 2026</b>
                </p>
                <p className="text-xs leading-relaxed mt-2">
                  Senin Box is a cloud storage platform owned and operated by
                  Softex Solution (a Division of AyeshaSG) (“we,” “us,” or
                  “our”). Senin Box is designed for individuals, families,
                  corporate users, and educational institutions, allowing users
                  to securely store, manage, and share digital files including
                  documents, photos, videos, and other content.
                </p>
                <p className="text-xs leading-relaxed mt-2">
                  This Privacy Policy explains how we collect, use, store, and
                  protect personal information, and outlines the rights of our
                  users. We are committed to maintaining the privacy and
                  security of user data in accordance with applicable laws and
                  industry best practices.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  1. Scope and Acceptance
                </h3>
                <p className="text-xs leading-relaxed">
                  By accessing or using the Senin Box platform (“Service”), you
                  acknowledge that you have read, understood, and agree to this
                  Privacy Policy. This Policy applies solely to Senin Box and
                  does not apply to third-party services.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  2. Information We Collect
                </h3>
                <p className="text-xs leading-relaxed">
                  We may collect the following categories of information when
                  you use our services:
                </p>
                <ul className="text-xs leading-relaxed list-disc list-inside mt-2 space-y-1">
                  <li className="list-none">Personal Information:</li>
                  <p>
                    Name, email address, contact details, and account
                    credentials
                  </p>
                </ul>
                <ul className="text-xs leading-relaxed list-disc list-inside mt-2 space-y-1">
                  <li className="list-none">Usage Data:</li>
                  <p>
                    Device information, IP address, login activity, storage
                    usage, and interactions with platform features
                  </p>
                </ul>
                <ul className="text-xs leading-relaxed list-disc list-inside mt-2 space-y-1">
                  <li className="list-none">Stored Content:</li>
                  <p className="mt-1">
                    Files, documents, images, videos, and any other data
                    uploaded to Senin Box
                  </p>
                </ul>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  3. Purpose of Data Collection and Use
                </h3>
                <p className="text-xs leading-relaxed">
                  We use your information to:
                </p>
                <ul className="text-xs leading-relaxed list-disc list-inside mt-2 space-y-1">
                  <li>Provide and maintain our cloud services</li>
                  <li>Create and manage your account</li>
                  <li>Improve platform performance</li>
                  <li>Ensure data security</li>
                  <li>Communicate service updates and notifications</li>
                  <li>Manage free and premium storage packages</li>
                </ul>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  4. Data Storage and Third-Party Sharing
                </h3>
                <p className="text-xs leading-relaxed">
                  All user data, including uploaded content, is securely stored
                  on cloud infrastructure using encrypted protocols. We do not
                  sell or rent user data. Limited data may be shared with
                  trusted service providers only for essential functions such as
                  payment processing, communication, and infrastructure
                  services.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  5. Data Security Measures
                </h3>
                <p className="text-xs leading-relaxed">
                  We implement industry-standard security measures, including:
                </p>
                <p className="text-xs leading-relaxed">
                  Encryption of data in transit and at rest
                </p>
                <p className="text-xs leading-relaxed">
                  Secure authentication systems
                </p>
                <p className="text-xs leading-relaxed">
                  Access restricted to authorized personnel only
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  6. User Rights and Data Management
                </h3>
                <p className="text-xs leading-relaxed">
                  You may request to access, update, or delete your personal
                  data by contacting our support team. Identity verification may
                  be required before processing such requests.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  7. Children’s Privacy
                </h3>
                <p className="text-xs leading-relaxed">
                  Senin Box may be used by children only under the supervision
                  of parents, guardians, or authorized institutions. We do not
                  knowingly collect personal data from children without
                  appropriate consent.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  8. Free and Premium Storage
                </h3>
                <p className="text-xs leading-relaxed">
                  All users receive 25 GB of free storage upon registration.
                  Additional storage and features are available through premium
                  plans.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  9. International Data Transfers
                </h3>
                <p className="text-xs leading-relaxed">
                  User data may be stored and processed in multiple regions. We
                  ensure appropriate safeguards are in place to protect data
                  during cross-border transfers.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  10. Updates to This Privacy Policy
                </h3>
                <p className="text-xs leading-relaxed">
                  We may update this Policy periodically. Major updates will be
                  notified through the platform or via email. Continued use
                  after updates implies acceptance of the revised policy.
                </p>
              </section>

              <section>
                <h3 className="text-base font-semibold text-gray-900 mb-3">
                  11. Contact Information
                </h3>
                <p className="text-xs leading-relaxed">
                  Softex Solution (Division of AyeshaSG)
                </p>
                <p className="text-xs leading-relaxed">
                  Email: support@seninbox.com
                </p>
                <p className="text-xs leading-relaxed">
                  Address: 3050, Manhattan, Kansas 66506, USA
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
