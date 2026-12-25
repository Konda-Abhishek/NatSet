import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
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
  "relative flex h-12 flex-1 items-center justify-center px-4 text-[15px] font-medium whitespace-nowrap transition-colors hover:bg-panel sm:h-14 sm:flex-none sm:border-r sm:px-5";

// The frame around every signed-in page.
export default function AppShell({ links }) {
  const { pathname } = useLocation();
  // A project someone is working on belongs under "My projects".
  const isWorking = pathname.startsWith("/freelancer/execution/");
  const user = localStorage.getItem("loggedInUser");

  // Braces matter: newer browsers return a promise from scrollTo.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 flex flex-wrap border-b bg-ink">
        <Brand />
        <nav
          aria-label="Main"
          className="order-last flex w-full divide-x border-t sm:order-none sm:w-auto sm:divide-x-0 sm:border-t-0"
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
                  className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-linear-to-r from-lilac to-violet transition-transform duration-300 ${isActive ? "scale-x-100" : "scale-x-0"}`}
                />
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex h-14 items-center">
          <span className="hidden max-w-40 truncate px-5 text-[15px] text-dim lg:block">{user}</span>
          <Link
            to="/logout"
            className="flex h-full items-center border-l px-5 text-[15px] font-medium transition-colors hover:bg-panel"
          >
            Log out
          </Link>
        </div>
      </header>
      <main className="mx-auto min-h-[calc(100dvh-3.5rem)] max-w-6xl min-[72rem]:border-x">
        <div key={pathname} className="animate-page">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
