import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import HomeWorkRoundedIcon from "@mui/icons-material/HomeWorkRounded";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import DataTable from "../components/DataTable";
import PageHeader from "../components/PageHeader";
import SectionCard from "../components/SectionCard";
import Stack from "@mui/material/Stack";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import StatCard from "../components/StatCard";
import useCrmResource from "../hooks/useCrmResource";
import { crmApi } from "../services/crmApi";
import { formatIndianMoney } from "../utils/money";
import { monthChange } from "../utils/statChange";
import { propertyFromExport } from "../utils/propertyExport";
import { emitToast } from "../toast/toastEvents";

function Properties() {
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);
  const [propertyToDelete, setPropertyToDelete] = useState(null);
  const importInputRef = useRef(null);
  const propertyRows = useCrmResource(crmApi.getProperties, [], refreshKey);
  const [projectFilter, setProjectFilter] = useState("all");
  const projects = new Map(propertyRows.filter(row => row.projectId)
    .map(row => [String(row.projectId), row.projectName]));
  const visibleRows = propertyRows.filter(row => projectFilter === "all" ||
    (row.projectId ? String(row.projectId) : row.projectName ? "unlinked" : "standalone") === projectFilter);
  const availableCount = propertyRows.filter(
    (property) => property.status === "AVAILABLE",
  ).length;
  const featuredCount = propertyRows.filter((property) => property.featured).length;
  const premiumCount = propertyRows.filter((property) => property.premium).length;

  const columns = [
    { key: "title", label: "Property" },
    { key: "projectName", label: "Project", render: value => value || "Standalone" },
    {
      key: "price",
      label: "Price",
      render: (value) => formatIndianMoney(value),
    },
    { key: "city", label: "City" },
    { key: "locality", label: "Locality" },
    {
      key: "premium",
      label: "Premium",
      render: (value) => (
        <Chip
          label={value ? "Premium" : "Standard"}
          color={value ? "warning" : "default"}
          size="small"
          variant={value ? "filled" : "outlined"}
          sx={{ fontWeight: 800 }}
        />
      ),
    },
    { key: "status", label: "Status" },
  ];

  const deleteProperty = async () => {
    if (!propertyToDelete) return;
    await crmApi.deleteProperty(propertyToDelete.id);
    setPropertyToDelete(null);
    setRefreshKey((current) => current + 1);
  };

  const importExport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      navigate("/properties/new", { state: { importedProperty: propertyFromExport(payload) } });
    } catch (error) {
      emitToast(error.message || "Unable to import property export.");
    }
  };

  const rowActions = [
    {
      label: "Edit property",
      icon: <EditRoundedIcon fontSize="small" />,
      onClick: (row) => navigate(`/properties/${row.id}`),
    },
    {
      label: "Delete property",
      icon: <DeleteRoundedIcon fontSize="small" />,
      onClick: setPropertyToDelete,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Inventory"
        title="Properties"
        description="Browse the property inventory and open a dedicated editor for complete listing details."
        actionIcon={<HomeWorkRoundedIcon />}
      />

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            title="Total properties"
            value={String(propertyRows.length)}
            change={monthChange(propertyRows)}
            icon={<HomeWorkRoundedIcon />}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            title="Available"
            value={String(availableCount)}
            change={monthChange(propertyRows, (property) => property.status === "AVAILABLE")}
            icon={<HomeWorkRoundedIcon />}
            color="success.main"
          />
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <StatCard
            title="Premium / featured"
            value={`${premiumCount}/${featuredCount}`}
            change={monthChange(propertyRows, (property) => property.premium || property.featured)}
            icon={<HomeWorkRoundedIcon />}
            color="warning.main"
          />
        </Grid>

        <Grid size={{ xs: 12 }}>
          <SectionCard
            title="Property list"
            subtitle="Filter inventory by project or view standalone properties."
            action={
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
              <input ref={importInputRef} hidden type="file" accept="application/json,.json" onChange={importExport} />
              <Button variant="outlined" startIcon={<UploadFileRoundedIcon />} onClick={() => importInputRef.current?.click()}>
                Import JSON
              </Button>
              <Button
                variant="contained"
                startIcon={<AddRoundedIcon />}
                sx={{ borderRadius: 2, textTransform: "none" }}
                onClick={() => navigate("/properties/new")}
              >
                Add property
              </Button>
              </Stack>
            }
          >
            <TextField select label="Project" size="small" sx={{ minWidth: 240, mb: 2 }}
              value={projectFilter} onChange={event => setProjectFilter(event.target.value)}>
              <MenuItem value="all">All properties</MenuItem>
              <MenuItem value="standalone">Standalone</MenuItem>
              <MenuItem value="unlinked">Unlinked project names</MenuItem>
              {[...projects].map(([id, name]) => <MenuItem key={id} value={id}>{name} · #{id}</MenuItem>)}
            </TextField>
            <DataTable key={projectFilter} columns={columns} rows={visibleRows} rowActions={rowActions} />
          </SectionCard>
        </Grid>
      </Grid>

      <Dialog
        open={Boolean(propertyToDelete)}
        onClose={() => setPropertyToDelete(null)}
      >
        <DialogTitle>Delete property?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will remove the property from the inventory.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPropertyToDelete(null)}>No</Button>
          <Button color="error" variant="contained" onClick={deleteProperty}>
            Yes
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default Properties;
