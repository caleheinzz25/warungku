import { createFileRoute } from "@tanstack/solid-router";
import RegisterPage from "../components/RegisterPage";

export const Route = createFileRoute("/register")({
  component: RegisterPage,
});
