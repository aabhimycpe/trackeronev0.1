import { useMemo, useState, useEffect } from "react";
import {
  useListTeamMembers,
  useCreateTeamMember,
  useUpdateTeamMember,
  useDeleteTeamMember,
  useGetTeamInsights,
  getListTeamMembersQueryKey,
  getGetTeamInsightsQueryKey,
  type GetTeamInsightsParams,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, Pencil, Trash2, Users, ClipboardList, UserCheck } from "lucide-react";
import { FilterBar } from "@/components/filter-bar";
import { useFilters } from "@/hooks/use-filters";
import { useProduct } from "@/lib/product-context";

const memberFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  role: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
});

type MemberFormValues = z.infer<typeof memberFormSchema>;

interface TeamMember {
  id: number;
  name: string;
  role?: string | null;
  email?: string | null;
  createdAt: string;
}

function MemberDialog({
  open,
  onClose,
  member,
}: {
  open: boolean;
  onClose: () => void;
  member: TeamMember | null;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { productId } = useProduct();
  const createMember = useCreateTeamMember();
  const updateMember = useUpdateTeamMember();

  const form = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: {
      name: member?.name ?? "",
      role: member?.role ?? "",
      email: member?.email ?? "",
    },
  });

  useEffect(() => {
    form.reset({
      name: member?.name ?? "",
      role: member?.role ?? "",
      email: member?.email ?? "",
    });
  }, [member, open]);

  const isEditing = !!member;

  const onSubmit = (values: MemberFormValues) => {
    if (isEditing && member) {
      updateMember.mutate(
        {
          id: member.id,
          data: {
            name: values.name,
            role: values.role || undefined,
            email: values.email || undefined,
          },
          params: { productId },
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTeamMembersQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetTeamInsightsQueryKey() });
            toast({ title: "Team member updated" });
            onClose();
          },
          onError: () => toast({ title: "Failed to update", variant: "destructive" }),
        }
      );
    } else {
      createMember.mutate(
        {
          data: {
            productId,
            name: values.name,
            role: values.role || undefined,
            email: values.email || undefined,
          },
        },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTeamMembersQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetTeamInsightsQueryKey() });
            toast({ title: "Team member added" });
            onClose();
          },
          onError: () => toast({ title: "Failed to add member", variant: "destructive" }),
        }
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md" data-testid="dialog-member-form">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Team Member" : "Add Team Member"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Full name" {...field} data-testid="input-member-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Product Manager" {...field} data-testid="input-member-role" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="email@trackerone.ai" type="email" {...field} data-testid="input-member-email" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMember.isPending || updateMember.isPending}
                data-testid="button-member-submit"
              >
                {isEditing ? "Save Changes" : "Add Member"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function TeamInsightsSection() {
  const { filters } = useFilters();
  const { productId } = useProduct();

  const params = useMemo<GetTeamInsightsParams>(
    () => ({
      productId,
      category: filters.category || undefined,
      phase: filters.phase || undefined,
    }),
    [productId, filters.category, filters.phase]
  );

  const { data: insights, isLoading } = useGetTeamInsights(params, {
    query: { queryKey: getGetTeamInsightsQueryKey(params) },
  });

  const totalAssigned = (insights ?? []).reduce((sum, m) => sum + m.totalAssigned, 0);
  const activeMembers = (insights ?? []).filter((m) => m.totalAssigned > 0).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="rounded-lg bg-primary p-2.5">
              <ClipboardList className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold tracking-tight" data-testid="insight-total-assigned">
                {totalAssigned.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">Assignments in view</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="rounded-lg bg-green-500 p-2.5">
              <UserCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold tracking-tight" data-testid="insight-active-members">
                {activeMembers.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">Members with assignments</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="rounded-lg bg-amber-500 p-2.5">
              <Users className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-2xl font-bold tracking-tight" data-testid="insight-total-members">
                {(insights ?? []).length.toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground">Total team members</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <FilterBar show={["category", "phase"]} />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ClipboardList className="h-4 w-4 text-primary" />
            Workload by Member
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !insights || insights.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No team members to show.
            </div>
          ) : (
            <div className="space-y-3">
              {[...insights]
                .sort((a, b) => b.totalAssigned - a.totalAssigned)
                .map((member) => {
                  const moduleCounts = member.assignments.reduce<Record<string, number>>(
                    (acc, a) => {
                      acc[a.module] = (acc[a.module] ?? 0) + 1;
                      return acc;
                    },
                    {}
                  );
                  const topModules = Object.entries(moduleCounts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5);
                  return (
                    <div
                      key={member.id}
                      className="flex items-start justify-between gap-4 rounded-lg border p-4"
                      data-testid={`insight-member-${member.id}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{member.name}</span>
                          {member.role && (
                            <span className="text-xs text-muted-foreground">{member.role}</span>
                          )}
                        </div>
                        {topModules.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {topModules.map(([mod, count]) => (
                              <Badge key={mod} variant="secondary" className="text-[11px] font-normal">
                                {mod} · {count}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-xs text-muted-foreground">
                            No assignments matching filters
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className="text-2xl font-bold tabular-nums leading-none"
                          data-testid={`insight-count-${member.id}`}
                        >
                          {member.totalAssigned}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-1">features</p>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function TeamPage() {
  const { productId } = useProduct();
  const listParams = { productId };
  const { data: members, isLoading } = useListTeamMembers(listParams, {
    query: { queryKey: getListTeamMembersQueryKey(listParams) },
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const deleteMember = useDeleteTeamMember();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleAdd = () => {
    setEditingMember(null);
    setDialogOpen(true);
  };

  const handleEdit = (member: TeamMember) => {
    setEditingMember(member);
    setDialogOpen(true);
  };

  const handleDelete = () => {
    if (!deletingId) return;
    deleteMember.mutate(
      { id: deletingId, params: { productId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTeamMembersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetTeamInsightsQueryKey() });
          toast({ title: "Team member removed" });
          setDeletingId(null);
        },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-6" data-testid="page-team">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team Members</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage team members and their assignments
          </p>
        </div>
        <Button onClick={handleAdd} className="gap-2" data-testid="button-add-member">
          <PlusCircle className="h-4 w-4" />
          Add Member
        </Button>
      </div>

      <TeamInsightsSection />

      <div className="rounded-lg border bg-card overflow-hidden">
        {isLoading ? (
          <div className="divide-y">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-6 py-4">
                <Skeleton className="h-9 w-9 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            ))}
          </div>
        ) : !members || members.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
            <Users className="h-10 w-10 opacity-30" />
            <p className="text-sm">No team members yet. Add one to get started.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left px-6 py-3 font-semibold text-xs uppercase tracking-wide text-muted-foreground">Name</th>
                <th className="text-left px-6 py-3 font-semibold text-xs uppercase tracking-wide text-muted-foreground">Role</th>
                <th className="text-left px-6 py-3 font-semibold text-xs uppercase tracking-wide text-muted-foreground">Email</th>
                <th className="text-left px-6 py-3 font-semibold text-xs uppercase tracking-wide text-muted-foreground">Added</th>
                <th className="text-right px-6 py-3 font-semibold text-xs uppercase tracking-wide text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {members.map((member) => (
                <tr key={member.id} className="hover:bg-muted/30 transition-colors" data-testid={`row-member-${member.id}`}>
                  <td className="px-6 py-3 font-medium">{member.name}</td>
                  <td className="px-6 py-3 text-muted-foreground">{member.role ?? "—"}</td>
                  <td className="px-6 py-3 text-muted-foreground">{member.email ?? "—"}</td>
                  <td className="px-6 py-3 text-muted-foreground text-xs">
                    {new Date(member.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(member as TeamMember)}
                        className="h-8 w-8 p-0"
                        data-testid={`button-edit-member-${member.id}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingId(member.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                        data-testid={`button-delete-member-${member.id}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <MemberDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditingMember(null); }}
        member={editingMember}
      />

      <AlertDialog open={deletingId !== null} onOpenChange={(o) => !o && setDeletingId(null)}>
        <AlertDialogContent data-testid="dialog-confirm-delete">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove team member?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the team member and all their feature assignments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
