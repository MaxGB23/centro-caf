import RegisterPage from "./register-page";
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/core/auth/auth"

export default async function SignupPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  if (!session) {
    redirect("/login")
  }
  return <RegisterPage />;

}
