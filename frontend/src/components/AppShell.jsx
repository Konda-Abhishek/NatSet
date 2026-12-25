import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { LOGO } from "./pixels";
import { Pixels } from "./ui";

export function Brand() {
  return (
    <Link to="/" className="display flex items-center gap-2.5 text-2xl">
      <Pixels art={LOGO} className="h-5" />
      NatSet
    </Link>
  );
}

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
      <header className="sticky top-0 z-20 bg-lilac">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-9 px-5 sm:px-10">
          <div className="flex h-14 items-center"><Brand /></div>
          <nav aria-label="Main" className="order-last flex w-full gap-6 sm:order-none sm:w-auto">
            {links.map(([to, label]) => {
              const isActive =
                pathname.startsWith(to) || (isWorking && to === "/freelancer/mine");
              return (
                <Link
                  key={to}
                  to={to}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-11 items-center border-b-4 pt-1 font-semibold whitespace-nowrap transition-colors sm:h-14 ${isActive ? "border-ink" : "border-transparent hover:border-ink/30"}`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-5">
            <span className="hidden max-w-40 truncate lg:block">{user}</span>
            <Link to="/logout" className="font-semibold decoration-2 underline-offset-4 hover:underline">Log out</Link>
          </div>
        </div>
      </header>
      <main key={pathname} className="mx-auto max-w-6xl animate-page pb-16">
        <Outlet />
      </main>
    </div>
  );
}
