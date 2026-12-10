import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { initialData, demoData, type AppData } from "./model";
const Store = createContext<ReturnType<typeof useLocalStorage<AppData>> | null>(null);
export function EqsoftProvider({ children }: { children: ReactNode }) {
  // NUEVO: clave v3 para que los navegadores con datos v2 (anteriores al restaurante) carguen demoData.
  const raw = useLocalStorage("eqsoft-data-v3", demoData);
  // NUEVO: datos guardados antes de existir las compras no traen "purchases"; se completan aquí.
  const store = useMemo(
    () => ({
      ...raw,
      value: {
        ...raw.value,
        purchases: raw.value.purchases ?? [],
        cashSessions: raw.value.cashSessions ?? [],
        suppliers: raw.value.suppliers ?? initialData.suppliers,
        expenses: raw.value.expenses ?? initialData.expenses,
        expenseCategories: raw.value.expenseCategories ?? initialData.expenseCategories,
        restaurantTables: raw.value.restaurantTables ?? initialData.restaurantTables,
        restaurantOrders: raw.value.restaurantOrders ?? [],
      },
    }),
    [raw.value, raw.ready, raw.storageError, raw.update],
  );
  return <Store.Provider value={store}>{children}</Store.Provider>;
}
export function useEqsoft() {
  const store = useContext(Store);
  if (!store) throw new Error("EQSOFT requiere su proveedor de estado.");
  return { ...store, data: store.value, setData: store.update };
}
