import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Brand } from "./components/AppShell";
import DemoButton from "./components/DemoButton";
import DeskScene from "./components/DeskScene";
import { useOnScreen, useSeen, useSteps } from "./components/motionHooks";
import { LitText, SwapText } from "./components/MovingText";
import PixelBand from "./components/PixelBand";
import { LAPTOP, WORDMARK } from "./components/pixels";
import { Button, Pixels, ProgressBlocks, StatusBadge } from "./components/ui";
import { formatMoney, sumPrices } from "./format";

const LEARN_MORE_URL =
  import.meta.env.VITE_LEARN_MORE_URL ||
  "https://github.com/Konda-Abhishek/NatSet";

const BLOCK_VALUE = 1000;
const EXAMPLE_GOAL = "Launch a website for my bakery";
const EXAMPLE_TASKS = [
  { id: 1, title: "Design the pages", price: 12000, color: "bg-lilac", status: "approved" },
  { id: 2, title: "Write the menu", price: 8000, color: "bg-orchid", status: "approved" },
  { id: 3, title: "Build the site", price: 15000, color: "bg-violet", status: "submitted" },
  { id: 4, title: "Add order form", price: 9000, color: "bg-grape", status: "in_progress" },
  { id: 5, title: "Put it online", price: 6000, color: "bg-plum", status: "not_started" },
];
const EXAMPLE_BUDGET = sumPrices(EXAMPLE_TASKS);

// One budget, split into tasks: each is as wide as its share of the money.
function BudgetBlocks() {
  return (
    <figure className="border-t">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 pt-6 sm:px-10">
        <span className="text-dim">
          Example: <span className="text-paper">{EXAMPLE_GOAL}</span>
        </span>
        <span className="font-medium tabular-nums">{formatMoney(EXAMPLE_BUDGET)} budget</span>
      </figcaption>
      <PixelBand
        columns={EXAMPLE_BUDGET / BLOCK_VALUE}
        rows={9}
        solidFrom={5}
        className="mt-4 block w-full"
      />
      <ul className="flex divide-x">
        {EXAMPLE_TASKS.map((task) => (
          <li
            key={task.id}
            className="min-w-0 px-1.5 py-4 sm:px-4 max-sm:px-0"
            style={{ width: `${(task.price / EXAMPLE_BUDGET) * 100}%` }}
          >
            <p className="font-medium tabular-nums max-sm:text-center max-sm:text-[0.6875rem]">{formatMoney(task.price)}</p>
            <p className="mt-0.5 text-sm text-dim max-sm:sr-only">{task.title}</p>
          </li>
        ))}
      </ul>
    </figure>
  );
}

// What the headline moves through; screen readers hear only the first.
const WORK = ["freelancing", "web design", "app building", "copywriting"];

function Card({ children }) {
  return (
    <div className="w-full max-w-sm bg-ink p-5 text-sm">
      {children}
    </div>
  );
}

// The four examples below play while they are on screen, then start again.
const BUDGET_BLOCKS = 20;

function DescribeCard({ playing }) {
  const filled = Math.min(BUDGET_BLOCKS, useSteps(BUDGET_BLOCKS + 14, 110, playing));
  return (
    <Card>
      <p className="text-dim">Your goal</p>
      <p className="mt-1.5 border px-3 py-2.5">{EXAMPLE_GOAL}</p>
      <p className="mt-4 flex justify-between text-dim">
        Budget
        <span className="font-medium text-paper tabular-nums">
          {formatMoney((EXAMPLE_BUDGET / BUDGET_BLOCKS) * filled)}
        </span>
      </p>
      <div className="mt-2 grid grid-cols-10 gap-1">
        {Array.from({ length: BUDGET_BLOCKS }, (_, i) => (
          <span key={i} className={`h-5 ${i < filled ? "bg-violet" : "bg-panel"}`} />
        ))}
      </div>
    </Card>
  );
}

