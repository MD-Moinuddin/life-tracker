import { useEffect, useState } from "react";
import { AddButton } from "../components/AddButton";
import { JobForm } from "../components/jobs/JobForm";
import { JobList } from "../components/jobs/JobList";
import { JobsEmptyState } from "../components/jobs/JobsEmptyState";
import { AppShell } from "../components/layout/AppShell";
import { LoadMessage } from "../components/LoadBoundary";
import { Modal } from "../components/Modal";
import { PageHeader } from "../components/ui/PageHeader";
import { useToast } from "../hooks/useToast";
import { pluralize } from "../lib/plural";
import { createJob, listJobs } from "../lib/jobs-api";
import type { JobInput, JobWithShiftCount } from "../lib/jobs-api";

type LoadStatus = "loading" | "ready" | "error";

export function JobsPage() {
  const toast = useToast();
  const [jobs, setJobs] = useState<JobWithShiftCount[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [isAddOpen, setIsAddOpen] = useState(false);

  useEffect(() => {
    let ignore = false;

    listJobs()
      .then((loadedJobs) => {
        if (!ignore) {
          setJobs(loadedJobs);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!ignore) {
          setStatus("error");
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function handleCreate(values: JobInput) {
    const created = await createJob(values);
    setJobs((current) => [...current, { ...created, shiftCount: 0 }]);
    setIsAddOpen(false);
    toast.show("Job added");
  }

  const hasJobs = jobs.length > 0;

  return (
    <AppShell>
      <PageHeader
        title="Jobs"
        subtitle={
          status === "ready" && hasJobs
            ? pluralize(jobs.length, "job")
            : undefined
        }
        action={
          status === "ready" &&
          hasJobs && (
            <AddButton label="Add job" onClick={() => setIsAddOpen(true)} />
          )
        }
      />

      {status !== "ready" && <LoadMessage status={status} noun="your jobs" />}

      {status === "ready" && (
        <div>
          {hasJobs ? (
            <JobList jobs={jobs} />
          ) : (
            <JobsEmptyState onAdd={() => setIsAddOpen(true)} />
          )}

          <Modal
            open={isAddOpen}
            title="Add a job"
            onClose={() => setIsAddOpen(false)}
          >
            {isAddOpen && (
              <JobForm
                submitLabel="Add job"
                onSubmit={handleCreate}
                onCancel={() => setIsAddOpen(false)}
              />
            )}
          </Modal>
        </div>
      )}
    </AppShell>
  );
}
