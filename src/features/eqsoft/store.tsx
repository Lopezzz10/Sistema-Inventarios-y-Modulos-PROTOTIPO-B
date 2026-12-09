import { createContext, useContext, type ReactNode } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { initialData, type AppData } from "./model";
const Store = createContext<ReturnType<typeof useLocalStorage<AppData>> | null>(null);
export function EqsoftProvider({ children }: { children: ReactNode }) {
  const store = useLocalStorage("eqsoft-data-v2", initialData);
  return <Store.Provider value={store}>{children}</Store.Provider>;
}
export function useEqsoft() {
  const store = useContext(Store);
  if (!store) throw new Error("EQSOFT requiere su proveedor de estado.");
  return { ...store, data: store.value, setData: store.update };
}
