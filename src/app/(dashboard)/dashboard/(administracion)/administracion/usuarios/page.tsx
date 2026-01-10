import { requireAdmin } from "@/core/auth/guards";
import { getUsers } from "@/modules/users/actions";
import { UsersTable } from "@/modules/users/components/users-table";
import { validateUsersParams } from "@/shared/lib/searchparams";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // await requireAdmin(); // Handled by layout
  const params = await searchParams;
  const validatedParams = validateUsersParams(params);

  const { users, totalCount, pageCount } = await getUsers(validatedParams);

  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6">
      <div className="flex flex-col gap-2 px-6">
        <h1 className="text-3xl font-bold tracking-tight">Gestión de usuarios</h1>
        <p className="text-muted-foreground">Gestión de usuarios</p>
      </div>
      <UsersTable
        initialData={users as any}
        totalCount={totalCount}
        pageCount={pageCount}
      />
    </div>
  );
}


