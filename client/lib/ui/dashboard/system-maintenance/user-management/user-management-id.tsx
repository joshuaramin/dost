"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import styles from "@/styles/lib/ui/dashboard/system-maintenance/user-management/user-management-id.module.scss";

// Hooks and utilities
import useFormQuery from "@/lib/hooks/useQuery";
import Template from "@/lib/ui/template";
import headers from "@/lib/utils/headers";

// Interfaces
import type { UserByIdInterface } from "@/lib/interface/user/user.interface";
import type { DeviceSessionsResult } from "@/lib/interface/deviceSessions/device-sessions.interface";
import type { ActivityLogsInterfaceResult } from "@/lib/interface/activitiy-logs/activity-log.interface";

// Components
import Text from "@/components/Typography/Text/text";
import Title from "@/components/Typography/Title/title";
import Avatar from "@/components/Avatar/avatar";
import Tabs from "@/components/Tabs/tab";
import Pagination from "@/components/Pagination/pagination";
import DeviceSessionCard from "@/lib/ui/cards/device-session-card";
import ActivityLogCard from "@/lib/ui/cards/activity-log-card";

interface Props {
  id: string;
}

const tabs = ["Activity Logs", "Device Sessions"] as const;

type UserTabs = (typeof tabs)[number];

const PAGE_LIMIT = 5;

const isValidTab = (value: string | null): value is UserTabs => {
  return tabs.some((tab) => tab === value);
};

