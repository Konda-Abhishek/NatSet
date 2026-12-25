import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Brand } from "./components/AppShell";
import { RisingText } from "./components/motion";
import PixelBand from "./components/PixelBand";
import { WORDMARK } from "./components/pixels";
import { Button, Pixels, StatusBadge } from "./components/ui";
import { readDraft, saveDraft } from "./draft";
import { CURRENCY_SYMBOL, TASK_STATUS, formatMoney, sumPrices } from "./format";

const LEARN_MORE_URL =
  import.meta.env.VITE_LEARN_MORE_URL ||
  "https://github.com/Konda-Abhishek/NatSet";

const DEFAULT_BUDGET = 500;
const EXAMPLE_GOAL = "a website for my bakery";

// The example job. Shares are percentages of the budget.
const EXAMPLE_TASKS = [
  { title: "Design the pages", share: 24 },
  { title: "Write the menu", share: 16 },
  { title: "Build the site", share: 30 },
  { title: "Add order form", share: 18 },
  { title: "Put it online", share: 12 },
];

// Whole prices that still add up to the budget: the last task takes the rest.
const splitBudget = (budget) => {
  const prices = EXAMPLE_TASKS.slice(0, -1).map((task) => Math.round((budget * task.share) / 100));
  const rest = budget - prices.reduce((sum, price) => sum + price, 0);
  return [...prices, rest];
};

// The headline is the first step of the product: fill in the two blanks.
function Hero({ role }) {
  const navigate = useNavigate();
  const [draft] = useState(readDraft);
  const [goal, setGoal] = useState(draft?.goal || "");
  const [budget, setBudget] = useState(draft?.budget || String(DEFAULT_BUDGET));
  const prices = splitBudget(Number(budget) || 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Left blank, the example shown in the headline is the goal.
    saveDraft({ goal: goal.trim() || EXAMPLE_GOAL, budget });
    navigate(role === "client" ? "/client/new" : "/signup?role=client");
  };

  return (
    <section className="flex min-h-[calc(100dvh-4rem)] flex-col bg-lilac">
      <h1 className="sr-only">Get work done for a price you set</h1>
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-10 sm:px-10">
        <div className="display text-[clamp(2.75rem,8.5vw,6rem)] leading-[1.08]">
          <label htmlFor="goal" className="block w-fit"><RisingText text="Get" /></label>
          <textarea
            id="goal"
            rows={1}
            maxLength={300}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              e.target.form.requestSubmit();
            }}
            placeholder={EXAMPLE_GOAL}
            className="blank block w-full"
          />
          <div className="mt-2 flex flex-wrap items-baseline gap-x-[0.25em]">
            <label htmlFor="budget"><RisingText text="done for" delay={90} /></label>
            <span className="flex items-baseline">
              {CURRENCY_SYMBOL}
              <input
                id="budget"
                type="number"
                inputMode="numeric"
                min="1"
                max="9999999"
                step="any"
                required
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="blank min-w-[2ch] tabular-nums"
              />
            </span>
          </div>
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-x-10 gap-y-6">
          <Button type="submit" className="text-lg">Split it into tasks</Button>
          <p className="max-w-[46ch] text-lg">
            NatSet turns your budget into priced tasks. A freelancer takes the
            project, and you approve the work one task at a time.
          </p>
        </div>
      </form>

      <figure>
        <figcaption className="mx-auto max-w-6xl px-5 pb-3 font-semibold sm:px-10">
          How {formatMoney(Number(budget))} could split for a bakery website
        </figcaption>
        <PixelBand columns={50} rows={6} solidFrom={3} className="block w-full" />
        <ul className="flex bg-ink text-page">
          {EXAMPLE_TASKS.map((task, i) => (
            <li
              key={task.title}
              className="min-w-0 border-l border-page/30 px-2 py-4 first:border-l-0 sm:px-5"
              style={{ width: `${task.share}%` }}
            >
              <p className="truncate font-bold tabular-nums max-sm:text-sm sm:text-xl">{formatMoney(prices[i])}</p>
              <p className="max-sm:sr-only">{task.title}</p>
            </li>
          ))}
        </ul>
      </figure>
    </section>
  );
}

// What each step does to the job sheet, one status per example task.
const STEPS = [
  {
    id: "plan",
    title: "You get a plan with a price on every task",
    text: "The tasks add up to your budget. Change any title, price or detail before anyone else sees it.",
    statuses: ["not_started", "not_started", "not_started", "not_started", "not_started"],
  },
  {
    id: "work",
    title: "A freelancer takes the whole project",
    text: "They see the scope and the price before they commit. From then on you message each other and follow the work in the same place.",
    statuses: ["approved", "in_progress", "not_started", "not_started", "not_started"],
  },
  {
    id: "review",
    title: "You check each task when it's delivered",
    text: "If something is off, send it back with a note and the freelancer picks it up again.",
    statuses: ["approved", "approved", "submitted", "rejected", "not_started"],
  },
  {
    id: "paid",
    title: "Approving a task records its payment",
    text: "You always know what has been paid and what is left. When the last task is approved, you rate the freelancer.",
    statuses: ["approved", "approved", "approved", "approved", "approved"],
  },
];

