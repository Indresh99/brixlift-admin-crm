import EditRoundedIcon from "@mui/icons-material/EditRounded";
import ProjectEditor from "../components/ProjectEditor";
import { useState } from "react";
import ProjectImport from "../components/ProjectImport";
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
  { key: "evidenceDue", label: "Evidence review" },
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
  const [editing, setEditing] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const projectRows = useCrmResource(crmApi.getProjects, [], refresh);
  const [dueOnly, setDueOnly] = useState(false);
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
  const due = projectRows.filter(row => row.evidenceDue && row.evidenceDue <= today);
  const boardColumns = columns;
  const liveProjects = projectRows.filter((project) => project.status === "Active").length;
  const reviewProjects = projectRows.filter(
    (project) => project.status === "Review",
  ).length;
  const riskyProjects = projectRows.filter(
    (project) => project.status === "At risk",
  ).length;
  const updateProject = async (id, draft) => {
    const row = projectRows.find(item => item.id === id);
    const changes = {};
    for (const key of ["manager", "budget", "status"]) {
      if (draft[key] !== row[key]) changes[key] = key === "budget" ? parseIndianMoney(draft[key]) : draft[key];
    }
    await crmApi.updateProject(id, changes);
    setRefresh(value => value + 1);
  };

  return (
    <>
      <PageHeader
        eyebrow="Delivery"
        title="Projects"
        description="Review developments, manage assignments and track project status."
        actionLabel="Add project"
        onAction={() => setEditing("new")}
        secondaryAction={<ProjectImport saved={() => setRefresh(value => value + 1)} />}
        actionIcon={<AddRoundedIcon />}
      />

      {editing && <ProjectEditor id={editing === "new" ? null : editing} close={()=>setEditing(null)} saved={()=>{
        setEditing(null);
        setRefresh(value=>value+1);
      }}/>}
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
            subtitle="Select a project to review it or use the pencil to edit. Active manual and imported projects appear on the website unless blacklisted."
          >
            <label><input type="checkbox" checked={dueOnly} onChange={event => setDueOnly(event.target.checked)} />
              Evidence due for review ({due.length})
            </label>
            <DataTable
              rowActions={[{label:"Edit project",icon:<EditRoundedIcon/>,disabled:(_, dirty)=>dirty, onClick:row=>setEditing(row.id)}]}
              columns={boardColumns}
              rows={dueOnly ? due : projectRows}
              onRowUpdate={updateProject}
            />
          </SectionCard>
        </Grid>
      </Grid>
    </>
  );
}

export default Projects;
