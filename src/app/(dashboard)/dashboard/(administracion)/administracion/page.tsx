
import { AdministrationView } from "./administration-view";
import Image from "next/image";

export default function AdministrationPage() {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-5">
      <div className="col-span-2">
        <AdministrationView />
      </div>
      <div className="bg-muted relative hidden lg:block col-span-2">
        <Image
          src="/images/perro.jpg"
          alt="Image"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.8]"
          fill
          sizes="(min-width: 768px) 50vw"

        />
      </div>
      <div>

      </div>
    </div>
  )
}
