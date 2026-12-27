import { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { formatDate } from "../format";
import { Review } from "./UserReviews";
import SideSection from "./SideSection";
import { Button, ErrorText } from "./ui";

// Both people's reviews of a finished project, hidden until both are in.
export default function ProjectReviews({ projectId, otherName, onReviewed }) {
  const [reviews, setReviews] = useState(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const show = (data) => {
    setReviews(data);
    setRating(data.mine?.rating || 0);
    setText(data.mine?.text || "");
  };

  useEffect(() => {
    async function fetchReviews() {
      try {
        show(await apiFetch(`/projects/${projectId}/reviews`));
      } catch (error) {
        setError(error.message);
      }
    }
    fetchReviews();
  }, [projectId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      show(await apiFetch(`/projects/${projectId}/reviews`, { method: "PUT", body: { rating, text } }));
      onReviewed?.();
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const { mine, theirs, theyReviewed, canReview, closesAt } = reviews || {};
  const isUnchanged = mine && mine.rating === rating && mine.text === text.trim();

  return (
    <SideSection title="Reviews" hint={canReview ? "Hidden until you've both written one." : undefined}>
      <div className="max-w-2xl space-y-6">
        {theirs && <Review review={theirs} from={otherName} />}
        {mine && !canReview && <Review review={mine} from="You" />}
        {reviews && !canReview && !mine && !theirs && <p className="text-dim">Nobody left a review.</p>}
        {canReview && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p>
              {mine
                ? `Your review is saved. It shows when ${otherName} writes one too${closesAt ? `, or after ${formatDate(closesAt)}` : ""}.`
                : theyReviewed
                  ? `${otherName} has reviewed you. Write yours to see it.`
                  : `How was working with ${otherName}?`}
            </p>
            <div role="group" aria-label={`Rate ${otherName}`} className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((number) => (
                <button
                  key={number}
                  type="button"
                  onClick={() => setRating(number)}
                  aria-label={`${number} out of 5`}
                  aria-pressed={number === rating}
                  className={`size-9 font-medium transition-colors ${number <= rating ? "bg-lilac text-ink" : "bg-panel text-dim hover:bg-lilac hover:text-ink"}`}
                >
                  {number}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="label">A few words (optional, public)</span>
              <textarea rows={3} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} className="field" />
            </label>
            <Button type="submit" small disabled={busy || !rating || isUnchanged}>
              {mine ? "Save changes" : "Send review"}
            </Button>
          </form>
        )}
        <ErrorText>{error}</ErrorText>
      </div>
    </SideSection>
  );
}
