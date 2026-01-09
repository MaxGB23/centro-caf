
import { auth, type User } from "@/core/auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ProfileInfoPage from "./profile-info-page";

export default async function ProfilePage() {
  const session = await auth.api.getSession({
    headers: await headers()
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
      <ProfileInfoPage user={session.user} />
    </div>
  );
}

