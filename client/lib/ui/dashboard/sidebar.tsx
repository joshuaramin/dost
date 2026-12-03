"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { TbChevronDown, TbChevronRight } from "react-icons/tb";

// Styles
import styles from "@/styles/lib/ui/dashboard/sidebar.module.scss";

// Components
import Avatar from "@/components/Avatar/avatar";
import Title from "@/components/Typography/Title/title";
import Text from "@/components/Typography/Text/text";
import Profile from "./profile";
import TemplateLoading from "./template-loading";

// Lib & hooks
import useFormQuery from "@/lib/hooks/useQuery";
import { ResourceResult } from "@/lib/interface/resource/resource.interface";
import { PrimaryFont } from "@/lib/typography";
import headers from "@/lib/utils/headers";
import { sessionStore } from "@/lib/utils/sessions";

export default function DashboardSidebar() {
  // Session state
  const [sessions, setSessions] = useState(() => sessionStore.get());
  const [isSessionReady, setIsSessionReady] = useState(false);

  // Dropdown state
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  // Initialize session
  useEffect(() => {
    const session = sessionStore.get();

    setSessions(session);
    setIsSessionReady(true);
  }, []);

  // Toggle dropdown
  const onHandleDropDown = (id: string) => {
    setOpenMenus((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // User permissions
  const userPermissions: string[] =
    sessions?.data?.Role?.permission?.map(
      (permission: { name: string }) => permission.name,
    ) ?? [];

  // Fetch resources after session initialization
  const { data, isLoading, isFetching, error } = useFormQuery<ResourceResult>({
    key: ["Resources"],
    url: "maintenance/resource",
    params: {
      limit: 20,
      orderBy: "order",
      sortBy: "asc",
    },
    headers,
    enabled: isSessionReady && userPermissions.length > 0,
  });

  // Resource data
  const edges = data?.data?.edges ?? [];

  const roleName = sessions?.data?.Role?.name;

  const isSuperAdmin = roleName === "Super Administrator";

  // Filter resources based on user permissions
  const visibleEdges = edges
    .map((edge) => {
      const visibleChildren =
        edge.node.children?.filter((child) => {
          // Super Administrator has unrestricted access
          if (isSuperAdmin) return true;

          // Check user permissions
          return (
            child.permissions?.some((permission) =>
              userPermissions.includes(permission.name),
            ) ?? false
          );
        }) ?? [];

      return {
        ...edge,
        node: {
          ...edge.node,
          children: visibleChildren,
        },
      };
    })
    .filter((edge) => edge.node.children.length > 0);

  // Error state
  if (error) {
    return (
      <aside className={styles.container}>
        <div className={styles.body}>
          <Text size="sm">Unable to load dashboard resources.</Text>
        </div>
        <Profile />
      </aside>
    );
  }

  return (
    <aside className={styles.container}>
      {/* Sidebar Header */}
      <div className={styles.header}>
        <Avatar variant="lg" src="/assets/logo.png" />

        <div>
          <Title style={{ color: "#fff" }} size="md">
            ADVOCAID
          </Title>

          <Text size="sm">Advocacy Program</Text>
        </div>
      </div>

      {/* Sidebar Resources */}
      <div className={styles.body}>
        {visibleEdges.map((edge) => {
          const resourceId = edge.node.resource_id;

          return (
            <div className={styles.card} key={resourceId}>
              {/* Resource Header */}
              <div className={styles.body_header_container}>
                <h3 className={PrimaryFont.className}>{edge.node.name}</h3>

                <button
                  type="button"
                  aria-label={`Toggle ${edge.node.name} menu`}
                  aria-expanded={!openMenus[resourceId]}
                  onClick={() => onHandleDropDown(resourceId)}
                >
                  {openMenus[resourceId] ? (
                    <TbChevronRight size={18} />
                  ) : (
                    <TbChevronDown size={18} />
                  )}
                </button>
              </div>

              {/* Resource Children */}
              <div className={styles.body_child_container}>
                {!openMenus[resourceId] && (
                  <div className={styles.child}>
                    {edge.node.children.map((child) => (
                      <div
                        className={styles.body_body_container}
                        key={child.resource_id}
                      >
                        <Link
                          href={`/dashboard/${edge.node.slug}/${child.slug}`}
                        >
                          {child.name}
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Empty State */}
        {visibleEdges.length === 0 && (
          <Text size="sm">No available resources for your account.</Text>
        )}
      </div>

      {/* Sidebar Profile */}
      <Profile />
    </aside>
  );
}
