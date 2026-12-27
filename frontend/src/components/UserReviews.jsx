import { formatDate, ratingText } from "../format";
import SideSection from "./SideSection";

export function Review({ review, from }) {
  return (
    <figure>
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span role="img" aria-label={`${review.rating} out of 5`} className="flex gap-1">
          {[1, 2, 3, 4, 5].map((number) => (
            <span key={number} className={`size-3 ${number <= review.rating ? "bg-lilac" : "bg-panel"}`} />
          ))}
        </span>
        <span className="text-sm text-dim [overflow-wrap:anywhere]">{from || formatDate(review.at)}</span>
      </figcaption>
      {review.text && (
        <blockquote className="mt-2 whitespace-pre-line [overflow-wrap:anywhere]">{review.text}</blockquote>
      )}
    </figure>
  );
}

// What others wrote about someone, from their public profile.
export default function UserReviews({ user, title, empty }) {
  return (
    <SideSection title={title} hint={ratingText(user)}>
      <div className="max-w-2xl space-y-6">
        {user.reviews.map((review, i) => <Review key={i} review={review} />)}
        {user.reviews.length === 0 && <p className="text-dim">{empty}</p>}
      </div>
    </SideSection>
  );
}
