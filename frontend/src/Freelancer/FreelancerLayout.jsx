import AppShell from "../components/AppShell";

const LINKS = [
  ["/freelancer/home", "Dashboard"],
  ["/freelancer/projects", "Find work"],
  ["/freelancer/mine", "My projects"],
];

export default function FreelancerLayout() {
  return <AppShell links={LINKS} />;
}
