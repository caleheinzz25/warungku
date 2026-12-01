import { createFileRoute } from "@tanstack/solid-router";
import ProdukPage from "../components/ProdukPage";

export const Route = createFileRoute("/produk")({
  component: ProdukPage,
});
