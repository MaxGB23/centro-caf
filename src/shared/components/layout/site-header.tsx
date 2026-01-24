import { Separator } from "@/core/ui/separator";
import { SidebarTrigger } from "@/core/ui/sidebar";
import { ThemeToggle } from "@/shared/components/theme/theme-toggle";
import { getCDMXCurrentDay } from "@/shared/utils/date-helpers";
import { MotivationalQuoteCompact } from "../motivational-quote";

export function SiteHeader() {
  const seed = getCDMXCurrentDay();

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <div className="hidden md:block">
          <MotivationalQuoteCompact
            seed={seed}
            className="opacity-70 dark:opacity-90"
          />
        </div>
        <h1 className="text-base font-medium md:hidden">Centro CAF Acámbaro</h1>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
