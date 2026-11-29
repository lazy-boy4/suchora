import { redirect } from "next/navigation";

export default function LegacyOrderConfirmationRedirect() {
  redirect("/profile");
}
