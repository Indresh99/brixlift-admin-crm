import { useState } from "react";
import Button from "@mui/material/Button";
import ProjectDialog from "../components/ProjectDialog";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import AssignmentTurnedInRoundedIcon from "@mui/icons-material/AssignmentTurnedInRounded";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import Grid from "@mui/material/Grid";
import DataTable from "../components/DataTable";
import PageHeader from "../components/PageHeader";
import SectionCard from "../components/SectionCard";
import StatCard from "../components/StatCard";
import useCrmResource from "../hooks/useCrmResource";
import { crmApi } from "../services/crmApi";
import { parseIndianMoney } from "../utils/money";
import { monthChange } from "../utils/statChange";

const columns = [
  { key: "name", label: "Project" },
  { key: "manager", label: "Manager", editable: true },
  { key: "deadline", label: "Deadline" },
  { key: "budget", label: "Budget", editable: true, inputMode: "decimal" },
  {
    key: "status",
    label: "Status",
    editable: true,
    options: ["Planning", "Active", "Review", "At risk", "Closed"],
  },
];

function Projects() {
  const [dialog, setDialog] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const projectRows = useCrmResource(crmApi.getProjects, [], refresh);
  const boardColumns = columns.map(column => column.key !== "name" ? column : {
    ...column, render: (name, row) => row.magicbricksId
      ? <Button sx={{ textTransform: "none", textAlign: "left", p: 0 }} onClick={() => setDialog(row)}>{name}</Button>
      : name,
  });
  const liveProjects = projectRows.filter((project) => project.status === "Active").length;
  const reviewProjects = projectRows.filter(
    (project) => project.status === "Review",
  ).length;
  const riskyProjects = projectRows.filter(
    (project) => project.status === "At risk",
  ).length;
  const updateProject = (id, row) =>
    crmApi.updateProject(id, {
      manager: row.manager,
      budget: parseIndianMoney(row.budget),
      status: row.status,
    }).then(updated => {
      setRefresh(value => value + 1);
      return updated;
    });

  return (
    <>
      <PageHeader
        eyebrow="Delivery"
        title="Projects"
        description="Review developments, manage assignments and track project status."
        actionLabel="Import from Magicbricks"
        onAction={() => setDialog({})}
        actionIcon={<AddRoundedIcon />}
      />

      {dialog && <ProjectDialog projectId={dialog.id} close={() => setDialog(null)}
        onSaved={() => setRefresh(value => value + 1)} />}
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            title="Active projects"
            value={String(liveProjects)}
            change={monthChange(projectRows, (project) => project.status === "Active")}
            icon={<AssignmentTurnedInRoundedIcon />}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            title="In review"
            value={String(reviewProjects)}
            change={monthChange(projectRows, (project) => project.status === "Review")}
            icon={<PendingActionsRoundedIcon />}
            color="warning.main"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            title="At risk"
            value={String(riskyProjects)}
            change={monthChange(projectRows, (project) => project.status === "At risk")}
            icon={<WarningAmberRoundedIcon />}
            color="error.main"
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <SectionCard
            title="Project board"
            subtitle="Select a project to review its details. Saving an imported project as Active publishes it on the website unless it is blacklisted."
          >
            <DataTable
              columns={boardColumns}
              rows={projectRows}
              onRowUpdate={updateProject}
            />
          </SectionCard>
        </Grid>
      </Grid>
    </>
  );
}

export default Projects;
