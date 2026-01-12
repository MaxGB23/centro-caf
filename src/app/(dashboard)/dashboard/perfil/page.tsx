import ProfileInfoPage from "./profile-info-page";
import { requireSession } from "@/core/auth/guards";

export default async function ProfilePage() {

  const { user } = await requireSession();

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 lg:p-6">
      <ProfileInfoPage user={user} />
    </div>
  );
}

