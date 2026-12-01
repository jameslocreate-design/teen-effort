import { Sparkles, CalendarPlus, Bookmark, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import DateIdeaCard from "@/components/DateIdeaCard";
import type { DateIdea } from "@/lib/date-planner";

interface DateResultsProps {
  ideas: DateIdea[];
  partnerLinkId: string | null;
  savingIndex: number | null;
  onAddToCalendar: (idea: DateIdea, index: number) => void;
  onSaveForLater?: (idea: DateIdea, index: number) => void;
  savingForLaterIndex?: number | null;
  onGenerateMore: () => void;
}

const DateResults = ({ ideas, partnerLinkId, savingIndex, onAddToCalendar, onSaveForLater, savingForLaterIndex, onGenerateMore }: DateResultsProps) => {
  if (ideas.length === 0) {
    return <div role="status" className="text-center py-8 space-y-2">
      <h2 className="font-display text-xl text-foreground">No dates match this combination</h2>
      <p className="text-sm text-muted-foreground">Try removing a filter or choosing a wider budget to find something you’ll both enjoy.</p>
    </div>;
  }

  return (
    <div className="space-y-4 pb-4">
      <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        Your Date Ideas
      </h2>
      {ideas.map((idea, i) => (
        <div key={i} className="space-y-2">
          <DateIdeaCard idea={idea} index={i} />
          {(partnerLinkId || onSaveForLater) && (
            <div className="flex flex-wrap gap-2">
              {onSaveForLater && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSaveForLater(idea, i)}
                  disabled={savingForLaterIndex === i}
                  className="rounded-lg text-xs gap-1.5 flex-1 min-w-[120px]"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {savingForLaterIndex === i ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
                </Button>
              )}
              {partnerLinkId && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onAddToCalendar(idea, i)}
                  disabled={savingIndex === i}
                  className="rounded-lg text-xs gap-1.5 flex-1 min-w-[120px]"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  {savingIndex === i ? "Saving..." : "Add to Calendar"}
                </Button>
              )}
            </div>
          )}
        </div>
      ))}

      <Button variant="outline" onClick={onGenerateMore} className="w-full rounded-xl">
        <Sparkles className="h-4 w-4" />
        Generate More
      </Button>
    </div>
  );
};

export default DateResults;
