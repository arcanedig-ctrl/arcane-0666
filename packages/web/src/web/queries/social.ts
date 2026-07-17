import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { useSession } from "../hooks/use-session";

export function useSocialConnections() {
  const { isAuthed } = useSession();
  return useQuery(orpc.social.connections.queryOptions({ enabled: isAuthed }));
}

export function useSocialHistory() {
  const { isAuthed } = useSession();
  return useQuery(orpc.social.history.queryOptions({ enabled: isAuthed }));
}

function useSocialInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: orpc.social.connections.key() });
}

export function useSaveConnection() {
  const invalidate = useSocialInvalidate();
  return useMutation(orpc.social.saveConnection.mutationOptions({ onSuccess: invalidate }));
}

export function useDeleteConnection() {
  const invalidate = useSocialInvalidate();
  return useMutation(orpc.social.deleteConnection.mutationOptions({ onSuccess: invalidate }));
}

export function usePublishPost() {
  const qc = useQueryClient();
  return useMutation(
    orpc.social.publish.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.social.history.key() }),
    }),
  );
}
