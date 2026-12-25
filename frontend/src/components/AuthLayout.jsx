import { Brand } from "./AppShell";
import { RisingText } from "./motion";
import PixelBand from "./PixelBand";
import { Button } from "./ui";

// The frame shared by the login and signup pages.
export default function AuthLayout({ title, onSubmit, submitLabel, busy, footer, children }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex border-b"><Brand /></header>
      <main className="grid flex-1 md:grid-cols-2">
        <div className="flex items-center px-5 py-12 sm:px-10 md:border-r">
          <form onSubmit={onSubmit} className="mx-auto w-full max-w-sm animate-page">
            <h1 className="page-title"><RisingText text={title} /></h1>
            <div className="mt-9 space-y-5">{children}</div>
            <Button type="submit" arrow disabled={busy} className="mt-8 w-full">
              {submitLabel}
            </Button>
            <p className="mt-6 text-dim">{footer}</p>
          </form>
        </div>
        <div className="relative hidden md:block">
          {/* Anchored to the bottom, and cropped rather than stretched. */}
          <PixelBand
            columns={18}
            rows={26}
            solidFrom={18}
            preserveAspectRatio="xMidYMax slice"
            className="absolute inset-0 size-full"
          />
        </div>
      </main>
    </div>
  );
}
