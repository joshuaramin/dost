"use client";

import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { SubmitHandler } from "react-hook-form";
import { TbEye, TbTrash } from "react-icons/tb";

import styles from "@/styles/lib/ui/dashboard/system-maintenance/user-management/user-management.module.scss";

// Hooks and utilities
import useFormHook from "@/lib/hooks/useFormHook";
import useFormQuery from "@/lib/hooks/useQuery";
import useFormMutation from "@/lib/hooks/useMutation";

import Template from "@/lib/ui/template";
import { CreateUserSchema } from "@/lib/validations/user.validation";

import type { OrganizationResult } from "@/lib/interface/organization/organization.interface";
import type { UserResult } from "@/lib/interface/user/user.interface";
import type { RolesAndPermissionResponse } from "@/lib/interface/roles-and-permissions/roles-and-permission";
import type { UserFormFields } from "@/lib/types/user.type";

import headers from "@/lib/utils/headers";
import { sessionStore } from "@/lib/utils/sessions";
import { toastError, toastSuccess } from "@/lib/ui/toast";

// Components
import Input from "@/components/Input/input";
import Search from "@/components/Search/search";
import Pagination from "@/components/Pagination/pagination";
import { Select } from "@/components/Select/select";
import SelectArray from "@/components/Select/select-array";
import Grid from "@/components/Grid/grid";
import Table from "@/components/Table/table";
import Badge from "@/components/Badge/badge";
import ModalForm from "@/components/Modal/modal-form";
import Form from "@/components/Form/form";
import Text from "@/components/Typography/Text/text";
import Button from "@/components/Button/button";
import EmptyState from "@/lib/ui/no-data";

const QUERY_KEYS = {
  users: "UserManagement",
  roles: "RoleMangement",
  organizations: "Organizatoin",
  createUser: "CreateUser",
  deleteUser: "DeleteUser",
  activityLogs: "CreateActivityLogs",
};

const PAGE_LIMIT = 20;

