import { createFileRoute } from "@tanstack/solid-router";
import CatatKasbonPage from "../components/CatatKasbonPage";

export const Route = createFileRoute("/catat-kasbon")({
  component: CatatKasbonPage,
});
