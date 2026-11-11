import { permanentRedirect } from "next/navigation";

// A inscrição agora fica na página inicial
export default function NewsletterPage() {
  permanentRedirect("/");
}
