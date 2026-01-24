"use client";

import {
  IconBolt,
  IconCalendar,
  IconCamera,
  IconCarambolaFilled,
  IconChartBar,
  IconDashboard,
  IconDatabase,
  IconFileAi,
  IconFileDescription,
  IconFileWord,
  IconFolder,
  IconHelp,
  IconHome,
  IconInnerShadowTop,
  IconListDetails,
  IconMail,
  IconPlayerPlay,
  IconReport,
  IconSearch,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";
import { Home, HomeIcon, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import type { User } from "@/core/auth/auth";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/core/ui/sidebar";
import { NavDocuments } from "./nav-documents";
import { NavMain } from "./nav-main";
import { NavSecondary } from "./nav-secondary";
import { NavUser } from "./nav-user";

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  user: User;
}

export function AppSidebar({ user, ...props }: AppSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  React.useEffect(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [pathname, isMobile, setOpenMobile]);

  const navData = {
    user: {
      name: user.name || "Usuario CAF",
      email:
        user.position != "Otro"
          ? user.position
          : user.email || "No identificado",
      avatar: "/images/nicki-billie.jpg",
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
      ...(user.role === "Admin"
        ? [
            {
              title: "Administración",
              url: "/dashboard/administracion",
              icon: IconUsers,
            },
          ]
        : []),
      ...(user.role === "Editor"
        ? [
            {
              title: "Registro (Limitado)",
              url: "/registro",
              icon: IconUsers,
            },
          ]
        : []),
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
  };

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
                <span className="text-base font-semibold">
                  Centro CAF Acámbaro
                </span>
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
  );
}
