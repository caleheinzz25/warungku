import { createFileRoute } from "@tanstack/solid-router";
import BukuKasbonPage from "../../components/BukuKasbonPage";

export const Route = createFileRoute("/buku-kasbon/")({
  component: BukuKasbonPage,
});
