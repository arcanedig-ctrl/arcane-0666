import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { useSession } from "../hooks/use-session";

export function useAdminStats() {
  const { isAdmin } = useSession();
  return useQuery(orpc.admin.stats.queryOptions({ enabled: isAdmin }));
}

export function useAdminUsers() {
  const { isAdmin } = useSession();
  return useQuery(orpc.admin.users.queryOptions({ enabled: isAdmin }));
}

export function useAdminSellers() {
  const { isAdmin } = useSession();
  return useQuery(orpc.admin.sellers.queryOptions({ enabled: isAdmin }));
}

export function useAdminProducts() {
  const { isAdmin } = useSession();
  return useQuery(orpc.admin.products.queryOptions({ enabled: isAdmin }));
}

export function useAdminOrders() {
  const { isAdmin } = useSession();
  return useQuery(orpc.admin.orders.queryOptions({ enabled: isAdmin }));
}

export function useSetRole() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.setRole.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.admin.users.key() }),
    }),
  );
}

export function useSetFeatured() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.setFeatured.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.admin.products.key() }),
    }),
  );
}

export function useRemoveProductAdmin() {
  const qc = useQueryClient();
  return useMutation(
    orpc.admin.removeProduct.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.admin.products.key() }),
    }),
  );
}
