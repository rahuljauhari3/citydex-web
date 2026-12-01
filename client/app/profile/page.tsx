"use client";
import ProfileView from "@/components/ProfileView";
import RequireRole from "@/components/RequireRole";

export default function MyProfilePage() {
  return <RequireRole title="Your profile">{(user) => <ProfileView uid={user._id} />}</RequireRole>;
}
