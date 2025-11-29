import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { StarRating } from "@/components/ui/star-rating";
import { useUniversalAuth } from "@/hooks/use-universal-auth";
import { affirmationReviewsService } from "@/services/affirmationReviewsService";
import { useToast } from "@/hooks/use-toast";

interface ReviewFormProps {
  category: string;
  onReviewSubmitted?: () => void;
}

export function ReviewForm({ category, onReviewSubmitted }: ReviewFormProps) {
  const { user } = useUniversalAuth();
  const { toast } = useToast();
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to leave a review",
        variant: "destructive"
      });
      return;
    }

    if (rating === 0) {
      toast({
        title: "Rating required",
        description: "Please select a star rating",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await affirmationReviewsService.upsertReview(
        user.id,
        category,
        rating,
        reviewText.trim() || undefined
      );

      toast({
        title: "Review submitted!",
        description: "Thank you for sharing your experience"
      });

      setRating(0);
      setReviewText("");
      onReviewSubmitted?.();
    } catch (error) {
      console.error("Error submitting review:", error);
      toast({
        title: "Error",
        description: "Failed to submit review. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">
              Rate this affirmation collection
            </label>
            <StarRating
              rating={rating}
              interactive
              onRatingChange={setRating}
              size="lg"
              className="justify-center sm:justify-start"
            />
          </div>

          <div>
            <label htmlFor="review" className="text-sm font-medium text-foreground mb-2 block">
              Share your experience (optional)
            </label>
            <Textarea
              id="review"
              placeholder="How has this affirmation collection helped you?"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              rows={4}
              maxLength={500}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {reviewText.length}/500 characters
            </p>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || rating === 0}
            className="w-full sm:w-auto"
          >
            {isSubmitting ? "Submitting..." : "Submit Review"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
