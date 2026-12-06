import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CONFIRM_DESCRIPTION_ID } from "../components/ConfirmDelete";
import { DeleteJobConfirmation } from "../components/jobs/DeleteJobConfirmation";
import { JobForm } from "../components/jobs/JobForm";
import { JobTypeBadge } from "../components/jobs/JobTypeBadge";
import { PayRateSection } from "../components/jobs/PayRateSection";
import { AppShell } from "../components/layout/AppShell";
import { LoadBoundary } from "../components/LoadBoundary";
import { Modal } from "../components/Modal";
import { VacationSection } from "../components/leave/VacationSection";
import { ShiftSections } from "../components/shifts/ShiftSections";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { LINK_CLASSES } from "../components/ui/links";
import { PageHeader } from "../components/ui/PageHeader";
import { useLoad } from "../hooks/useLoad";
import type { LoadState } from "../hooks/useLoad";
import { useShiftLists } from "../hooks/useShiftLists";
import { useToast } from "../hooks/useToast";
import { classNames } from "../lib/class-names";
import { deleteJob, listJobs, updateJob, withoutRate } from "../lib/jobs-api";
import type { JobInput, JobWithShiftCount } from "../lib/jobs-api";
import { miniJobLimitLabel } from "../lib/mini-job";
import { formatEuro } from "../lib/money";
import { pluralize } from "../lib/plural";
import { ROUTES } from "../lib/routes";
import { tracksVacation } from "../lib/vacation";

// The job's pay rates, its vacation (when it tracks it) and its shift lists, which also show
// this job's paid leave and reload after the leave changes.
function JobBody({
  job,
  jobs,
  onJobChanged,
}: {
  job: JobWithShiftCount;
  jobs: JobWithShiftCount[];
  onJobChanged: () => void;
}) {
  const lists = useShiftLists(job.id, jobs);
  // Booking leave can remove shifts, so a leave change reloads both.
  const reloadLeaveAndShifts = () => {
    lists.reloadShifts();
    lists.reloadLeave();
  };
  return (
    <>
      <PayRateSection job={job} onChanged={onJobChanged} />
      {tracksVacation(job) && (
        <VacationSection
          job={job}
          jobs={jobs}
          onChanged={reloadLeaveAndShifts}
        />
      )}
      <ShiftSections lists={lists} />
    </>
  );
}

interface JobContentProps {
  state: LoadState<JobWithShiftCount[]>;
  id: string;
  onChanged: () => void;
}

function JobContent({ state, id, onChanged }: JobContentProps) {
  const toast = useToast();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  return (
    <LoadBoundary state={state} noun="this job">
      {(jobs) => {
        const job = jobs.find((candidate) => candidate.id === id);
        if (!job) {
          return (
            <EmptyState>This job does not exist, or it was deleted.</EmptyState>
          );
        }

        async function handleUpdate(values: JobInput) {
          await updateJob(id, withoutRate(values));
          setIsEditing(false);
          onChanged();
          toast.show("Job updated");
        }

        async function handleDelete() {
          await deleteJob(id);
          setIsDeleting(false);
          toast.show(
            job && job.shiftCount > 0
              ? `${job.name} and its ${pluralize(job.shiftCount, "shift")} deleted`
              : "Job deleted",
          );
          navigate(ROUTES.jobs);
        }

        return (
          <>
            <PageHeader
              title={job.name}
              subtitle={
                <span className="flex flex-wrap items-center gap-2">
                  <JobTypeBadge type={job.type} />
                  {job.type === "mini_job" && (
                    <span>{miniJobLimitLabel()}</span>
                  )}
                  <span>{formatEuro(job.hourlyRate)} / hour</span>
                </span>
              }
              action={
                <div className="flex items-center gap-2">
                  <Button
                    size="compact"
                    variant="secondary"
                    onClick={() => setIsEditing(true)}
                  >
                    Edit job
                  </Button>
                  <Button
                    size="compact"
                    variant="danger-outline"
                    onClick={() => setIsDeleting(true)}
                  >
                    Delete job…
                  </Button>
                </div>
              }
            />
            <JobBody job={job} jobs={jobs} onJobChanged={onChanged} />

            <Modal
              open={isEditing}
              title="Edit job"
              onClose={() => setIsEditing(false)}
            >
              {isEditing && (
                <JobForm
                  key={job.id}
                  initialValues={{
                    name: job.name,
                    hourlyRate: job.hourlyRate,
                    type: job.type,
                    vacationHoursPerYear: job.vacationHoursPerYear,
                    vacationCarryOverHours: job.vacationCarryOverHours,
                    vacationCarryOverYear: job.vacationCarryOverYear,
                  }}
                  submitLabel="Save changes"
                  onSubmit={handleUpdate}
                  onCancel={() => setIsEditing(false)}
                />
              )}
            </Modal>
            <Modal
              open={isDeleting}
              title="Delete job?"
              describedBy={CONFIRM_DESCRIPTION_ID}
              onClose={() => setIsDeleting(false)}
            >
              {isDeleting && (
                <DeleteJobConfirmation
                  job={job}
                  onConfirm={handleDelete}
                  onCancel={() => setIsDeleting(false)}
                />
              )}
            </Modal>
          </>
        );
      }}
    </LoadBoundary>
  );
}

export function JobDetailPage() {
  const { id = "" } = useParams();
  const loadJobs = useCallback(() => listJobs(), []);
  const jobs = useLoad(loadJobs);

  return (
    <AppShell>
      <Link
        to={ROUTES.jobs}
        className={classNames(
          LINK_CLASSES,
          "mb-2 inline-flex min-h-11 items-center text-sm",
        )}
      >
        Back to jobs
      </Link>
      <JobContent state={jobs.state} id={id} onChanged={jobs.reload} />
    </AppShell>
  );
}
