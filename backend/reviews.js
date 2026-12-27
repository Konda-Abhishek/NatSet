const Task = require("./Models/Tasks.js");

const REVIEW_WINDOW_DAYS = 14;
const LISTED = 10;

const reviewsClose = () => new Date(Date.now() + REVIEW_WINDOW_DAYS * 24 * 60 * 60 * 1000);

// Kept out of every project answer: they stay hidden until both are in.
const REVIEW_FIELDS = ["rating", "clientReview", "freelancerReview", "reviewsCloseAt"];

// `rating` is the client's. Those from before written reviews have no
// `clientReview`, and were public from the start.
const isPublic = (project) =>
  Boolean(
    (project.rating && (project.freelancerReview?.rating || !project.clientReview?.at)) ||
      (project.reviewsCloseAt && project.reviewsCloseAt <= new Date()),
  );

// What one side may see of a project's reviews.
const reviewsFor = (project, role) => {
  const client = project.rating && {
    rating: project.rating,
    text: project.clientReview?.text || "",
  };
  const freelancer = project.freelancerReview?.rating && {
    rating: project.freelancerReview.rating,
    text: project.freelancerReview.text || "",
  };
  const [mine, theirs] = role === "client" ? [client, freelancer] : [freelancer, client];
  const shown = isPublic(project);
  const isClosed = Boolean(project.reviewsCloseAt && project.reviewsCloseAt <= new Date());
  return {
    mine: mine || null,
    theirs: (shown && theirs) || null,
    theyReviewed: Boolean(theirs),
    canReview: project.projectStatus === "completed" && !isClosed && !(mine && shown),
    closesAt: project.reviewsCloseAt || null,
  };
};

// Someone's average and latest reviews, counting only the public ones.
const reviewsOf = async (user) => {
  const isFreelancer = user.role === "freelancer";
  const closed = { reviewsCloseAt: { $lte: new Date() } };
  const match = isFreelancer
    ? {
        freelancerId: String(user._id),
        rating: { $gte: 1 },
        $or: [
          { "freelancerReview.rating": { $gte: 1 } },
          { "clientReview.at": { $exists: false } },
          closed,
        ],
      }
    : {
        clientId: String(user._id),
        "freelancerReview.rating": { $gte: 1 },
        $or: [{ rating: { $gte: 1 } }, closed],
      };
  const review = isFreelancer
    ? { rating: "$rating", text: "$clientReview.text", at: "$clientReview.at" }
    : { rating: "$freelancerReview.rating", text: "$freelancerReview.text", at: "$freelancerReview.at" };
  const [result] = await Task.aggregate([
    { $match: match },
    { $project: { _id: 0, id: "$_id", ...review } },
    {
      $facet: {
        totals: [{ $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } }],
        latest: [
          { $match: { text: { $nin: [null, ""] } } },
          { $sort: { at: -1 } },
          { $limit: LISTED },
          { $project: { id: 0 } },
        ],
      },
    },
  ]);
  const [totals] = result.totals;
  return {
    rating: totals ? Math.round(totals.average * 10) / 10 : null,
    ratingCount: totals?.count || 0,
    reviews: result.latest,
  };
};

// Saves one side's review unless reviews are already public. The conditions are
// part of the update, so nobody can change theirs after seeing the other.
const saveReview = async (project, role, { rating, text }) => {
  const isClient = role === "client";
  const isFirst = isClient ? !project.rating : !project.freelancerReview?.rating;
  const written = { text, at: new Date() };
  const theirs = isClient ? "freelancerReview.rating" : "rating";
  const mine = isClient ? "rating" : "freelancerReview.rating";
  const hasNone = { $exists: false };
  const isWritten = { "clientReview.at": { $exists: true } };
  return Task.findOneAndUpdate(
    {
      _id: project._id,
      projectStatus: "completed",
      $and: [
        // First review, or a change while the other side's is still missing.
        { $or: [{ [mine]: hasNone }, { [theirs]: hasNone, ...(isClient && isWritten) }] },
        { $or: [{ reviewsCloseAt: null }, { reviewsCloseAt: { $gt: new Date() } }] },
      ],
    },
    {
      $set: {
        ...(isClient
          ? { rating, clientReview: written }
          : { freelancerReview: { rating, ...written } }),
        // Projects finished before this existed get their window now.
        ...(!project.reviewsCloseAt && { reviewsCloseAt: reviewsClose() }),
      },
      // Changing a review is not a new step.
      ...(isFirst && {
        $push: { history: { event: isClient ? "rated" : "freelancer_rated" } },
      }),
    },
    { returnDocument: "after" },
  );
};

module.exports = { REVIEW_FIELDS, reviewsClose, reviewsFor, reviewsOf, saveReview };
