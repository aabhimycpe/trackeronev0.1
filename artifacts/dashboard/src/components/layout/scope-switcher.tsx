import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
  useCreateTracker,
  useUpdateTracker,
  useDeleteTracker,
  getListProductsQueryKey,
  getListTrackersQueryKey,
  ApiError,
  type Product,
  type Tracker,
} from "@workspace/api-client-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Box, GitBranch, MoreVertical, Plus, Pencil, Trash2 } from "lucide-react";
import { useProduct } from "@/lib/product-context";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/hooks/use-toast";

type Mode = "add" | "rename";

function EntityDialog({
  open,
  onClose,
  mode,
  kind,
  initialName,
  initialDescription,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  mode: Mode;
  kind: "product" | "tracker";
  initialName: string;
  initialDescription: string;
  pending: boolean;
  onSubmit: (name: string, description: string) => void;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setDescription(initialDescription);
    }
  }, [open, initialName, initialDescription]);

  const title =
    mode === "add"
      ? kind === "product"
        ? "Add product"
        : "Add tracker"
      : kind === "product"
        ? "Rename product"
        : "Rename tracker";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md" data-testid={`dialog-${kind}-${mode}`}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {kind === "product"
              ? "Products group trackers, features, team and imports."
              : "Trackers hold an independent set of requirements."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="entity-name">Name</Label>
            <Input
              id="entity-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === "product" ? "e.g. Assure Pro" : "e.g. Requirements Tracker"}
              data-testid={`input-${kind}-name`}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entity-description">Description (optional)</Label>
            <Input
              id="entity-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              data-testid={`input-${kind}-description`}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={pending || name.trim().length === 0}
            onClick={() => onSubmit(name.trim(), description.trim())}
            data-testid={`button-${kind}-${mode}-submit`}
          >
            {mode === "add" ? "Create" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ManageMenu({
  kind,
  onAdd,
  onRename,
  onDelete,
  renameDisabled = false,
  deleteDisabled = false,
}: {
  kind: "product" | "tracker";
  onAdd: () => void;
  onRename: () => void;
  onDelete: () => void;
  renameDisabled?: boolean;
  deleteDisabled?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-9 w-9 p-0"
          data-testid={`button-manage-${kind}`}
          aria-label={`Manage ${kind}`}
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={onAdd} data-testid={`menu-add-${kind}`}>
          <Plus className="h-4 w-4 mr-2" />
          Add {kind}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onRename}
          disabled={renameDisabled}
          data-testid={`menu-rename-${kind}`}
        >
          <Pencil className="h-4 w-4 mr-2" />
          Rename {kind}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onDelete}
          disabled={deleteDisabled}
          className="text-destructive focus:text-destructive"
          data-testid={`menu-delete-${kind}`}
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete {kind}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ScopeSwitcher() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === "superadmin";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const {
    products,
    trackers,
    product,
    tracker,
    productId,
    trackerId,
    trackerSelection,
    isAllTrackers,
    setProductId,
    setTrackerId,
  } = useProduct();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const createTracker = useCreateTracker();
  const updateTracker = useUpdateTracker();
  const deleteTracker = useDeleteTracker();

  const [productDialog, setProductDialog] = useState<Mode | null>(null);
  const [trackerDialog, setTrackerDialog] = useState<Mode | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [deletingTracker, setDeletingTracker] = useState<Tracker | null>(null);

  const invalidateProducts = () =>
    queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
  const invalidateTrackers = () =>
    queryClient.invalidateQueries({ queryKey: getListTrackersQueryKey(productId) });

  const errorMessage = (err: unknown, fallback: string): string => {
    if (err instanceof ApiError) {
      const detail =
        err.data && typeof err.data === "object" && "error" in err.data
          ? String((err.data as { error?: unknown }).error ?? "")
          : "";
      return detail || fallback;
    }
    return fallback;
  };

  const handleAddProduct = (name: string, description: string) => {
    createProduct.mutate(
      { data: { name, description: description || undefined } },
      {
        onSuccess: async (created) => {
          await invalidateProducts();
          // A newly created product is always safe to switch to.
          setProductId(created.id);
          setProductDialog(null);
          toast({ title: "Product created", description: created.name });
        },
        onError: (err) =>
          toast({
            title: "Could not create product",
            description: errorMessage(err, "Please try again."),
            variant: "destructive",
          }),
      }
    );
  };

  const handleRenameProduct = (name: string, description: string) => {
    updateProduct.mutate(
      { id: productId, data: { name, description: description || null } },
      {
        onSuccess: async () => {
          await invalidateProducts();
          setProductDialog(null);
          toast({ title: "Product updated" });
        },
        onError: (err) =>
          toast({
            title: "Could not update product",
            description: errorMessage(err, "Please try again."),
            variant: "destructive",
          }),
      }
    );
  };

  const handleDeleteProduct = () => {
    if (!deletingProduct) return;
    deleteProduct.mutate(
      { id: deletingProduct.id },
      {
        onSuccess: async () => {
          const remaining = products.filter((p) => p.id !== deletingProduct.id);
          setDeletingProduct(null);
          if (remaining.length > 0) setProductId(remaining[0].id);
          await invalidateProducts();
          toast({ title: "Product deleted" });
        },
        onError: (err) => {
          setDeletingProduct(null);
          toast({
            title: "Could not delete product",
            description: errorMessage(err, "You cannot delete the last product."),
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleAddTracker = (name: string, description: string) => {
    const submitProductId = productId;
    createTracker.mutate(
      { id: submitProductId, data: { name, description: description || undefined } },
      {
        onSuccess: async (created) => {
          await queryClient.invalidateQueries({
            queryKey: getListTrackersQueryKey(submitProductId),
          });
          // Only switch to the new tracker if the user is still on the product
          // it belongs to (they may have changed scope while this was in flight).
          if (submitProductId === productId) setTrackerId(created.id);
          setTrackerDialog(null);
          toast({ title: "Tracker created", description: created.name });
        },
        onError: (err) =>
          toast({
            title: "Could not create tracker",
            description: errorMessage(err, "Please try again."),
            variant: "destructive",
          }),
      }
    );
  };

  const handleRenameTracker = (name: string, description: string) => {
    updateTracker.mutate(
      { id: trackerId, data: { name, description: description || null } },
      {
        onSuccess: async () => {
          await invalidateTrackers();
          setTrackerDialog(null);
          toast({ title: "Tracker updated" });
        },
        onError: (err) =>
          toast({
            title: "Could not update tracker",
            description: errorMessage(err, "Please try again."),
            variant: "destructive",
          }),
      }
    );
  };

  const handleDeleteTracker = () => {
    if (!deletingTracker) return;
    deleteTracker.mutate(
      { id: deletingTracker.id },
      {
        onSuccess: async () => {
          const remaining = trackers.filter((t) => t.id !== deletingTracker.id);
          setDeletingTracker(null);
          if (remaining.length > 0) setTrackerId(remaining[0].id);
          await invalidateTrackers();
          toast({ title: "Tracker deleted" });
        },
        onError: (err) => {
          setDeletingTracker(null);
          toast({
            title: "Could not delete tracker",
            description: errorMessage(err, "You cannot delete the last tracker."),
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <div className="flex items-center gap-2" data-testid="scope-switcher">
      <div className="flex items-center gap-1">
        <Box className="h-4 w-4 text-muted-foreground" />
        <Select value={String(productId)} onValueChange={(v) => setProductId(Number(v))}>
          <SelectTrigger className="h-9 w-44 text-sm" data-testid="select-product">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {products.map((p) => (
              <SelectItem key={p.id} value={String(p.id)}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isSuperadmin && (
          <ManageMenu
            kind="product"
            onAdd={() => setProductDialog("add")}
            onRename={() => setProductDialog("rename")}
            onDelete={() => setDeletingProduct(product)}
          />
        )}
      </div>

      <span className="text-muted-foreground">/</span>

      <div className="flex items-center gap-1">
        <GitBranch className="h-4 w-4 text-muted-foreground" />
        <Select
          value={isAllTrackers ? "all" : String(trackerSelection)}
          onValueChange={(v) => setTrackerId(v === "all" ? "all" : Number(v))}
        >
          <SelectTrigger className="h-9 w-48 text-sm" data-testid="select-tracker">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="select-tracker-all">
              All trackers
            </SelectItem>
            {trackers.map((t) => (
              <SelectItem key={t.id} value={String(t.id)}>
                {t.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isSuperadmin && (
          <ManageMenu
            kind="tracker"
            onAdd={() => setTrackerDialog("add")}
            onRename={() => setTrackerDialog("rename")}
            onDelete={() => setDeletingTracker(tracker)}
            renameDisabled={isAllTrackers}
            deleteDisabled={isAllTrackers}
          />
        )}
      </div>

      {productDialog && (
        <EntityDialog
          open
          onClose={() => setProductDialog(null)}
          mode={productDialog}
          kind="product"
          initialName={productDialog === "rename" ? product.name : ""}
          initialDescription={
            productDialog === "rename" ? product.description ?? "" : ""
          }
          pending={createProduct.isPending || updateProduct.isPending}
          onSubmit={productDialog === "add" ? handleAddProduct : handleRenameProduct}
        />
      )}

      {trackerDialog && (
        <EntityDialog
          open
          onClose={() => setTrackerDialog(null)}
          mode={trackerDialog}
          kind="tracker"
          initialName={trackerDialog === "rename" ? tracker.name : ""}
          initialDescription={
            trackerDialog === "rename" ? tracker.description ?? "" : ""
          }
          pending={createTracker.isPending || updateTracker.isPending}
          onSubmit={trackerDialog === "add" ? handleAddTracker : handleRenameTracker}
        />
      )}

      <AlertDialog
        open={deletingProduct !== null}
        onOpenChange={(o) => !o && setDeletingProduct(null)}
      >
        <AlertDialogContent data-testid="dialog-confirm-delete-product">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deletingProduct?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the product and all of its trackers, features,
              team members and import history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteProduct}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-product"
            >
              Delete product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={deletingTracker !== null}
        onOpenChange={(o) => !o && setDeletingTracker(null)}
      >
        <AlertDialogContent data-testid="dialog-confirm-delete-tracker">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deletingTracker?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the tracker and all of its features and custom
              columns. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteTracker}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete-tracker"
            >
              Delete tracker
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
