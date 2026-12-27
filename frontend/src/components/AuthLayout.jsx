import { Brand } from "./AppShell";
import { LitText } from "./MovingText";
import ShopScene from "./ShopScene";
import { Button } from "./ui";

// The frame shared by the login and signup pages.
export default function AuthLayout({ title, onSubmit, submitLabel, busy, footer, children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex border-b"><Brand /></header>
      <main className="grid flex-1 md:grid-cols-2">
        <div className="flex items-center px-5 py-12 sm:px-10 md:border-r">
          <form onSubmit={onSubmit} className="mx-auto w-full max-w-sm">
            <h1 className="page-title"><LitText key={title} text={title} /></h1>
            <div className="mt-9 space-y-5">{children}</div>
            <Button type="submit" arrow disabled={busy} className="mt-8 w-full">
              {submitLabel}
            </Button>
            <div className="mt-6 text-dim">{footer}</div>
          </form>
        </div>
        <div className="relative hidden md:block">
          <ShopScene className="absolute inset-0 size-full" />
        </div>
      </main>
    </div>
  );
}
