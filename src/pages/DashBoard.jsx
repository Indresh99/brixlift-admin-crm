import EventRoundedIcon from "@mui/icons-material/EventRounded";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import HomeWorkRoundedIcon from "@mui/icons-material/HomeWorkRounded";
import PersonSearchRoundedIcon from "@mui/icons-material/PersonSearchRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import Alert from "@mui/material/Alert";
import { useState } from "react";
import Grid from "@mui/material/Grid";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useNavigate } from "react-router-dom";
import DataTable from "../components/DataTable";
import PageHeader from "../components/PageHeader";
import SectionCard from "../components/SectionCard";
import StatCard from "../components/StatCard";
import { useCrmResourceState } from "../hooks/useCrmResource";
import { crmApi } from "../services/crmApi";
import { formatIndianMoney } from "../utils/money";

const statIcons = [
  <AccountBalanceWalletRoundedIcon key="pipeline" />,
  <PersonSearchRoundedIcon key="leads" />,
  <GroupsRoundedIcon key="customers" />,
  <HomeWorkRoundedIcon key="properties" />,
];

const leadColumns = [
  { key: "name", label: "Lead" },
  { key: "status", label: "Status" },
  { key: "value", label: "Value" },
  { key: "priorityReason", label: "Why priority" },
];

const propertyColumns = [
  { key: "title", label: "Property" },
  {
    key: "price",
    label: "Price",
    render: (value) => formatIndianMoney(value),
  },
  { key: "city", label: "City" },
  { key: "status", label: "Status" },
];

const statColors = ["primary.main", "secondary.main", "info.main", "success.main"];

function DashboardContent({ resource, children }) {
  if (resource.status === "loading") return <LinearProgress aria-label="Loading" />;
  if (resource.status === "error") return <Alert severity="error">Data unavailable</Alert>;
  return children;
}

function DashBoard() {
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(0);
  const overview = useCrmResourceState(crmApi.getDashboardSummary, { stats: [], leads: [] }, attempt);
  const summary = overview.data;
  const pipeline = useCrmResourceState(crmApi.getDashboardPipeline, [], attempt);
  const tasks = useCrmResourceState(crmApi.getDashboardTasks, [], attempt);
  const failed = [overview, pipeline, tasks].some((resource) => resource.status === "error");
  const dashboardDescription =
    summary.role === "OWNER"
      ? "Sales and inventory across your company."
      : summary.role === "MANAGER"
        ? "Your team’s pipeline and follow-ups."
        : "Your assigned leads, customers and follow-ups.";
  const propertyActions = [
    {
      label: "Edit property",
      icon: <EditRoundedIcon fontSize="small" />,
      onClick: (row) => navigate(`/properties/${row.id}`),
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={new Intl.DateTimeFormat("en-IN", { dateStyle: "full" }).format(new Date())}
        title={summary.title || "Dashboard"}
        description={overview.status === "ready" ? dashboardDescription : ""}
        actionLabel="Site visits"
        onAction={() => navigate("/site-visits")}
        actionIcon={<EventRoundedIcon />}
      />

      {failed && (
        <Alert severity="warning" sx={{ mb: 2 }} action={<Button onClick={() => setAttempt(attempt + 1)}>Retry</Button>}>
          Some dashboard data could not be loaded.
        </Alert>
      )}
      {overview.status === "loading" && <LinearProgress aria-label="Loading summary" sx={{ mb: 2 }} />}
      <Grid container spacing={{ xs: 1.5, sm: 2.5 }} sx={{ "& > .MuiGrid-root > .MuiPaper-root": { height: "100%" } }}>
        {summary.stats.map((stat, index) => (
          <Grid key={stat.title} size={{ xs: 6, lg: 3 }}>
            <StatCard compact color={statColors[index]} {...stat} icon={statIcons[index]} />
          </Grid>
        ))}

        <Grid size={{ xs: 12, lg: 8 }}>
          <SectionCard
            title="Sales pipeline"
            subtitle="Qualified pipeline by deal stage"
          >
            <DashboardContent resource={pipeline}>
              {pipeline.data.length === 0 && <Typography color="text.secondary" variant="body2">No qualified deals yet.</Typography>}
              {pipeline.data.map((stage) => (
                <Box key={stage.label} sx={{ mb: 2.25 }}>
                  <Stack
                    direction="row"
                    sx={{ justifyContent: "space-between", mb: 0.75 }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>
                      {stage.label}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "text.secondary" }}>
                      {stage.value}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    aria-label={stage.label}
                    value={stage.value}
                    sx={{ borderRadius: 999, height: 8, bgcolor: "#edf1f4" }}
                  />
                </Box>
              ))}
            </DashboardContent>
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <SectionCard title="Today's follow-ups" subtitle="Leads needing attention now">
            <DashboardContent resource={tasks}>
              <Stack spacing={1.5}>
                {tasks.data.length === 0 && (
                  <Typography variant="body2" sx={{ color: "text.secondary" }}>
                    No urgent lead follow-ups right now.
                  </Typography>
                )}
                {tasks.data.map((task) => (
                  <Button
                    key={task.id || task.title}
                    variant="outlined"
                    endIcon={<ChevronRightRounded />}
                    fullWidth
                    onClick={() => navigate(`/leads?leadId=${task.leadId}`)}
                    sx={{
                      justifyContent: "space-between",
                      borderRadius: 2,
                      textTransform: "none",
                      textAlign: "left",
                    }}
                  >
                    {task.title}
                  </Button>
                ))}
              </Stack>
            </DashboardContent>
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            title="Priority leads"
            subtitle="Open leads ranked by buyer score"
            action={<Button onClick={() => navigate("/leads")}>View all</Button>}
          >
            <DashboardContent resource={overview}>
              {summary.leads.length === 0 ? (
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  No priority leads right now.
                </Typography>
              ) : (
                <DataTable columns={leadColumns} rows={summary.leads} />
              )}
            </DashboardContent>
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            title="Property snapshot"
            subtitle="Recently listed properties"
            action={<Button onClick={() => navigate("/properties")}>View all</Button>}
          >
            <DashboardContent resource={overview}>
              <DataTable
                columns={propertyColumns}
                rows={(summary.properties || []).slice(0, 5)}
                rowActions={propertyActions}
              />
            </DashboardContent>
          </SectionCard>
        </Grid>
      </Grid>
    </>
  );
}

export default DashBoard;
