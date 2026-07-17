import { useRouterState } from "@tanstack/react-router";

export function RouteProgress() {
  const isLoading = useRouterState({ select: (s) => s.isLoading || s.status === "pending" });
  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed left-0 right-0 top-0 z-[100] h-0.5 overflow-hidden transition-opacity duration-200 ${
        isLoading ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="h-full w-1/3 animate-[route-progress_1.1s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-gold to-transparent" />
    </div>
  );
}