// The same blocks, now shared out between the tasks.
function PlanCard({ playing }) {
  const dealt = useSteps(EXAMPLE_BUDGET / BLOCK_VALUE + 25, 60, playing);
  return (
    <Card>
      <ul className="space-y-3">
        {EXAMPLE_TASKS.map((task, i) => {
          const before = sumPrices(EXAMPLE_TASKS.slice(0, i)) / BLOCK_VALUE;
          const blocks = task.price / BLOCK_VALUE;
          const filled = Math.min(blocks, Math.max(0, dealt - before));
          return (
            <li key={task.id}>
              <p className="flex justify-between">
                {task.title}
                <span className="tabular-nums">{formatMoney(filled * BLOCK_VALUE)}</span>
              </p>
              <div className="mt-1.5 grid grid-cols-15 gap-0.5">
                {Array.from({ length: blocks }, (_, block) => (
                  <span key={block} className={`h-2.5 ${block < filled ? task.color : "bg-panel"}`} />
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

const WORK_PATH = ["not_started", "in_progress", "submitted", "approved"];

function WorkCard({ playing }) {
  const step = useSteps(EXAMPLE_TASKS.length * 3 + 5, 380, playing);
  const tasks = EXAMPLE_TASKS.map((task, i) => ({
    ...task,
    status: WORK_PATH[Math.min(3, Math.max(0, step - i * 3))],
  }));
  return (
    <Card>
      <ul className="space-y-2.5">
        {tasks.map((task) => (
          <li key={task.id} className="flex justify-between gap-4">
            {task.title} <StatusBadge status={task.status} />
          </li>
        ))}
      </ul>
      <ProgressBlocks tasks={tasks} className="mt-5 h-4 gap-1" />
    </Card>
  );
}

function ApproveCard({ playing }) {
  const step = useSteps(9, 450, playing);
  const isPressed = step === 3;
  const isApproved = step > 3;
  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <p className="text-base font-medium">Build the site</p>
        <StatusBadge status={isApproved ? "approved" : "submitted"} />
      </div>
      <p className="mt-2 text-dim">All five pages are built and work on phones.</p>
      <div className="mt-5 flex items-center gap-2">
        <span className={`px-3.5 py-2 font-medium text-white ${isPressed ? "translate-y-0.5 bg-plum" : "bg-violet"} ${isApproved ? "opacity-40" : ""}`}>
          Approve
        </span>
        <span className={`border px-3.5 py-2 font-medium ${isApproved ? "opacity-40" : ""}`}>Send back</span>
        <span className="ml-auto text-lg font-medium text-leaf tabular-nums">
          {isApproved && `${formatMoney(EXAMPLE_TASKS[2].price)} paid`}
        </span>
      </div>
    </Card>
  );
}

function StepVisual({ step }) {
  const { color, Example } = step;
  const [ref, onScreen] = useOnScreen();
  return (
    <div ref={ref} aria-hidden="true" className={`flex min-h-80 items-center justify-center p-6 ${color}`}>
      <Example playing={onScreen} />
    </div>
  );
}

function Wordmark() {
  const [ref, seen] = useSeen(0.5);
  return (
    <div ref={ref} className="aspect-[35/5] w-3/5 max-w-2xl">
      {seen && <Pixels art={WORDMARK} falling className="w-full overflow-visible text-paper" />}
    </div>
  );
}

const STEPS = [
  {
    id: "describe",
    name: "Describe",
    title: "Say what you want and what you can spend",
    text: "Write the goal in your own words and set a budget. You don't need a brief or a list of requirements.",
    color: "bg-lilac",
    Example: DescribeCard,
  },
  {
    id: "plan",
    name: "Plan",
    title: "Get a plan with a price on every task",
    text: "NatSet splits the goal into tasks that add up to your budget. Change any title, price or detail before you post it.",
    color: "bg-orchid",
    Example: PlanCard,
  },
  {
    id: "work",
    name: "Work",
    title: "A freelancer takes the project",
    text: "Freelancers see the scope and the price before they commit. Once one takes it, you talk and follow the work in the same place.",
    color: "bg-violet",
    Example: WorkCard,
  },
  {
    id: "approve",
    name: "Approve",
    title: "Approve each task as it's delivered",
    text: "Set the money aside before a task starts, and release it when you approve the work. If something is off, send it back with a note and the freelancer picks it up again.",
    color: "bg-grape",
    Example: ApproveCard,
  },
];

function HowItWorks() {
  const [active, setActive] = useState(STEPS[0].id);
  const listRef = useRef(null);

  useEffect(() => {
    // The step crossing the middle of the screen is the current one.
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries.find((entry) => entry.isIntersecting);
        if (current) setActive(current.target.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    [...listRef.current.children].forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="how" className="scroll-mt-14 border-t lg:grid lg:grid-cols-[14rem_1fr]">
      <nav aria-label="How it works" className="hidden border-r p-6 lg:block">
        <ol className="sticky top-24 divide-y border">
          {STEPS.map((step) => (
            <li key={step.id}>
              <a
                href={`#${step.id}`}
                className={`flex items-center gap-3 px-4 py-3 font-medium transition-colors duration-300 hover:text-paper ${active === step.id ? "text-paper" : "text-dim"}`}
              >
                <span className={`size-2.5 transition-transform duration-300 ${step.color} ${active === step.id ? "scale-100" : "scale-0"}`} />
                {step.name}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div ref={listRef} className="divide-y">
        {STEPS.map((step) => (
          <article key={step.id} id={step.id} className="scroll-mt-14 px-5 py-12 sm:px-10 sm:py-16">
            <div className="grid items-center gap-10 md:grid-cols-2">
              <div>
                <h2 className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl"><LitText text={step.title} /></h2>
                <p className="mt-4 max-w-md text-lg text-dim">{step.text}</p>
              </div>
              <StepVisual step={step} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function Side({ title, text, children, ...button }) {
  return (
    <div className="flex flex-col items-start px-5 py-14 sm:px-10 sm:py-20">
      <h2 className="text-3xl font-medium tracking-[-0.02em] sm:text-4xl"><LitText text={title} /></h2>
      <p className="mt-4 mb-8 max-w-md text-lg text-dim">{text}</p>
      <Button arrow className="mt-auto" {...button}>{children}</Button>
    </div>
  );
}

const NAV_CELL = "flex h-14 items-center px-4 text-[15px] font-medium transition-colors hover:bg-panel sm:px-5";

export default function MyPage() {
  const role = localStorage.getItem("token") && localStorage.getItem("role");

  return (
    <div>
      <header className="sticky top-0 z-20 flex border-b bg-ink">
        <Brand />
        <a href="#how" className={`${NAV_CELL} hidden border-r sm:flex`}>How it works</a>
        <a href={LEARN_MORE_URL} target="_blank" rel="noreferrer" className={`${NAV_CELL} hidden border-r sm:flex`}>
          Source code
        </a>
        <nav aria-label="Account" className="ml-auto flex divide-x border-l">
          {role ? (
            <Link to={`/${role}/home`} className={NAV_CELL}>Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className={NAV_CELL}>Log in</Link>
              <Link to="/signup" className={NAV_CELL}>Sign up</Link>
            </>
          )}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl min-[72rem]:border-x">
        <section className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
          <div className="grid flex-1 items-center gap-x-6 px-5 sm:px-10 min-[72rem]:grid-cols-[1fr_28rem]">
            <div className="pt-8 pb-6 sm:py-14">
              <h1 className="text-[min(3rem,12.4vw)] leading-[1.06] font-medium tracking-[-0.04em] sm:text-7xl">
                Redefining trust <br />
                in <SwapText words={WORK} />
              </h1>
              <p className="mt-4 max-w-xl text-dim sm:mt-6 sm:text-xl">
                Turn a goal and a budget into clear, priced tasks. A freelancer takes
                the project, and you approve the work one task at a time.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 sm:mt-9">
                <Button to={role ? `/${role}/home` : "/signup"} arrow>
                  {role ? "Open dashboard" : "Get started"}
                </Button>
                {role ? (
                  <Button href="#how" target={undefined} rel={undefined} variant="secondary">
                    See how it works
                  </Button>
                ) : (
                  <DemoButton />
                )}
              </div>
            </div>
            <div className="self-end">
              <DeskScene tasks={EXAMPLE_TASKS} />
            </div>
          </div>
          <BudgetBlocks />
        </section>

        <HowItWorks />

          <section className="grid divide-y border-t md:grid-cols-2 md:divide-x md:divide-y-0">
            <Side
              title="Have something to get done?"
              text="Post a project with a plan and a price. You only approve work you're happy with."
              to="/signup?role=client"
            >
              Sign up as a client
            </Side>
            <Side
              title="Looking for work?"
              text="Search open projects by value and due date, and know what each task is worth before you start."
              to="/signup?role=freelancer"
            >
              Sign up as a freelancer
            </Side>
          </section>
      </main>

      <footer className="overflow-hidden border-t">
        <div className="mx-auto flex max-w-6xl items-end justify-between gap-6 px-5 pt-20 sm:px-10">
          <Wordmark />
          <Pixels art={LAPTOP} className="w-1/5 max-w-40" />
        </div>
        {["bg-lilac", "bg-orchid", "bg-violet", "bg-grape", "bg-plum"].map((color) => (
          <div key={color} className={`h-7 sm:h-10 ${color}`} />
        ))}
      </footer>
    </div>
  );
}
