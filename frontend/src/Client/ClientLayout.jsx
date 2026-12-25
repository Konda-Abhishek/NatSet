import AppShell from "../components/AppShell";

const LINKS = [
  ["/client/home", "Dashboard"],
  ["/client/projects", "Projects"],
  ["/client/new", "New project"],
];

export default function ClientLayout() {
  return <AppShell links={LINKS} />;
}