export default function UserManagementID({ id }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // --------------------------------------------------
  // Active tab
  // --------------------------------------------------

  const activeTabParam = searchParams.get("activeTab");

  const [activeTab, setActiveTab] = useState<UserTabs>(
    isValidTab(activeTabParam) ? activeTabParam : "Activity Logs",
  );

  // Keep the selected tab synchronized with browser navigation.
  useEffect(() => {
    setActiveTab(isValidTab(activeTabParam) ? activeTabParam : "Activity Logs");
  }, [activeTabParam]);

  const handleTabChange: React.Dispatch<React.SetStateAction<UserTabs>> = (
    value,
  ) => {
    const nextTab = typeof value === "function" ? value(activeTab) : value;

    if (!isValidTab(nextTab)) return;

    setActiveTab(nextTab);

    const params = new URLSearchParams(searchParams.toString());
    params.set("activeTab", nextTab);

    router.push(
      `/dashboard/system-maintenance/user-management/${id}?${params.toString()}`,
      { scroll: false },
    );
  };

  // --------------------------------------------------
  // Activity Logs pagination
  // --------------------------------------------------

  const [activityEndCursor, setActivityEndCursor] = useState("");
  const [activityStartCursor, setActivityStartCursor] = useState("");
  const [activityCurrentPage, setActivityCurrentPage] = useState(1);

  // --------------------------------------------------
  // Device Sessions pagination
  // --------------------------------------------------

  const [sessionEndCursor, setSessionEndCursor] = useState("");
  const [sessionStartCursor, setSessionStartCursor] = useState("");
  const [sessionCurrentPage, setSessionCurrentPage] = useState(1);

  // --------------------------------------------------
  // User query
  // --------------------------------------------------

  const { data: UserData, isLoading: isUserLoading } =
    useFormQuery<UserByIdInterface>({
      key: ["GetSpecificUser", id],
      url: `maintenance/users/${id}`,
      headers,
    });

  // --------------------------------------------------
  // Activity Logs query
  // --------------------------------------------------

  const { data: ActivityLogsData, isLoading: isActivityLoading } =
    useFormQuery<ActivityLogsInterfaceResult>({
      key: [
        "ActivityLogs",
        id,
        activityStartCursor,
        activityEndCursor,
        activityCurrentPage,
      ],
      url: `maintenance/activity-logs/${id}`,
      headers,
      params: {
        orderBy: "created_at",
        sortBy: "desc",
        limit: PAGE_LIMIT,
        after: activityEndCursor || undefined,
        before: activityStartCursor || undefined,
      },
    });

  // --------------------------------------------------
  // Device Sessions query
  // --------------------------------------------------

  const { data: DeviceSessionData, isLoading: isSessionLoading } =
    useFormQuery<DeviceSessionsResult>({
      key: [
        "DeviceSessions",
        id,
        sessionEndCursor,
        sessionStartCursor,
        sessionCurrentPage,
      ],
      // Important: use the user being viewed, not the logged-in user.
      url: `auth/device-sessions/${id}`,
      headers,
      params: {
        orderBy: "created_at",
        sortBy: "desc",
        limit: PAGE_LIMIT,
        after: sessionEndCursor || undefined,
        before: sessionStartCursor || undefined,
        user_id: id,
      },
    });

  // --------------------------------------------------
  // Activity Logs pagination handlers
  // --------------------------------------------------

  const onHandleActivityNextPage = () => {
    const pageInfo = ActivityLogsData?.data.pageInfo;

    if (!pageInfo?.hasNextPage || !pageInfo.endCursor) return;

    setActivityStartCursor("");
    setActivityEndCursor(pageInfo.endCursor);
    setActivityCurrentPage((prev) => prev + 1);
  };

  const onHandleActivityPrevPage = () => {
    const pageInfo = ActivityLogsData?.data.pageInfo;

    if (!pageInfo?.hasPrevPage || !pageInfo.startCursor) return;

    setActivityEndCursor("");
    setActivityStartCursor(pageInfo.startCursor);
    setActivityCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  // --------------------------------------------------
  // Device Sessions pagination handlers
  // --------------------------------------------------

  const onHandleSessionNextPage = () => {
    const pageInfo = DeviceSessionData?.data.pageInfo;

    if (!pageInfo?.hasNextPage || !pageInfo.endCursor) return;

    setSessionStartCursor("");
    setSessionEndCursor(pageInfo.endCursor);
    setSessionCurrentPage((prev) => prev + 1);
  };

  const onHandleSessionPrevPage = () => {
    const pageInfo = DeviceSessionData?.data.pageInfo;

    if (!pageInfo?.hasPrevPage || !pageInfo.startCursor) return;

    setSessionEndCursor("");
    setSessionStartCursor(pageInfo.startCursor);
    setSessionCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  // --------------------------------------------------
  // User information
  // --------------------------------------------------

  const user = UserData?.data;

  if (isUserLoading) {
    return (
      <Template title="User Management" description="">
        <div className={styles.container}>
          <div className={styles.body}>
            <Text size="sm">Loading user information...</Text>
          </div>
        </div>
      </Template>
    );
  }

  if (!user) {
    return (
      <Template title="User Management" description="">
        <div className={styles.container}>
          <div className={styles.body}>
            <Text size="sm">User not found.</Text>
          </div>
        </div>
      </Template>
    );
  }

  const firstName = user.Profile?.first_name ?? "";
  const lastName = user.Profile?.last_name ?? "";
  const fullName = `${firstName} ${lastName}`.trim();

  const roleName = user.role?.name ?? "No role assigned";

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <Template title="User Management" description="">
      <div className={styles.container}>
        {/* User profile header */}
        <div className={styles.header}>
          <Avatar variant="xxl" />

          <div className={styles.sub_header}>
            <Title size="lg">{fullName || "Unnamed User"}</Title>

            <Text size="md">{roleName}</Text>
          </div>

          <div
            className={`${styles.status} ${
              user.is_active ? styles.active : styles.inactive
            }`}
          >
            <span className={styles.statusIndicator} />

            <Text size="sm">{user.is_active ? "Active" : "Inactive"}</Text>
          </div>
        </div>

        {/* User information content */}
        <div className={styles.body}>
          <div className={styles.body_header}>
            <Tabs
              activeTab={activeTab}
              setActiveTab={handleTabChange}
              tabs={[...tabs]}
            />
          </div>

          <div className={styles.body_content}>
            {/* Activity Logs */}
            {activeTab === "Activity Logs" && (
              <div className={styles.activity_logs_group}>
                {isActivityLoading ? (
                  <Text size="sm">Loading activity logs...</Text>
                ) : ActivityLogsData?.data.edges.length ? (
                  ActivityLogsData.data.edges.map(({ node }) => (
                    <ActivityLogCard
                      key={node.activity_logs_id}
                      created_at={node.created_at}
                      is_deleted={node.is_deleted}
                      activity_logs_id={node.activity_logs_id}
                      type={node.type}
                      description={node.description}
                    />
                  ))
                ) : (
                  <Text size="sm">No activity logs found for this user.</Text>
                )}

                <Pagination
                  currentPage={activityCurrentPage}
                  pageSize={PAGE_LIMIT}
                  totalItems={ActivityLogsData?.data.totalCount ?? 0}
                  currentItems={ActivityLogsData?.data.edges.length ?? 0}
                  hasNextPage={
                    ActivityLogsData?.data.pageInfo.hasNextPage ?? false
                  }
                  hasPrevPage={
                    ActivityLogsData?.data.pageInfo.hasPrevPage ?? false
                  }
                  onNext={onHandleActivityNextPage}
                  onPrev={onHandleActivityPrevPage}
                />
              </div>
            )}

            {/* Device Sessions */}
            {activeTab === "Device Sessions" && (
              <div className={styles.session_group}>
                {isSessionLoading ? (
                  <Text size="sm">Loading device sessions...</Text>
                ) : DeviceSessionData?.data.edges.length ? (
                  DeviceSessionData.data.edges.map(({ node }) => (
                    <DeviceSessionCard
                      key={node.device_sessions_id}
                      browser={node.browser}
                      device_name={node.device_name}
                      device_sessions_id={node.device_sessions_id}
                      device_type={node.device_type}
                      ip_address={node.ip_address}
                      os={node.os}
                      user_agent={node.user_agent}
                    />
                  ))
                ) : (
                  <Text size="sm">No device sessions found for this user.</Text>
                )}

                <Pagination
                  currentPage={sessionCurrentPage}
                  pageSize={PAGE_LIMIT}
                  totalItems={DeviceSessionData?.data.totalCount ?? 0}
                  currentItems={DeviceSessionData?.data.edges.length ?? 0}
                  hasNextPage={
                    DeviceSessionData?.data.pageInfo.hasNextPage ?? false
                  }
                  hasPrevPage={
                    DeviceSessionData?.data.pageInfo.hasPrevPage ?? false
                  }
                  onNext={onHandleSessionNextPage}
                  onPrev={onHandleSessionPrevPage}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </Template>
  );
}
