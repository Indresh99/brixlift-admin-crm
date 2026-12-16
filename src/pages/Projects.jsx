import EditRoundedIcon from "@mui/icons-material/EditRounded";
import ProjectEditor from "../components/ProjectEditor";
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
  const [editing, setEditing] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const projectRows = useCrmResource(crmApi.getProjects, [], refresh);
  const boardColumns = columns.map(column => column.key !== "name" ? column : {
    ...column, render: (name, row) => row.hasDetails || row.magicbricksId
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
        secondaryAction={<Button variant="outlined" onClick={() => setDialog({})}>Import from Magicbricks</Button>}
        actionIcon={<AddRoundedIcon />}
      />

      {editing && <ProjectEditor id={editing === "new" ? null : editing} close={()=>setEditing(null)} saved={()=>{
        setEditing(null);
        setRefresh(value=>value+1);
      }}/>}
      {dialog && <ProjectDialog projectId={dialog.id} close={() => setDialog(null)}
        edit={id => { setDialog(null); setEditing(id); }}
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
            subtitle="Select a project to review it or use the pencil to edit. Active manual and imported projects appear on the website unless blacklisted."
          >
            <DataTable
              rowActions={[{label:"Edit project",icon:<EditRoundedIcon/>,disabled:(_, dirty)=>dirty, onClick:row=>setEditing(row.id)}]}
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
