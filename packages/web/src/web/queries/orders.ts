import { useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";
import { useSession } from "../hooks/use-session";

export function useMyOrders() {
  const { isAuthed } = useSession();
  return useQuery(orpc.orders.mine.queryOptions({ enabled: isAuthed }));
}

export function useOrder(id: number) {
  return useQuery(orpc.orders.get.queryOptions({ input: { id }, enabled: id > 0 }));
}