const EXAMPLE_PRICES = splitBudget(DEFAULT_BUDGET);

function JobSheet({ statuses }) {
  const tasks = EXAMPLE_TASKS.map((task, i) => ({
    ...task,
    price: EXAMPLE_PRICES[i],
    status: statuses[i],
  }));
  const paid = sumPrices(tasks.filter((task) => task.status === "approved"));
  return (
    <div className="border-2 border-ink bg-page">
      <p className="flex items-baseline justify-between gap-4 border-b-2 border-ink px-4 py-2.5 font-bold sm:px-6 sm:py-4 sm:text-xl">
        Bakery website <span className="text-sm font-normal text-dim">Example</span>
      </p>
      <ul className="divide-y px-4 sm:px-6">
        {tasks.map((task) => (
          <li key={task.title} className="grid grid-cols-[1fr_7.75rem_2.5rem] items-center gap-2 py-1.5 max-sm:text-sm sm:grid-cols-[1fr_9rem_3rem] sm:py-3.5">
            <span className="truncate font-semibold">{task.title}</span>
            <StatusBadge status={task.status} />
            <span className="text-right tabular-nums">{formatMoney(task.price)}</span>
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="flex h-4 gap-0.5 border-t-2 border-ink bg-page sm:h-8">
        {tasks.map((task) => (
          <span
            key={task.title}
            className={`transition-colors duration-500 ${TASK_STATUS[task.status].block}`}
            style={{ width: `${task.share}%` }}
          />
        ))}
      </div>
      <p className="flex justify-between gap-4 border-t-2 border-ink px-4 py-2.5 font-bold tabular-nums sm:px-6 sm:py-4 sm:text-xl">
        <span>Paid {formatMoney(paid)}</span>
        <span>{formatMoney(DEFAULT_BUDGET - paid)} left</span>
      </p>
    </div>
  );
}

// One job sheet stays in view and fills in as the steps scroll past it.
function HowItWorks() {
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  useEffect(() => {
    const steps = [...listRef.current.children];
    // The step crossing this line, below the middle, is the current one.
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting);
        if (current) setActive(steps.indexOf(current.target));
      },
      { rootMargin: "-62% 0px -38% 0px" },
    );
    steps.forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="how"
      aria-label="How it works"
      className="mx-auto grid max-w-6xl scroll-mt-16 gap-x-16 px-5 py-10 sm:px-10 lg:grid-cols-[1fr_30rem] lg:py-0"
    >
      <div className="sticky top-16 z-10 -mx-5 bg-page px-5 py-4 lg:static lg:order-last lg:mx-0 lg:px-0 lg:py-0">
        <div className="lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:items-center">
          <div className="w-full"><JobSheet statuses={STEPS[active].statuses} /></div>
        </div>
      </div>
      <ol ref={listRef}>
        {STEPS.map((step) => (
          <li key={step.id} className="flex min-h-[55vh] flex-col justify-center lg:min-h-[calc(100dvh-4rem)]">
            <h2 className="display text-4xl leading-none sm:text-6xl">{step.title}</h2>
            <p className="mt-5 max-w-[48ch] text-lg text-dim">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ForFreelancers() {
  return (
    <section className="bg-violet text-white">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-10 sm:py-28">
        <h2 className="display max-w-4xl text-5xl leading-none sm:text-8xl">
          <RisingText text="Looking for work? See every price before you say yes." />
        </h2>
        <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-6">
          <Button to="/signup?role=freelancer" variant="light" className="text-lg">Sign up as a freelancer</Button>
          <p className="max-w-[46ch] text-lg">
            Search open projects by value and due date, and know what each task
            is worth before you start.
          </p>
        </div>
      </div>
    </section>
  );
}

export default function MyPage() {
  const role = localStorage.getItem("token") && localStorage.getItem("role");

  return (
    <div>
      <header className="sticky top-0 z-20 bg-lilac">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 font-semibold sm:px-10">
          <Brand />
          <a href="#how" className="ml-4 hidden hover:underline sm:block">How it works</a>
          <nav aria-label="Account" className="ml-auto flex gap-6 decoration-2 underline-offset-4">
            {role ? (
              <Link to={`/${role}/home`} className="hover:underline">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="hover:underline">Log in</Link>
                <Link to="/signup" className="hover:underline">Sign up</Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main>
        <Hero role={role} />
        <HowItWorks />
        <ForFreelancers />
      </main>

      <footer className="bg-ink text-page">
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-12 sm:px-10">
          <div className="flex flex-wrap justify-between gap-x-10 gap-y-4 text-lg">
            <p>Redefining trust in freelancing.</p>
            <a href={LEARN_MORE_URL} target="_blank" rel="noreferrer" className="link hover:text-lilac">
              Source code
            </a>
          </div>
          <Pixels art={WORDMARK} className="mt-14 w-full text-lilac" />
        </div>
      </footer>
    </div>
  );
}
