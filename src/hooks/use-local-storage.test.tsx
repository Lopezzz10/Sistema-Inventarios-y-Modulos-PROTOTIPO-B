import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useLocalStorage } from "./use-local-storage";
describe("Persistencia local", () => {
  it("guarda un cambio y lo recupera al montar de nuevo", async () => {
    localStorage.removeItem("eqsoft-test");
    const first = renderHook(() => useLocalStorage("eqsoft-test", { count: 5 }));
    await waitFor(() => expect(first.result.current.ready).toBe(true));
    act(() => first.result.current.update({ count: 6 }));
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("eqsoft-test") ?? "{}")).toEqual({ count: 6 }),
    );
    first.unmount();
    const second = renderHook(() => useLocalStorage("eqsoft-test", { count: 5 }));
    await waitFor(() => expect(second.result.current.value.count).toBe(6));
    localStorage.removeItem("eqsoft-test");
  });
});