export default function UserManagement() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [open, setOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const [endCursor, setEndCursor] = useState<string>("");
  const [startCursor, setStartCursor] = useState<string>("");
  const [organization_id, setOrganization] = useState<string>("");
  const [role_id, setRole] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [deleteToggle, setDeleteToggle] = useState<boolean>(false);
  const token = sessionStore.get();
  const currentUserId = token?.data?.user_id;

  const onHandleAddnewToggle = () => {
    setOpen((prev) => !prev);
  };

  const onHandleCloseDelete = () => {
    setDeleteToggle(false);
    setSelectedUserId(null);
  };

  const onHandleDeleteToggle = (userId: string) => {
    setSelectedUserId(userId);
    setDeleteToggle(true);
  };

  const resetPagination = () => {
    setCurrentPage(1);
    setEndCursor("");
    setStartCursor("");
  };

  const { data, isLoading } = useFormQuery<UserResult>({
    key: [
      QUERY_KEYS.users,
      search,
      endCursor,
      startCursor,
      role_id,
      organization_id,
    ],
    url: "maintenance/users",
    headers,
    params: {
      orderBy: "created_at",
      sortBy: "asc",
      limit: PAGE_LIMIT,
      search,
      role_id,
      organization_id,
      after: endCursor,
      before: startCursor,
    },
  });

  const { data: RoleData } = useFormQuery<RolesAndPermissionResponse>({
    key: [QUERY_KEYS.roles],
    url: "maintenance/roles/",
    headers,
  });

  const { data: OrganizationData } = useFormQuery<OrganizationResult>({
    key: [QUERY_KEYS.organizations],
    url: "maintenance/organization",
    headers,
  });

  const { errors, handleSubmit, register, control } = useFormHook({
    schema: CreateUserSchema,
    defaultValues: {
      email: "",
      first_name: "",
      is_active: false,
      last_name: "",
      organization_id: "",
      role_id: "",
    },
  });

  const mutation = useFormMutation({
    key: [QUERY_KEYS.createUser],
    method: "POST",
    url: "maintenance/users",
    headers,
  });

  const activityMutation = useFormMutation({
    key: [QUERY_KEYS.activityLogs],
    method: "POST",
    url: "maintenance/activity-logs",
    headers,
  });

  const deleteMutation = useFormMutation({
    key: [QUERY_KEYS.deleteUser],
    method: "PUT",
    url: `maintenance/users/${selectedUserId ?? ""}`,
    headers,
  });

  const createActivityLog = async (
    type: "CREATE" | "DELETE",
    description: string,
  ) => {
    if (!currentUserId) return;

    try {
      await activityMutation.mutateAsync({
        type,
        description,
        user_id: currentUserId,
      });
    } catch (error) {
      // Activity logging failure should not undo a successful operation.
      console.error("Failed to create activity log:", error);
    }
  };

  const onHandleSubmit: SubmitHandler<UserFormFields> = async (data) => {
    try {
      await mutation.mutateAsync({
        email: data.email,
        first_name: data.first_name,
        last_name: data.last_name,
        organization_id: data.organization_id,
        role_id: data.role_id,
      });

      await createActivityLog(
        "CREATE",
        `User created a new user account for ${data.first_name} ${data.last_name}.`,
      );

      await queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.users],
      });

      toastSuccess({
        title: "User Created Successfully",
        body: `The user account for ${data.first_name} ${data.last_name} has been created successfully.`,
      });

      setOpen(false);
    } catch (error) {
      console.error("Failed to create user:", error);

      toastError({
        title: "Failed to Create User",
        body: "Something went wrong while creating the user account. Please try again.",
      });
    }
  };

  const onDeleteMutation = async () => {
    if (!selectedUserId || deleteMutation.isPending) {
      return;
    }

    const selectedUser = data?.data.edges.find(
      ({ node }) => node.user_id === selectedUserId,
    );

    if (!selectedUser) {
      toastError({
        title: "User Not Found",
        body: "The selected user could not be found. Please refresh and try again.",
      });

      return;
    }

    const fullname = `${selectedUser.node.Profile.first_name} ${selectedUser.node.Profile.last_name}`;

    try {
      // 1. Delete the selected user first.
      await deleteMutation.mutateAsync({});

      // 2. Refresh the user listing.
      await queryClient.invalidateQueries({
        queryKey: [QUERY_KEYS.users],
      });

      // 3. Create activity log only after successful deletion.
      await createActivityLog(
        "DELETE",
        `User deleted the account of ${fullname}.`,
      );

      // 4. Notify the user.
      toastSuccess({
        title: "User Deleted",
        body: `The user account for ${fullname} has been deleted successfully.`,
      });

      // 5. Reset pagination and close the modal.
      resetPagination();
      onHandleCloseDelete();
    } catch (error) {
      console.error("Failed to delete user:", error);

      toastError({
        title: "Deletion Failed",
        body: "Unable to delete the user. Please try again.",
      });
    }
  };

  // --------------------------------------------------
  // Search
  // --------------------------------------------------

  const onHandleSearch = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(event.currentTarget.value);
    resetPagination();
  };

  const onHandleClear = () => {
    setSearch("");
    resetPagination();
  };

  // --------------------------------------------------
  // Filters
  // --------------------------------------------------

  const onHandleOrganizationFilter = (value: string) => {
    setOrganization(value);
    resetPagination();
  };

  const onHandleRoleFilter = (value: string) => {
    setRole(value);
    resetPagination();
  };

  // --------------------------------------------------
  // Next page
  // --------------------------------------------------

  const onHandleNextPage = () => {
    const pageInfo = data?.data.pageInfo;

    if (!pageInfo?.hasNextPage || !pageInfo.endCursor) {
      return;
    }

    setStartCursor("");
    setEndCursor(pageInfo.endCursor);

    setCurrentPage((prev) => prev + 1);
  };

  // --------------------------------------------------
  // Previous page
  // --------------------------------------------------

  const onHandlePrevPage = () => {
    const pageInfo = data?.data.pageInfo;

    if (!pageInfo?.hasPrevPage || !pageInfo.startCursor) {
      return;
    }

    setEndCursor("");
    setStartCursor(pageInfo.startCursor);

    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  // --------------------------------------------------
  // Options
  // --------------------------------------------------

  const roleOptions = (RoleData?.data.edges || []).map(({ node }) => ({
    label: node.name,
    value: node.role_id,
  }));

  const organizationOptions = (OrganizationData?.data.edges || []).map(
    ({ node }) => ({
      label: node.name,
      value: node.organization_id,
    }),
  );

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <Template
      title="User Management"
      onHandleCloseToggle={onHandleAddnewToggle}
      onModalOpenToggle={open}
      modal={{
        modalTitle: "Add new user",
        handleSubmit,
        onHandleSubmit,
      }}
      modalChildren={
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <Input
            label="Email Address"
            name="email"
            register={register}
            error={errors.email}
            isRequired
          />

          <div
            style={{
              display: "flex",
              gap: 20,
            }}
          >
            <Input
              label="First Name"
              name="first_name"
              register={register}
              error={errors.first_name}
              isRequired
            />

            <Input
              label="Last Name"
              name="last_name"
              register={register}
              error={errors.last_name}
              isRequired
            />
          </div>

          <Select
            label="Role"
            name="role_id"
            control={control}
            error={errors.role_id}
            isRequired
            options={roleOptions}
          />

          <Select
            label="Organization"
            name="organization_id"
            control={control}
            error={errors.organization_id}
            isRequired
            options={organizationOptions}
          />
        </div>
      }
    >
      <div className={styles.container}>
        {/* Search and filters */}
        <Grid gap={3}>
          <Grid.Column span={1}>
            <Search
              onChange={onHandleSearch}
              value={search}
              onClear={onHandleClear}
            />
          </Grid.Column>

          <Grid.Column span={1}>
            <SelectArray
              value={organization_id}
              label="Organizations"
              options={organizationOptions}
              name="organization_id"
              onSelect={onHandleOrganizationFilter}
            />
          </Grid.Column>

          <Grid.Column span={1}>
            <SelectArray
              value={role_id}
              label="Role"
              options={roleOptions}
              name="role_id"
              onSelect={onHandleRoleFilter}
            />
          </Grid.Column>
        </Grid>

        {/* User table */}
        {isLoading ? (
          <div className={styles.empty_state}>
            <Text size="md">Loading users...</Text>
          </div>
        ) : data?.data.totalCount === 0 || !data?.data.edges?.length ? (
          <EmptyState
            title="No data found"
            description="There is currently no data to display."
          />
        ) : (
          <Table>
            <Table.Header>
              <Table.Row>
                <Table.Head>Name</Table.Head>
                <Table.Head>Email</Table.Head>
                <Table.Head>Status</Table.Head>
                <Table.Head>Organization</Table.Head>
                <Table.Head>Actions</Table.Head>
              </Table.Row>
            </Table.Header>

            <Table.Body>
              {data.data.edges.map(({ node }) => {
                const { user_id, email, Profile, is_active, organization } =
                  node;

                const fullname = `${Profile.first_name} ${Profile.last_name}`;

                return (
                  <Table.Row key={user_id}>
                    <Table.Cell>{fullname}</Table.Cell>

                    <Table.Cell>{email}</Table.Cell>

                    <Table.Cell>
                      {is_active ? (
                        <Badge size="md" variant="success">
                          Active
                        </Badge>
                      ) : (
                        <Badge size="md" variant="default">
                          Inactive
                        </Badge>
                      )}
                    </Table.Cell>

                    <Table.Cell>{organization?.name || "—"}</Table.Cell>

                    <Table.Cell>
                      <div className={styles.actions}>
                        {/* View user */}
                        <button
                          type="button"
                          aria-label={`View ${fullname}`}
                          title="View user"
                          onClick={() =>
                            router.push(
                              `/dashboard/system-maintenance/user-management/${user_id}?activeTab=Activity%20Logs`,
                            )
                          }
                        >
                          <TbEye size={18} />
                        </button>

                        {/* Delete user */}
                        <button
                          type="button"
                          aria-label={`Delete ${fullname}`}
                          title="Delete user"
                          onClick={() => onHandleDeleteToggle(user_id)}
                          disabled={deleteMutation.isPending}
                        >
                          <TbTrash size={18} />
                        </button>
                      </div>
                    </Table.Cell>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table>
        )}

        {deleteToggle && selectedUserId && (
          <ModalForm
            title="Delete User"
            onHandleCloseToggle={onHandleCloseDelete}
          >
            <Form onSubmit={onDeleteMutation}>
              <Text size="md" style={{ fontWeight: "400" }}>
                This action is permanent and cannot be undone. The user account
                and its associated information will be permanently deleted.
              </Text>

              <div className={styles.model_footer}>
                <Button
                  type="button"
                  onClick={onHandleCloseDelete}
                  size="sm"
                  variant="neutral"
                  types="outline"
                  disabled={deleteMutation.isPending}
                >
                  <Text size="sm">Cancel</Text>
                </Button>

                <Button
                  type="submit"
                  size="sm"
                  variant="danger"
                  disabled={deleteMutation.isPending}
                >
                  <Text size="sm">
                    {deleteMutation.isPending
                      ? "Deleting..."
                      : "Confirm Delete"}
                  </Text>
                </Button>
              </div>
            </Form>
          </ModalForm>
        )}

        <Pagination
          pageSize={PAGE_LIMIT}
          currentPage={currentPage}
          totalItems={data?.data.totalCount || 0}
          currentItems={data?.data.edges.length || 0}
          hasNextPage={data?.data.pageInfo.hasNextPage || false}
          hasPrevPage={data?.data.pageInfo.hasPrevPage || false}
          onNext={onHandleNextPage}
          onPrev={onHandlePrevPage}
        />
      </div>
    </Template>
  );
}
