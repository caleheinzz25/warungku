import { createFileRoute } from "@tanstack/solid-router";
import KasirPage from "../components/KasirPage";

export const Route = createFileRoute("/kasir")({
  component: KasirPage,
});
