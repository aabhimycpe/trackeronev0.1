import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
  getListUsersQueryKey,
  ApiError,
  type User,
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, KeyRound, Trash2 } from "lucide-react";

type Role = "superadmin" | "user";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useListUsers();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users</h1>
          <p className="text-muted-foreground">
            Create and manage accounts that can access the tracker.
          </p>
        </div>
        <CreateUserDialog onCreated={invalidate} />
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10">
                  <Spinner className="h-5 w-5 mx-auto" />
                </TableCell>
              </TableRow>
            )}
            {!isLoading && users?.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                  No users yet.
                </TableCell>
              </TableRow>
            )}
            {users?.map((u) => (
              <UserRow
                key={u.id}
                user={u}
                isSelf={currentUser?.id === u.id}
                onChanged={invalidate}
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );

  function UserRow({
    user,
    isSelf,
    onChanged,
  }: {
    user: User;
    isSelf: boolean;
    onChanged: () => void;
  }) {
    const updateUser = useUpdateUser();
    const deleteUser = useDeleteUser();

    const setRole = (role: Role) => {
      updateUser.mutate(
        { id: user.id, data: { role } },
        {
          onSuccess: () => {
            onChanged();
            toast({ title: "Role updated", description: `${user.username} is now ${role}.` });
          },
          onError: () => toast({ title: "Could not update role", variant: "destructive" }),
        }
      );
    };

    const toggleActive = () => {
      updateUser.mutate(
        { id: user.id, data: { isActive: !user.isActive } },
        {
          onSuccess: () => {
            onChanged();
            toast({
              title: user.isActive ? "User deactivated" : "User activated",
            });
          },
          onError: () => toast({ title: "Could not update user", variant: "destructive" }),
        }
      );
    };

    const handleDelete = () => {
      deleteUser.mutate(
        { id: user.id },
        {
          onSuccess: () => {
            onChanged();
            toast({ title: "User deleted" });
          },
          onError: () => toast({ title: "Could not delete user", variant: "destructive" }),
        }
      );
    };

    return (
      <TableRow>
        <TableCell className="font-medium">{user.username}</TableCell>
        <TableCell>
          <Select
            value={user.role}
            onValueChange={(v) => setRole(v as Role)}
            disabled={isSelf || updateUser.isPending}
          >
            <SelectTrigger className="h-8 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="user">User</SelectItem>
              <SelectItem value="superadmin">Super Admin</SelectItem>
            </SelectContent>
          </Select>
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-2">
            <Badge variant={user.isActive ? "default" : "secondary"}>
              {user.isActive ? "Active" : "Inactive"}
            </Badge>
            {user.mustChangePassword && (
              <Badge variant="outline" className="text-amber-600 border-amber-300">
                Pending reset
              </Badge>
            )}
          </div>
        </TableCell>
        <TableCell className="text-muted-foreground">
          {new Date(user.createdAt).toLocaleDateString()}
        </TableCell>
        <TableCell>
          <div className="flex items-center justify-end gap-2">
            <ResetPasswordDialog user={user} onReset={onChanged} />
            {!isSelf && (
              <Button
                variant="outline"
                size="sm"
                onClick={toggleActive}
                disabled={updateUser.isPending}
              >
                {user.isActive ? "Deactivate" : "Activate"}
              </Button>
            )}
            {!isSelf && (
              <DeleteUserButton onConfirm={handleDelete} pending={deleteUser.isPending} username={user.username} />
            )}
          </div>
        </TableCell>
      </TableRow>
    );
  }

  function DeleteUserButton({
    onConfirm,
    pending,
    username,
  }: {
    onConfirm: () => void;
    pending: boolean;
    username: string;
  }) {
    const [open, setOpen] = useState(false);
    return (
      <AlertDialog open={open} onOpenChange={setOpen}>
        <Button
          variant="ghost"
          size="icon"
          className="text-destructive hover:text-destructive"
          onClick={() => setOpen(true)}
          aria-label="Delete user"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {username}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the account. They will no longer be able to sign in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={onConfirm}
              disabled={pending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  function ResetPasswordDialog({ user, onReset }: { user: User; onReset: () => void }) {
    const updateUser = useUpdateUser();
    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);

    const submit = (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (password.length < 8) {
        setError("Temporary password must be at least 8 characters.");
        return;
      }
      updateUser.mutate(
        { id: user.id, data: { password } },
        {
          onSuccess: () => {
            setOpen(false);
            setPassword("");
            onReset();
            toast({
              title: "Password reset",
              description: `${user.username} must set a new password at next sign in.`,
            });
          },
          onError: () => setError("Could not reset password."),
        }
      );
    };

    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
          <KeyRound className="h-3.5 w-3.5 mr-1" />
          Reset
        </Button>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Set a temporary password for {user.username}. They'll be required to change it on
              their next sign in.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-password">Temporary password</Label>
              <Input
                id="reset-password"
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={updateUser.isPending}>
                {updateUser.isPending ? <Spinner className="h-4 w-4" /> : "Set temporary password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    );
  }

  function CreateUserDialog({ onCreated }: { onCreated: () => void }) {
    const createUser = useCreateUser();
    const [open, setOpen] = useState(false);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState<Role>("user");
    const [error, setError] = useState<string | null>(null);

    const reset = () => {
      setUsername("");
      setPassword("");
      setRole("user");
      setError(null);
    };

    const submit = (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      if (password.length < 8) {
        setError("Temporary password must be at least 8 characters.");
        return;
      }
      createUser.mutate(
        { data: { username: username.trim(), password, role } },
        {
          onSuccess: () => {
            setOpen(false);
            reset();
            onCreated();
            toast({ title: "User created", description: `${username.trim()} can now sign in.` });
          },
          onError: (err) => {
            if (err instanceof ApiError && err.status === 409) {
              setError("A user with that email already exists.");
            } else {
              setError("Could not create user.");
            }
          },
        }
      );
    };

    return (
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) reset();
        }}
      >
        <Button onClick={() => setOpen(true)}>
          <UserPlus className="h-4 w-4 mr-2" />
          Add user
        </Button>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a user</DialogTitle>
            <DialogDescription>
              Enter the person's email and a temporary password. They'll set their own password on
              first sign in.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-username">Email (used as username)</Label>
              <Input
                id="new-username"
                type="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="person@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">Temporary password</Label>
              <Input
                id="new-password"
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-role">Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                <SelectTrigger id="new-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="superadmin">Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button type="submit" disabled={createUser.isPending}>
                {createUser.isPending ? <Spinner className="h-4 w-4" /> : "Create user"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    );
  }
}
