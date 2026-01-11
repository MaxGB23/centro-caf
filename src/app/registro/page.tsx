import { requireAdmin } from "@/core/auth/guards";
import RegisterPage from "./register-page";

export default async function SignupPage() {
  await requireAdmin();
  return <RegisterPage />;
}

