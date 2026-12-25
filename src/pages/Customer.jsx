import BlogCardOrigin from "../components/BlogCardOrigin";
import { Link } from "react-router-dom";
import { Tabs, Tab, Paper, LinearProgress, Box } from "@mui/material";
import { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stack,
  Typography,
} from "@mui/material";
import DataTable from "../components/DataTable";
import SectionCard from "../components/SectionCard";
import PageHeader from "../components/PageHeader";
import {
  FilterSelect,
  SearchField,
  ToolbarRow,
  RecordName,
} from "../components/RecordControls";
import { useCrmResourceState } from "../hooks/useCrmResource";
import { crmApi } from "../services/crmApi";

export default function Customer() {
  const [refresh, setRefresh] = useState(0);
  const { data: rows, status: loadStatus } = useCrmResourceState(
    crmApi.getCustomers,
    [],
    refresh,
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [assignee, setAssignee] = useState("");
  const [sort, setSort] = useState("Newest");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [tab, setTab] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const options = (key) =>
    [...new Set(rows.map((row) => row[key]).filter(Boolean))].sort();
  const change = (setter) => (value) => {
    setter(value);
    setPage(0);
  };
  const filtered = rows
    .filter(
      (row) =>
        (!status || status === row.status) &&
        (!assignee || assignee === (row.contact || "Unassigned")) &&
        [row.name, row.contact].some((value) =>
          String(value || "")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        ),
    )
    .sort((a, b) =>
      sort === "Name A–Z"
        ? String(a.name).localeCompare(String(b.name))
        : ((Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)) *
          (sort === "Newest" ? 1 : -1),
    );
  const hasFilters = Boolean(query || status || assignee);
  const [buyer, setBuyer] = useState(null);
  const [busy, setBusy] = useState(false);
  async function open(id, withdraw = false) {
    setError("");
    setConfirm(false);
    if (!withdraw) setTab(0);
    setBusy(true);
    try {
      if (withdraw) await crmApi.withdraw(id);
      setBuyer(await crmApi.buyer(id));
    } catch (err) {
      setError(err.message || "Could not load customer details.");
      setBuyer(null);
    } finally {
      setBusy(false);
    }
  }
  const columns = [
    {
      key: "name",
      label: "Buyer",
      render: (name, row) => (
        <RecordName
          name={name}
          disabled={busy}
          onClick={() => open(row.id)}
          label="View customer profile"
        />
      ),
    },
    { key: "contact", label: "Assigned to", render: (v) => v || "Unassigned" },
    { key: "status", label: "Status" },
    {
      key: "createdAt",
      label: "Added",
      render: (value) =>
        value
          ? new Date(value).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })
          : "—",
    },
  ];
  const profile = buyer?.preferences?.[0];
  return (
    <>
      <PageHeader
        title="Customers"
        eyebrow="Sales"
        description="Select a buyer to review preferences, property interests and contact permissions."
      />
      <SectionCard>
        <ToolbarRow>
          <SearchField
            value={query}
            onChange={change(setQuery)}
            placeholder="Search buyer or salesperson"
          />
          <FilterSelect
            label="Status"
            options={options("status")}
            value={status}
            onChange={change(setStatus)}
          />
          <FilterSelect
            label="Assigned to"
            options={[
              ...new Set(rows.map((row) => row.contact || "Unassigned")),
            ].sort()}
            value={assignee}
            onChange={change(setAssignee)}
          />
          {hasFilters && (
            <Button
              onClick={() => {
                setQuery("");
                setStatus("");
                setAssignee("");
                setPage(0);
              }}
            >
              Clear all
            </Button>
          )}
        </ToolbarRow>
        {loadStatus === "error" ? (
          <Alert
            severity="error"
            action={
              <Button onClick={() => setRefresh((n) => n + 1)}>Retry</Button>
            }
          >
            Could not load customers.
          </Alert>
        ) : loadStatus === "loading" ? (
          <LinearProgress aria-label="Loading customers" />
        ) : (
          <>
            <ToolbarRow>
              <Typography
                variant="subtitle2"
                sx={{ flexGrow: 1, fontWeight: 700 }}
              >
                {filtered.length} of {rows.length} customers
              </Typography>
              <Box
                component="label"
                sx={{ fontSize: 14, color: "text.secondary" }}
              >
                Sort by{" "}
                <Box
                  component="select"
                  value={sort}
                  onChange={(e) => change(setSort)(e.target.value)}
                  sx={{
                    font: "inherit",
                    color: "text.primary",
                    border: 0,
                    bgcolor: "transparent",
                    py: 1,
                  }}
                >
                  {["Newest", "Oldest", "Name A–Z"].map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </Box>
              </Box>
            </ToolbarRow>
            {busy && <LinearProgress aria-label="Loading buyer" />}
            {error && (
              <Alert severity="error" onClose={() => setError("")}>
                {error}
              </Alert>
            )}
            <DataTable
              responsive
              columns={columns}
              rows={filtered.slice(page * size, (page + 1) * size)}
              emptyMessage={
                hasFilters
                  ? "No matching customers. Try clearing filters."
                  : "No customers yet."
              }
              pagination={{
                count: filtered.length,
                page,
                rowsPerPage: size,
                onPageChange: (_, next) => setPage(next),
                onRowsPerPageChange: (e) =>
                  change(setSize)(Number(e.target.value)),
              }}
            />
          </>
        )}
      </SectionCard>
      <Dialog
        open={!!buyer}
        onClose={() => !busy && setBuyer(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {buyer?.name}{" "}
          <Typography component="span" variant="body2" color="text.secondary">
            {buyer?.status}
          </Typography>
        </DialogTitle>
        <Tabs
          variant="scrollable"
          value={tab}
          onChange={(_, next) => setTab(next)}
          aria-label="Customer details"
        >
          {["Overview", "Sales history", "Website activity", "Permissions"].map(
            (label) => (
              <Tab key={label} label={label} />
            ),
          )}
        </Tabs>
        <DialogContent dividers key={tab}>
          <Stack spacing={2} sx={{ overflowWrap: "anywhere" }}>
            {tab === 0 && (
              <>
                {buyer?.status === "Review" && (
                  <Alert severity="warning">
                    Possible shared number. Check buyer identity before linking
                    records.
                  </Alert>
                )}
                <Typography>
                  {buyer?.phone || "No mobile supplied"}{" "}
                  {buyer?.phone && "· Unverified"}
                  <br />
                  {buyer?.email}
                </Typography>
                <Typography variant="h6">Buyer preferences</Typography>
                <Typography>
                  {[
                    profile?.location,
                    profile?.bhk,
                    profile?.purpose,
                    profile?.timeline,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "No preferences supplied"}
                </Typography>
                {["minBudget", "maxBudget"].map(
                  (key) =>
                    profile?.[key] != null && (
                      <Typography key={key}>
                        {key === "minBudget" ? "Minimum" : "Maximum"} budget ₹
                        {profile[key].toLocaleString("en-IN")}
                      </Typography>
                    ),
                )}
              </>
            )}
            {tab === 2 && (
              <>
                <Typography variant="h6">Shared website activity</Typography>
                {buyer?.sharingHistory?.map((entry, index) => (
                  <Typography key={index} variant="caption">
                    {entry.decision} · {entry.noticeVersion} ·{" "}
                    {new Date(entry.recordedAt).toLocaleString("en-IN")}
                  </Typography>
                ))}
                {!buyer?.buyerActivity?.length && (
                  <Typography color="text.secondary">
                    No shared website activity available.
                  </Typography>
                )}
                <Stack spacing={1} sx={{ maxHeight: 240, overflowY: "auto" }}>
                  {buyer?.buyerActivity?.map((entry, index) => (
                    <Paper
                      key={index}
                      variant="outlined"
                      sx={{ p: 1, overflowWrap: "anywhere" }}
                    >
                      <Typography>
                        {entry.kind.replaceAll("_", " ").toLowerCase()} ·{" "}
                        {entry.subject?.replaceAll("-", " ")}
                      </Typography>
                      <Typography variant="caption">
                        {new Date(entry.recordedAt).toLocaleString("en-IN")}
                      </Typography>
                    </Paper>
                  ))}
                </Stack>
              </>
            )}
            {tab === 1 && (
              <>
                <Typography variant="h6">
                  Property interests and sales history
                </Typography>
                {!buyer?.leads?.length && "No linked leads visible"}
                {buyer?.leads?.map((lead) => (
                  <Paper
                    variant="outlined"
                    key={lead.id}
                    sx={{ p: 2, overflowWrap: "anywhere" }}
                  >
                    <Typography fontWeight={700}>
                      {lead.projectName || lead.location || "General enquiry"} ·{" "}
                      {lead.status}
                    </Typography>
                    {lead.active && (
                      <Link to={"/leads?leadId=" + lead.id}>
                        Open lead #{lead.id}
                      </Link>
                    )}
                    <Typography>
                      {lead.temperature} · {lead.leadScore} points ·{" "}
                      {lead.owner}
                    </Typography>
                    <Typography>
                      {lead.source} · {lead.enqueryType} ·{" "}
                      {lead.createdAt?.slice(0, 10)}
                    </Typography>
                    <Typography>{lead.message}</Typography>
                    <BlogCardOrigin origin={lead.blogCardOrigin} />
                    {lead.followUpAt && (
                      <Typography fontWeight={600}>
                        Next follow-up ·{" "}
                        {new Date(lead.followUpAt).toLocaleString("en-IN")}
                      </Typography>
                    )}
                    {lead.notes && (
                      <Typography>Notes · {lead.notes}</Typography>
                    )}
                    {lead.history?.map((event, i) => (
                      <Stack key={i} sx={{ mt: 2 }}>
                        <Typography variant="caption">
                          {new Date(event.occurredAt).toLocaleString("en-IN")} ·{" "}
                          {event.kind}
                        </Typography>
                        <Typography>
                          {event.detail}{" "}
                          {event.amount &&
                            "₹" + event.amount.toLocaleString("en-IN")}
                        </Typography>
                        {event.dueAt && (
                          <Typography>
                            {new Date(event.dueAt).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                            })}{" "}
                            IST
                          </Typography>
                        )}
                      </Stack>
                    ))}
                  </Paper>
                ))}
              </>
            )}
            {tab === 3 && (
              <>
                <Typography variant="h6">Enquiry permission</Typography>
                {!buyer?.permissions?.length && "No permission recorded"}
                {buyer?.permissions?.map((p, i) => (
                  <Typography key={i}>
                    {p.decision} · {p.origin} {p.noticeVersion} ·{" "}
                    {new Date(p.recordedAt).toLocaleString("en-IN")}
                  </Typography>
                ))}
                {buyer?.permissions?.[0]?.decision === "GRANTED" && (
                  <Button
                    variant="outlined"
                    color="warning"
                    disabled={busy}
                    onClick={() => setConfirm(true)}
                  >
                    Record withdrawal
                  </Button>
                )}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setBuyer(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={confirm} onClose={() => setConfirm(false)}>
        <DialogTitle>Record withdrawal?</DialogTitle>
        <DialogContent>
          Confirm that {buyer?.name} has withdrawn permission for enquiry
          contact.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="warning"
            onClick={() => open(buyer.id, true)}
          >
            Record withdrawal
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
