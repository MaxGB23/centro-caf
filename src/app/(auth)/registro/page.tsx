import { requireEditorOrAdmin } from "@/core/auth/guards";
import RegisterPage from "./register-page";

export default async function SignupPage() {
  await requireEditorOrAdmin();
  return <RegisterPage />;
}
