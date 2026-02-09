import { requireEditorOrAdmin, requireSession } from "@/core/auth/guards";
import RegisterPage from "./register-page";
import { SidebarInset, SidebarProvider } from "@/core/ui/sidebar";
import { AppSidebar } from "@/shared/components/layout/app-sidebar";
import { SiteHeader } from "@/shared/components/layout/site-header";

export default async function SignupPage() {
  await requireEditorOrAdmin();
  const { user } = await requireSession();
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar user={user} variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <RegisterPage />
      </SidebarInset>
    </SidebarProvider>
  )
}
