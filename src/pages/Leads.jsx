import BlogCardOrigin from "../components/BlogCardOrigin";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import FileDownloadRoundedIcon from "@mui/icons-material/FileDownloadRounded";
import HowToRegRoundedIcon from "@mui/icons-material/HowToRegRounded";
import LocalPhoneRoundedIcon from "@mui/icons-material/LocalPhoneRounded";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import DataTable from "../components/DataTable";
import PageHeader from "../components/PageHeader";
import SectionCard from "../components/SectionCard";
import useCrmResource from "../hooks/useCrmResource";
import { crmApi } from "../services/crmApi";
import { formatDateTime } from "../utils/formatDateTime";
import { formatIndianMoney } from "../utils/money";
import { moneyToNumber } from "../utils/statChange";

import LeadForm from "../components/LeadForm";
import LeadFilters from "../components/LeadFilters";
import { RecordName } from "../components/RecordControls";
import { SalesPanel, SalesRules } from "../components/Sales";
const LEAD_STATUSES = [
  "New",
  "Contact pending",
  "Contacted",
  "Qualified",
  "Site visit scheduled",
  "Visited",
  "Negotiation",
  "On hold",
];

function phoneDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

function whatsappNumber(value) {
  const digits = phoneDigits(value);
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function whatsappMessage(lead, salespersonName) {
  return encodeURIComponent(
    `Hi ${lead.name || ""}, this is ${salespersonName || "Brixlift"} from Brixlift regarding your property enquiry.`,
  );
}

function Leads() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestingVisit = searchParams.get("requestVisit") === "1";
  const focusedLeadId = searchParams.get("leadId") || "";
  const [refreshKey, setRefreshKey] = useState(0);
  const [leadToConvert, setLeadToConvert] = useState(null);
  const [leadToDelete, setLeadToDelete] = useState(null);
  const [leadToUpdate, setLeadToUpdate] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadDialogOpen, setDownloadDialogOpen] = useState(false);
  const [deleteRemark, setDeleteRemark] = useState("");
  const [creating, setCreating] = useState(false);
  const [failed, setFailed] = useState(false);
  const [filters, setFilters] = useState({});
  const [leadPage, setLeadPage] = useState({
    content: [],
    page: 0,
    size: 10,
    totalElements: 0,
    totalPages: 0,
  });
  const [leadPageRequest, setLeadPageRequest] = useState({
    page: 0,
    size: 10,
  });
  const [leadSearch, setLeadSearch] = useState("");
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [uploadState, setUploadState] = useState({
    active: false,
    progress: 0,
    message: "",
  });
  const [excelFilters, setExcelFilters] = useState({
    fromDate: "",
    toDate: "",
    location: "",
    projectName: "",
    source: "",
    status: "",
    owner: "",
    active: "",
  });
  const effectiveLeadPageRequest = useMemo(
    () =>
      focusedLeadId
        ? { size: leadPageRequest.size, page: 0, leadId: focusedLeadId }
        : { ...leadPageRequest, ...filters },
    [focusedLeadId, leadPageRequest, filters],
  );
  function applyFilters(next, query = leadSearch) {
    if (focusedLeadId) setSearchParams({});
    setFilters(next);
    setLeadsLoading(true);
    setLeadPageRequest((current) => ({ ...current, page: 0, q: query.trim() }));
  }
  useEffect(() => {
    let active = true;

    crmApi
      .getLeads(effectiveLeadPageRequest)
      .then((payload) => {
        if (!active) return;
        setFailed(false);
        if (
          !focusedLeadId &&
          effectiveLeadPageRequest.page > 0 &&
          payload.content?.length === 0
        ) {
          setLeadPageRequest((current) => ({ ...current, page: 0 }));
          return;
        }
        setLeadPage({
          content: payload.content || [],
          page: payload.page || 0,
          size: payload.size || effectiveLeadPageRequest.size,
          totalElements: payload.totalElements || 0,
          totalPages: payload.totalPages || 0,
        });
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      })
      .finally(() => {
        if (active) {
          setLeadsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [effectiveLeadPageRequest, refreshKey, focusedLeadId]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const query = leadSearch.trim();
      setLeadPageRequest((current) => {
        if ((current.q || "") === query && current.page === 0) {
          return current;
        }
        setLeadsLoading(true);
        return { ...current, page: 0, q: query };
      });
    }, 350);

    return () => clearTimeout(timeout);
  }, [leadSearch]);

  const leadRows = leadPage.content;
  const users = useCrmResource(crmApi.getAssignableUsers, []);
  const filterOptions = useCrmResource(
    crmApi.getLeadFilters,
    {
      statuses: [],
      sources: [],
      locations: [],
      projects: [],
      owners: [],
    },
    refreshKey,
  );
  const leadFilterOptions = {
    statuses: filterOptions.statuses || [],
    sources: filterOptions.sources || [],
    locations: filterOptions.locations || [],
    projects: filterOptions.projects || [],
    owners: filterOptions.owners || [],
  };
  const hotLeads = leadRows.filter((lead) => lead.temperature === "Hot").length;
  const averageDealSize = leadRows.length
    ? leadRows.reduce((total, lead) => total + moneyToNumber(lead.value), 0) /
      leadRows.length
    : 0;
  const canAssign = user?.role === "OWNER" || user?.role === "MANAGER";
  const [selected, setSelected] = useState(null);
  const columns = [
    {
      key: "name",
      label: "Lead",
      minWidth: 150,
      render: (name, row) => (
        <Stack>
          <RecordName
            name={name}
            label="Open sales history"
            onClick={() => setSelected(row)}
          />
          <Typography variant="caption" color="text.secondary">
            {[row.projectName, row.location].filter(Boolean).join(" · ")}
          </Typography>
        </Stack>
      ),
    },
    {
      key: "contact",
      label: "Phone",
      minWidth: 180,
      render: (value, row) => {
        const digits = phoneDigits(value);
        const waNumber = whatsappNumber(value);
        if (!digits) return "-";
        return (
          <Stack
            direction="row"
            spacing={0.5}
            sx={{ alignItems: "center", flexWrap: "wrap" }}
          >
            <Typography variant="body2" sx={{ minWidth: 92 }}>
              {value}
            </Typography>
            <IconButton
              component="a"
              href={`tel:${digits}`}
              size="small"
              aria-label={`Call ${row.name || "lead"}`}
            >
              <LocalPhoneRoundedIcon fontSize="small" />
            </IconButton>
            <IconButton
              component="a"
              href={`https://wa.me/${waNumber}?text=${whatsappMessage(row, user?.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              size="small"
              aria-label={`WhatsApp ${row.name || "lead"}`}
              sx={{ color: "#128C7E" }}
            >
              <WhatsAppIcon fontSize="small" />
            </IconButton>
          </Stack>
        );
      },
    },
    { key: "status", label: "Stage" },
    {
      key: "leadScore",
      label: "Sales history",
      render: (score, row) => (
        <Button size="small" color="secondary" onClick={() => setSelected(row)}>
          {[row.temperature, score].filter((v) => v != null).join(" · ") ||
            "View history"}
        </Button>
      ),
    },
    {
      key: "followUpAt",
      label: "Next follow-up",
      minWidth: 135,
      render: (value) => {
        if (!value) return "—";
        const overdue = Date.parse(value) < Date.now();
        return (
          <Stack>
            <Typography variant="body2" color={overdue ? "error" : "inherit"}>
              {formatDateTime(value)}
            </Typography>
            {overdue && (
              <Typography variant="caption" color="error">
                Overdue
              </Typography>
            )}
          </Stack>
        );
      },
    },
    {
      key: "source",
      label: "Source / owner",
      render: (value, row) => (
        <Stack>
          {value || "—"}
          <Typography variant="caption" color="text.secondary">
            {row.owner}
          </Typography>
          <BlogCardOrigin origin={row.blogCardOrigin} compact />
        </Stack>
      ),
    },
  ];
  const updateExcelFilter = (event) => {
    setExcelFilters((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };
  const uploadExcel = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadState({
      active: true,
      progress: 0,
      message: "Uploading Excel...",
    });
    try {
      const result = await crmApi.uploadLeadsExcel(file, (progress) => {
        setUploadState({
          active: true,
          progress,
          message:
            progress >= 100
              ? "Processing Excel and checking duplicates..."
              : `Uploading Excel... ${progress}%`,
        });
      });
      setUploadState({
        active: false,
        progress: 100,
        message: `${result?.imported || 0} leads imported successfully. ${result?.skippedDuplicates || 0} duplicates skipped.`,
      });
      setLeadsLoading(true);
      setLeadPageRequest((current) => ({ ...current, page: 0 }));
      setRefreshKey((current) => current + 1);
    } catch {
      setUploadState({ active: false, progress: 0, message: "" });
    }
  };
  const downloadExcel = async () => {
    setDownloading(true);
    try {
      const blob = await crmApi.downloadLeadsExcel(excelFilters);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "enquiries.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setDownloadDialogOpen(false);
    } catch {
      /* Errors are reported by the API client. */
    } finally {
      setDownloading(false);
    }
  };
  const convertLead = async () => {
    if (!leadToConvert) return;
    await crmApi.convertLeadToCustomer(leadToConvert.id);
    setLeadToConvert(null);
    setLeadsLoading(true);
    setRefreshKey((current) => current + 1);
  };
  const deleteLead = async () => {
    if (!leadToDelete) return;
    await crmApi.deleteLead(leadToDelete.id, { remark: deleteRemark.trim() });
    setLeadToDelete(null);
    setDeleteRemark("");
    setLeadsLoading(true);
    setRefreshKey((current) => current + 1);
  };
  const rowActions = [
    {
      label: "Update lead",
      icon: <EditRoundedIcon fontSize="small" />,
      onClick: setLeadToUpdate,
      disabled: (row) => ["Booked", "Lost"].includes(row.status),
    },
    ...(canAssign
      ? [
          {
            label: "Delete lead",
            icon: <DeleteRoundedIcon fontSize="small" />,
            disabled: (row) => ["Booked", "Lost"].includes(row.status),
            onClick: (row) => {
              setLeadToDelete(row);
              setDeleteRemark("");
            },
          },
          {
            label: "Convert to customer",
            icon: <HowToRegRoundedIcon fontSize="small" />,
            onClick: setLeadToConvert,
            disabled: (row) => !["Hot", "Qualified"].includes(row.status),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Leads"
        description="Open a lead to record activity or request a site visit."
        actionLabel={canAssign ? "Add lead" : undefined}
        actionIcon={<AddRoundedIcon />}
        onAction={() => setCreating(true)}
        secondaryAction={
          <>
            {canAssign && (
              <Button
                component="label"
                color="inherit"
                disabled={uploadState.active}
                startIcon={<UploadFileRoundedIcon />}
              >
                Import
                <input
                  hidden
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={uploadExcel}
                />
              </Button>
            )}
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<FileDownloadRoundedIcon />}
              onClick={() => setDownloadDialogOpen(true)}
            >
              Export
            </Button>
          </>
        }
      />
      <SectionCard>
        <LeadFilters
          stages={LEAD_STATUSES}
          users={users}
          filters={filters}
          apply={applyFilters}
          search={leadSearch}
          setSearch={(value) => {
            if (focusedLeadId) setSearchParams({});
            setLeadSearch(value);
          }}
        />
        {requestingVisit && (
          <Alert
            severity="info"
            sx={{ mb: 2 }}
            onClose={() => setSearchParams({})}
          >
            Select a lead to request a site visit.
          </Alert>
        )}
        {focusedLeadId && (
          <Alert
            severity="info"
            sx={{ mb: 2 }}
            action={
              <Button
                onClick={() => {
                  setLeadSearch("");
                  applyFilters({}, "");
                }}
              >
                Show all
              </Button>
            }
          >
            Showing lead #{focusedLeadId}
          </Alert>
        )}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1.5,
            mb: 1.5,
          }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
            {leadsLoading
              ? "Loading leads…"
              : failed
                ? "Leads unavailable"
                : leadPage.totalElements + " leads"}
          </Typography>
          {!failed && !leadsLoading && leadRows.length > 0 && (
            <Typography variant="body2" color="text.secondary">
              On this page · {hotLeads} hot ·{" "}
              {formatIndianMoney(averageDealSize)} average deal
            </Typography>
          )}
          <Box sx={{ flexGrow: 1 }} />
          {["OWNER", "ADMIN"].includes(user?.role) && (
            <SalesRules users={users} />
          )}
        </Box>
        {selected && (
          <SalesPanel
            requestingVisit={requestingVisit}
            lead={selected}
            canAssign={canAssign}
            close={() => setSelected(null)}
            refresh={() => {
              if (requestingVisit) setSearchParams({});
              setRefreshKey((k) => k + 1);
            }}
          />
        )}
        {(creating || leadToUpdate) && (
          <LeadForm
            lead={leadToUpdate}
            users={users}
            locations={leadFilterOptions.locations}
            stages={LEAD_STATUSES}
            canAssign={canAssign}
            close={() => {
              setCreating(false);
              setLeadToUpdate(null);
            }}
            onSaved={() => {
              if (creating) {
                setLeadSearch("");
                applyFilters({}, "");
              }
              setCreating(false);
              setLeadToUpdate(null);
              setLeadsLoading(true);
              setRefreshKey((k) => k + 1);
            }}
          />
        )}
        {uploadState.message && (
          <Alert
            severity={uploadState.active ? "info" : "success"}
            sx={{ mb: 2 }}
          >
            <Stack spacing={1}>
              <Typography variant="body2">{uploadState.message}</Typography>
              {uploadState.active && (
                <LinearProgress
                  variant="determinate"
                  value={uploadState.progress}
                />
              )}
            </Stack>
          </Alert>
        )}
        {leadsLoading && <LinearProgress sx={{ mb: 2 }} />}
        {failed && !leadsLoading && (
          <Alert
            severity="error"
            action={
              <Button
                onClick={() => {
                  setLeadsLoading(true);
                  setRefreshKey((k) => k + 1);
                }}
              >
                Retry
              </Button>
            }
          >
            Could not load leads.
          </Alert>
        )}
        {!failed && !leadsLoading && (
          <DataTable
            responsive
            emptyMessage="No leads found. Try another search or change the filters."
            columns={columns}
            rows={leadRows}
            rowActions={rowActions}
            pagination={{
              count: leadPage.totalElements,
              page: leadPage.page,
              rowsPerPage: leadPageRequest.size,
              onPageChange: (_event, page) => {
                setLeadsLoading(true);
                setLeadPageRequest((current) => ({ ...current, page }));
              },
              onRowsPerPageChange: (event) => {
                setLeadsLoading(true);
                setLeadPageRequest({
                  ...leadPageRequest,
                  page: 0,
                  size: Number(event.target.value),
                });
              },
            }}
          />
        )}
      </SectionCard>

      <Dialog
        open={downloadDialogOpen}
        onClose={() => setDownloadDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Export leads to Excel</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" sx={{ mb: 2 }} color="text.secondary">
            Choose what to export. These filters are independent of the lead
            list.
          </Typography>
          <Grid container spacing={2} sx={{ pt: 1 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="From date"
                name="fromDate"
                type="date"
                value={excelFilters.fromDate}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="To date"
                name="toDate"
                error={Boolean(
                  excelFilters.toDate &&
                  excelFilters.fromDate > excelFilters.toDate,
                )}
                helperText={
                  excelFilters.toDate &&
                  excelFilters.fromDate > excelFilters.toDate
                    ? "Choose a later end date"
                    : ""
                }
                type="date"
                value={excelFilters.toDate}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Location"
                name="location"
                value={excelFilters.location}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
              >
                <MenuItem value="">All locations</MenuItem>
                {leadFilterOptions.locations.map((location) => (
                  <MenuItem key={location} value={location}>
                    {location}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Project"
                name="projectName"
                value={excelFilters.projectName}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
              >
                <MenuItem value="">All projects</MenuItem>
                {leadFilterOptions.projects.map((project) => (
                  <MenuItem key={project} value={project}>
                    {project}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Source"
                name="source"
                value={excelFilters.source}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
              >
                <MenuItem value="">All sources</MenuItem>
                {leadFilterOptions.sources.map((source) => (
                  <MenuItem key={source} value={source}>
                    {source}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Status"
                name="status"
                value={excelFilters.status}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
              >
                <MenuItem value="">All statuses</MenuItem>
                {leadFilterOptions.statuses.map((status) => (
                  <MenuItem key={status} value={status}>
                    {status}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Owner"
                name="owner"
                value={excelFilters.owner}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
              >
                <MenuItem value="">All owners</MenuItem>
                {leadFilterOptions.owners.map((owner) => (
                  <MenuItem key={owner} value={owner}>
                    {owner}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                select
                label="Lead state"
                name="active"
                value={excelFilters.active}
                onChange={updateExcelFilter}
                fullWidth
                size="small"
              >
                <MenuItem value="">All leads</MenuItem>
                <MenuItem value="true">Active only</MenuItem>
                <MenuItem value="false">Inactive only</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDownloadDialogOpen(false)}>Cancel</Button>
          <Button
            disabled={
              downloading ||
              Boolean(
                excelFilters.toDate &&
                excelFilters.fromDate > excelFilters.toDate,
              )
            }
            variant="contained"
            onClick={downloadExcel}
          >
            Download
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(leadToConvert)}
        onClose={() => setLeadToConvert(null)}
      >
        <DialogTitle>Convert lead to customer?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Convert {leadToConvert?.name} to a customer? This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLeadToConvert(null)}>Cancel</Button>
          <Button variant="contained" onClick={convertLead}>
            Convert lead
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(leadToDelete)}
        onClose={() => {
          setLeadToDelete(null);
          setDeleteRemark("");
        }}
      >
        <DialogTitle>Delete lead?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Enter a reason for deleting {leadToDelete?.name}. This cannot be
            undone.
          </DialogContentText>
          <TextField
            label="Delete remark"
            value={deleteRemark}
            onChange={(event) => setDeleteRemark(event.target.value)}
            required
            fullWidth
            multiline
            minRows={3}
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setLeadToDelete(null);
              setDeleteRemark("");
            }}
          >
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={deleteLead}
            disabled={!deleteRemark.trim()}
          >
            Delete lead
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default Leads;
