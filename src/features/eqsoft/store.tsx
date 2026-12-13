import { createContext, useContext, useMemo, type ReactNode } from "react";
import { defaultModuleState, sanitizeModuleState, setModuleEnabled, type ModuleState } from "./modules"; // NUEVO
import type { Role } from "./auth"; // NUEVO
import { useLocalStorage } from "@/hooks/use-local-storage";
import { initialData, demoData, withRestaurantDishes, type AppData } from "./model"; // NUEVO: platos del restaurante
const Store = createContext<ReturnType<typeof useLocalStorage<AppData>> | null>(null);
// NUEVO: estado de módulos (RNF-06), guardado en su propia clave de localStorage.
const ModulesStore = createContext<{ state: ModuleState; setEnabled: (key: string, enabled: boolean, role?: Role) => void } | null>(null);
export function EqsoftProvider({ children }: { children: ReactNode }) {
  // NUEVO: clave v3 para que los navegadores con datos v2 (anteriores al restaurante) carguen demoData.
  const raw = useLocalStorage("eqsoft-data-v3", demoData);
  // NUEVO: datos guardados antes de existir las compras no traen "purchases"; se completan aquí.
  const store = useMemo(
    () => ({
      ...raw,
      value: {
        ...raw.value,
        products: withRestaurantDishes(raw.value.products), // NUEVO: platos del restaurante
        purchases: raw.value.purchases ?? [],
        cashSessions: raw.value.cashSessions ?? [],
        cashMovements: raw.value.cashMovements ?? [], // NUEVO: datos previos sin movimientos
        suppliers: raw.value.suppliers ?? initialData.suppliers,
        expenses: raw.value.expenses ?? initialData.expenses,
        expenseCategories: raw.value.expenseCategories ?? initialData.expenseCategories,
        restaurantTables: raw.value.restaurantTables ?? initialData.restaurantTables,
        restaurantOrders: raw.value.restaurantOrders ?? [],
      },
    }),
    [raw.value, raw.ready, raw.storageError, raw.update],
  );
  const modulesRaw = useLocalStorage<ModuleState>("eqsoft-modules-v1", defaultModuleState()); // NUEVO
  const modulesState = useMemo(() => sanitizeModuleState(modulesRaw.value), [modulesRaw.value]); // NUEVO
  const modulesValue = useMemo(
    () => ({
      state: modulesState,
      setEnabled: (key: string, enabled: boolean, role?: Role) =>
        modulesRaw.update(setModuleEnabled(modulesState, key, enabled, role)),
    }),
    [modulesState, modulesRaw.update],
  ); // NUEVO
  return (
    <Store.Provider value={store}>
      <ModulesStore.Provider value={modulesValue}>{children}</ModulesStore.Provider>
    </Store.Provider>
  );
}

// NUEVO: acceso al estado de módulos desde menú, rutas y pantallas.
export function useModules() {
  const ctx = useContext(ModulesStore);
  if (!ctx) throw new Error("EQSOFT requiere su proveedor de estado.");
  return ctx;
}
export function useEqsoft() {
  const store = useContext(Store);
  if (!store) throw new Error("EQSOFT requiere su proveedor de estado.");
  return { ...store, data: store.value, setData: store.update };
}
