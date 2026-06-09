import React from "react";
import {
  HelpCircle,
  ShieldCheck,
  Users,
  Folder,
  Share2,
  Mail,
} from "lucide-react";

const HelpCard = ({ icon: Icon, title, description }) => (
  <div className="bg-card border border-border rounded-xl p-6 hover:border-button transition">
    <Icon className="text-button mb-4" size={28} />
    <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
    <p className="text-gray-400 text-sm leading-relaxed">{description}</p>
  </div>
);

export default function Help() {
  return (
    <div className="min-h-screen text-white px-6 py-12">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-14">
          <h1 className="text-4xl text-foreground font-bold mb-4">
            Help Center
          </h1>
          <p className="text-gray-400 max-w-2xl">
            Get answers, understand how Senin Box works, and resolve issues
            without wasting time. This platform is built for teams — act like
            it.
          </p>
        </div>

        {/* Help Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-16">
          <HelpCard
            icon={Users}
            title="Organizations & Users"
            description="Learn how organizations manage users, roles, and access permissions."
          />
          <HelpCard
            icon={Folder}
            title="File Management"
            description="Upload, organize, move, and delete files efficiently within your organization."
          />
          <HelpCard
            icon={Share2}
            title="Sharing & Permissions"
            description="Understand internal sharing rules and permission levels."
          />
          <HelpCard
            icon={ShieldCheck}
            title="Security & Privacy"
            description="How Senin Box protects data and what security responsibilities you own."
          />
          <HelpCard
            icon={HelpCircle}
            title="Common Issues"
            description="Login issues, missing files, access denied — explained clearly."
          />
          <HelpCard
            icon={Mail}
            title="Contact Support"
            description="Still stuck? Reach out to our support team for assistance."
          />
        </div>

        {/* Quick Answers */}
        <div className="bg-card border border-border rounded-xl p-8 mb-16">
          <h2 className="text-2xl font-semibold mb-6 text-foreground">
            Quick Answers
          </h2>

          <div className="space-y-4 text-foreground/70 text-sm">
            <p>
              <strong>Who owns uploaded files?</strong>
              <br />
              Files belong to the Organization, not individual users.
            </p>
            <p>
              <strong>Can I access files after leaving an organization?</strong>
              <br />
              No. Access is revoked immediately once removed by an admin.
            </p>
            <p>
              <strong>Can I share files outside my organization?</strong>
              <br />
              Only if your Organization allows external sharing.
            </p>
            <p>
              <strong>Is my data backed up?</strong>
              <br />
              Reasonable safeguards exist, but Organizations should manage their
              own backups.
            </p>
          </div>
        </div>

        {/* Contact Section */}
        <div className="text-center">
          <h2 className="text-2xl font-semibold mb-4 text-foreground">
            Still Need Help?
          </h2>
          <p className="text-gray-400 mb-6">
            If the Help Center didn’t solve your problem, contact support
            directly.
          </p>
          <a
            href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL}`}
            target="_blank"
            className="inline-block bg-button hover:bg-button/70 text-white px-6 py-3 rounded-lg font-medium transition"
          >
            Contact Support
          </a>
        </div>
      </div>
    </div>
  );
}
