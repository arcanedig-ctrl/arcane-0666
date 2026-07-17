import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { useSession } from "../hooks/use-session";

export function useFavorites() {
  const { isAuthed } = useSession();
  return useQuery(orpc.favorites.list.queryOptions({ enabled: isAuthed }));
}

export function useFavoriteIds() {
  const { isAuthed } = useSession();
  return useQuery(orpc.favorites.ids.queryOptions({ enabled: isAuthed }));
}

export function useToggleFavorite() {
  const qc = useQueryClient();
  return useMutation(
    orpc.favorites.toggle.mutationOptions({
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: orpc.favorites.ids.key() });
        qc.invalidateQueries({ queryKey: orpc.favorites.list.key() });
      },
    }),
  );
}

export function useAddReview() {
  const qc = useQueryClient();
  return useMutation(
    orpc.reviews.add.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.catalog.product.key() }),
    }),
  );
}
