import { createFileRoute, Outlet } from "@tanstack/solid-router";

export const Route = createFileRoute("/profile")({
  component: () => <Outlet />,
});
