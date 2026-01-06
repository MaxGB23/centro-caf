import RegisterPage from "./register-page";
import { requireAdmin } from "@/core/auth/guards";

export default async function SignupPage() {
  await requireAdmin();

  return <RegisterPage />;
}

