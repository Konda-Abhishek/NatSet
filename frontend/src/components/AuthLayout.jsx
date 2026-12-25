import { Brand } from "./AppShell";
import PixelBand from "./PixelBand";
import { Button, ErrorText } from "./ui";

// The frame shared by the login and signup pages.
export default function AuthLayout({ title, intro, error, onSubmit, submitLabel, busy, footer, children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-lilac">
      <div className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-x-16 gap-y-8 px-5 pb-12 sm:px-10 md:grid-cols-[1fr_26rem]">
        <header className="flex h-14 items-center md:col-span-2"><Brand /></header>
        <div className="md:pt-10">
          <h1 className="display text-6xl leading-[0.95] sm:text-8xl">{title}</h1>
          {intro && <div className="mt-5 max-w-md text-lg [overflow-wrap:anywhere]">{intro}</div>}
        </div>
        <form onSubmit={onSubmit} className="bg-page p-6 sm:p-8 md:mt-10">
          <div className="space-y-5">{children}</div>
          <ErrorText className="mt-6">{error}</ErrorText>
          <Button type="submit" disabled={busy} className="mt-7 w-full">{submitLabel}</Button>
          <p className="mt-5">{footer}</p>
        </form>
      </div>
      <PixelBand columns={50} rows={7} solidFrom={4} className="block w-full" />
    </div>
  );
}
