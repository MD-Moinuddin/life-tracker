import { useId, useState } from "react";
import type { JobWithShiftCount } from "../../lib/jobs-api";
import { tracksVacation } from "../../lib/vacation";
import { JobMonthCard } from "./JobMonthCard";
import { JobVacationCard } from "./JobVacationCard";
import { PayRateCard } from "./PayRateCard";
import { PayRateSection } from "./PayRateSection";

interface JobKeyFactsProps {
  job: JobWithShiftCount;
  // The id of the vacation section, for the card's link.
  vacationSectionId: string;
  // Reloads the jobs after a rate change.
  onJobChanged: () => void;
  // Changes when shifts or leave change, so this month is fetched again.
  monthVersion: number;
}

// The first things to know about a job, at the top of its page: the pay rate,
// this month, and the vacation if it tracks one. The rate history opens below
// the cards.
export function JobKeyFacts({
  job,
  vacationSectionId,
  onJobChanged,
  monthVersion,
}: JobKeyFactsProps) {
  const historyId = useId();
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  return (
    <div className="mb-6 space-y-3 sm:space-y-4">
      <div className="grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] sm:gap-4">
        <PayRateCard
          job={job}
          isOpen={isHistoryOpen}
          onToggle={() => setIsHistoryOpen((open) => !open)}
          historyId={historyId}
        />
        <JobMonthCard key={monthVersion} job={job} />
        {tracksVacation(job) && (
          <JobVacationCard job={job} sectionId={vacationSectionId} />
        )}
      </div>
      <div id={historyId}>
        {isHistoryOpen && <PayRateSection job={job} onChanged={onJobChanged} />}
      </div>
    </div>
  );
}
