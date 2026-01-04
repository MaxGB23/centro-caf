"use client"

import * as React from "react"
import {
  IconCamera,
  IconChartBar,
  IconDashboard,
  IconDatabase,
  IconFileAi,
  IconFileDescription,
  IconFileWord,
  IconFolder,
  IconHelp,
  IconInnerShadowTop,
  IconListDetails,
  IconReport,
  IconSearch,
  IconSettings,
  IconUsers,
  IconHome,
  IconCalendar,
  IconMail,
  IconCarambolaFilled,
  IconBolt,
  IconPlayerPlay,
} from "@tabler/icons-react"

import { Home, HomeIcon, User } from "lucide-react";


import { NavDocuments } from "./nav-documents"
import { NavMain } from "./nav-main"
import { NavSecondary } from "./nav-secondary"
import { NavUser } from "./nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/core/ui/sidebar"

import { usePathname } from "next/navigation";

import { authClient } from "@/core/auth/auth-client"
import Link from "next/link";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {


  const { data: session } = authClient.useSession()
  const pathname = usePathname()
  const { isMobile, setOpenMobile } = useSidebar()

  React.useEffect(() => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }, [pathname, isMobile, setOpenMobile])

  const navData = {
    user: {
      name: session?.user?.name || "Usuario CAF",
      email: session?.user?.position != "Otro" ? session?.user?.position : session?.user?.email || "No identificado",
      avatar: "/images/scfn.jpg",
    },
    navMain: [
      {
        title: "Inicio",
        url: "/dashboard",
        icon: HomeIcon,
      },
      // {
      //   title: "CAF",
      //   url: "/",
      //   icon: IconPlayerPlay,
      // },
      {
        title: "Analíticas",
        url: "/dashboard/analiticas",
        icon: IconChartBar,
      },
      // {
      //   title: "Calendario",
      //   url: "#",
      //   icon: IconCalendar,
      // },
      {
        title: "Empleados",
        url: "/dashboard/registro",
        icon: IconUsers,
      },

    ],
    navClouds: [
      {
        title: "Capture",
        icon: IconCamera,
        isActive: true,
        url: "#",
        items: [
          {
            title: "Active Proposals",
            url: "#",
          },
          {
            title: "Archived",
            url: "#",
          },
        ],
      },
      {
        title: "Proposal",
        icon: IconFileDescription,
        url: "#",
        items: [
          {
            title: "Active Proposals",
            url: "#",
          },
          {
            title: "Archived",
            url: "#",
          },
        ],
      },
      {
        title: "Prompts",
        icon: IconFileAi,
        url: "#",
        items: [
          {
            title: "Active Proposals",
            url: "#",
          },
          {
            title: "Archived",
            url: "#",
          },
        ],
      },
    ],
    navSecondary: [
      {
        title: "Configuración",
        url: "#",
        icon: IconSettings,
      },
      {
        title: "Ayuda",
        url: "#",
        icon: IconHelp,
      },
      {
        title: "Buscar",
        url: "#",
        icon: IconSearch,
      },
    ],
    documents: [
      {
        name: "Base de Datos",
        url: "#",
        icon: IconDatabase,
      },
      {
        name: "Reportes",
        url: "#",
        icon: IconReport,
      },
      {
        name: "Asistente de IA",
        url: "#",
        icon: IconFileWord,
      },
    ],
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href="/" prefetch={false}>
                <IconCarambolaFilled className="size-5!" />
                <span className="text-base font-semibold">Centro CAF Acámbaro</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navData.navMain} />
        <NavDocuments items={navData.documents} />
        <NavSecondary items={navData.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={navData.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
