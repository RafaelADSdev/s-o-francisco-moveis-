import { demo } from "@/lib/urls";

export function AdminLoginIntro() {
  return (
    <header className="sf-login-intro">
      <h1>Acesso ao painel</h1>
      <p>
        {demo
          ? "Catálogo de demonstração · Valores ilustrativos"
          : "Gestão do catálogo e atendimento"}
      </p>
    </header>
  );
}
