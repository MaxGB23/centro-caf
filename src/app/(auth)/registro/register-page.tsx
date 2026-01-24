import Image from "next/image";
import { SignupForm } from "./register-form";

export function RegisterPage() {
  return (
    <div className="grid min-h-[calc(100vh)] lg:grid-cols-2">
      <div className="flex flex-1 items-center justify-center ">
        <div className="w-full max-w-sm">
          <SignupForm />
        </div>
      </div>

      <div className="bg-muted relative hidden lg:block">
        <Image
          src="/images/scmc2.jpg"
          alt="Image"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.8]"
          fill
          sizes="(min-width: 768px) 50vw"
        />
      </div>
    </div>
  );
}

export default RegisterPage;
