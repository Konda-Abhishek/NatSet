import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { isDemo } from "../session";
import DemoBar from "./DemoBar";
import { LOGO } from "./pixels";
import { Pixels } from "./ui";

export function Brand() {
  return (
    <Link
      to="/"
      className="flex h-14 items-center gap-3 border-r px-5 text-xl font-medium tracking-tight transition-colors hover:bg-panel"
    >
      <Pixels art={LOGO} className="h-5" />
      NatSet
    </Link>
  );
}

const CELL =
  "relative flex h-12 flex-1 items-center justify-center px-4 text-[15px] font-medium whitespace-nowrap transition-colors hover:bg-panel md:h-14 md:flex-none md:border-r md:px-5";

// The frame around every signed-in page.
export default function AppShell({ links }) {
  const { pathname } = useLocation();
  // A project someone is working on belongs under "My projects".
  const isWorking = pathname.startsWith("/freelancer/execution/");
  const account = `/${localStorage.getItem("role")}/account`;

  // Braces matter: newer browsers return a promise from scrollTo.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      {isDemo() && <DemoBar />}
      <header className="sticky top-0 z-20 flex flex-wrap border-b bg-ink">
        <Brand />
        <nav
          aria-label="Main"
          className="order-last flex w-full divide-x border-t md:order-none md:w-auto md:divide-x-0 md:border-t-0"
        >
          {links.map(([to, label]) => {
            const isActive =
              pathname.startsWith(to) || (isWorking && to === "/freelancer/mine");
            return (
              <Link
                key={to}
                to={to}
                aria-current={isActive ? "page" : undefined}
                className={`${CELL} ${isActive ? "text-paper" : "text-dim"}`}
              >
                {label}
                <span
                  className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-violet transition-transform duration-300 ${isActive ? "scale-x-100" : "scale-x-0"}`}
                />
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex h-14 items-center">
          <Link
            to={account}
            aria-current={pathname === account ? "page" : undefined}
            className={`flex h-full items-center border-l px-5 text-[15px] font-medium transition-colors hover:bg-panel ${pathname === account ? "text-paper" : "text-dim"}`}
          >
            Account
          </Link>
          <Link
            to="/logout"
            className="flex h-full items-center border-l px-5 text-[15px] font-medium transition-colors hover:bg-panel"
          >
            Log out
          </Link>
        </div>
      </header>
      <main className="mx-auto min-h-[calc(100dvh-3.5rem)] max-w-6xl min-[72rem]:border-x">
        <Outlet key={pathname} />
      </main>
    </div>
  );
}
