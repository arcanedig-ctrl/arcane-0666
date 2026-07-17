import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { useSession } from "../hooks/use-session";

export function useSellerMe() {
  const { isAuthed } = useSession();
  return useQuery(orpc.seller.me.queryOptions({ enabled: isAuthed }));
}

export function useMyProducts() {
  const { isAuthed } = useSession();
  return useQuery(orpc.seller.myProducts.queryOptions({ enabled: isAuthed }));
}

export function useSellerOrders() {
  const { isAuthed } = useSession();
  return useQuery(orpc.seller.myOrders.queryOptions({ enabled: isAuthed }));
}

function useSellerInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: orpc.seller.me.key() });
}

export function useSaveProfile() {
  const invalidate = useSellerInvalidate();
  return useMutation(orpc.seller.saveProfile.mutationOptions({ onSuccess: invalidate }));
}

export function useActivateSeller() {
  const invalidate = useSellerInvalidate();
  return useMutation(orpc.seller.activate.mutationOptions({ onSuccess: invalidate }));
}

function useProductsInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: orpc.seller.myProducts.key() });
}

export function useCreateProduct() {
  const invalidate = useProductsInvalidate();
  return useMutation(orpc.seller.createProduct.mutationOptions({ onSuccess: invalidate }));
}

export function useUpdateProduct() {
  const invalidate = useProductsInvalidate();
  return useMutation(orpc.seller.updateProduct.mutationOptions({ onSuccess: invalidate }));
}

export function useDeleteProduct() {
  const invalidate = useProductsInvalidate();
  return useMutation(orpc.seller.deleteProduct.mutationOptions({ onSuccess: invalidate }));
}

export function useFulfillItem() {
  const qc = useQueryClient();
  return useMutation(
    orpc.seller.fulfillItem.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.seller.myOrders.key() }),
    }),
  );
}
