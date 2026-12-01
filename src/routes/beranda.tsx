import { createFileRoute } from "@tanstack/solid-router";
import BerandaPage from "../components/BerandaPage";

export const Route = createFileRoute("/beranda")({
  component: BerandaPage,
});
