import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { useSession } from "../hooks/use-session";

export function useCart() {
  const { isAuthed } = useSession();
  return useQuery(orpc.cart.get.queryOptions({ enabled: isAuthed }));
}

export function useCartCount() {
  const { isAuthed } = useSession();
  return useQuery(orpc.cart.count.queryOptions({ enabled: isAuthed }));
}

function useCartInvalidate() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: orpc.cart.get.key() });
    qc.invalidateQueries({ queryKey: orpc.cart.count.key() });
  };
}

export function useAddToCart() {
  const invalidate = useCartInvalidate();
  return useMutation(orpc.cart.add.mutationOptions({ onSuccess: invalidate }));
}

export function useSetCartQty() {
  const invalidate = useCartInvalidate();
  return useMutation(orpc.cart.setQty.mutationOptions({ onSuccess: invalidate }));
}

export function useRemoveCartItem() {
  const invalidate = useCartInvalidate();
  return useMutation(orpc.cart.remove.mutationOptions({ onSuccess: invalidate }));
}

export function useCheckout() {
  // Cart stays intact until Stripe confirms payment (see useConfirmPayment).
  return useMutation(orpc.cart.checkout.mutationOptions());
}

export function useConfirmPayment() {
  const invalidate = useCartInvalidate();
  return useMutation(
    orpc.cart.confirmPayment.mutationOptions({ onSuccess: invalidate }),
  );
}
