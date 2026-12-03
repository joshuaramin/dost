"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TbSettings, TbBell } from "react-icons/tb";

// Components
import Avatar from "@/components/Avatar/avatar";
import Title from "@/components/Typography/Title/title";
import Text from "@/components/Typography/Text/text";

// Styles
import styles from "@/styles/lib/ui/profile.module.scss";

// Lib
import { sessionStore } from "@/lib/utils/sessions";

export default function Profile() {
  const router = useRouter();

  const [session, setSession] = useState(() => sessionStore.get());

  // Initialize session
  useEffect(() => {
    setSession(sessionStore.get());
  }, []);

  // Session data
  const user = session?.data;

  const userId = user?.user_id;
  const firstName = user?.Profile?.first_name ?? "User";
  const lastName = user?.Profile?.last_name ?? "";
  const roleName = user?.Role?.name ?? "No Role";

  // Navigation
  const onProfile = () => {
    if (!userId) return;

    router.push(`/dashboard/me/${userId}`);
  };

  const onSettings = () => {
    router.push("/dashboard/settings");
  };

  const onNotifications = () => {
    router.push("/dashboard/notifications");
  };

  return (
    <div className={styles.footer}>
      {/* User Profile */}
      <div className={styles.col1}>
        <Avatar onClick={onProfile} variant="md" />

        <div className={styles.header}>
          <h2>
            {firstName} {lastName}
          </h2>
          <Text size="sm">{roleName}</Text>
        </div>
      </div>

      {/* Actions */}
      <div className={styles.col2}>
        <button type="button" aria-label="Settings" onClick={onSettings}>
          <TbSettings size={28} />
        </button>

        <button
          type="button"
          aria-label="Notifications"
          onClick={onNotifications}
        >
          <TbBell size={28} />
        </button>
      </div>
    </div>
  );
}
