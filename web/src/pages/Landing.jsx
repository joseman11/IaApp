import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <main className="p-e2">
      <h1 className="t-principal">IAAPP</h1>
      <Link to="/panel" className="t-cuerpo">Entrar al panel</Link>
    </main>
  );
}
