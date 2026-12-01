import { createFileRoute, redirect } from "@tanstack/solid-router";

export const Route = createFileRoute("/statistik")({
  beforeLoad: () => {
    throw redirect({
      to: "/profile/statistik",
    });
  },
});
