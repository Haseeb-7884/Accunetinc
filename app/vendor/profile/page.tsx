import type { Metadata } from "next";
import { PageTitle } from "../../components/dashboard/ui";
import { requireVendor } from "../../lib/auth";
import VendorGate from "../VendorGate";
import ProfileForm from "./ProfileForm";

export const metadata: Metadata = { title: "Company profile" };

export default async function VendorProfilePage() {
  const session = await requireVendor();
  if (!session.vendor) return <VendorGate session={session} />;
  return (
    <div className="space-y-6">
      <PageTitle title="Company profile" text="Shown to our team and used on your product listings." />
      <ProfileForm vendor={session.vendor} />
    </div>
  );
}
