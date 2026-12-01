import { createFileRoute } from "@tanstack/solid-router";
import DetailKasbonPelangganPage from "../../components/DetailKasbonPelangganPage";

export const Route = createFileRoute("/buku-kasbon/$customerId")({
  component: CustomerDetailRouteComponent,
});

function CustomerDetailRouteComponent() {
  const params = Route.useParams();
  return <DetailKasbonPelangganPage customerId={params().customerId} />;
}
