import { useState, useEffect } from "react";
import { useAuth } from "../auth/useAuth";
import PageHeader from "../components/PageHeader";
import SectionCard from "../components/SectionCard";
import DataTable from "../components/DataTable";
import {
  RecordName,
  FilterSelect,
  SearchField,
  ToolbarRow,
} from "../components/RecordControls";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import { Link, useNavigate } from "react-router-dom";
import {
  Alert,
  ToggleButtonGroup,
  ToggleButton,
  IconButton,
  LinearProgress,
  Box,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { crmApi } from "../services/crmApi";
import { VisitTime } from "../components/Sales";

import { today, monday, offset } from "../utils/visitDates";
const colors = {
  Pending: "warning",
  Confirmed: "info",
  Completed: "success",
  Cancelled: "default",
};

const shortDate = (day) =>
  new Date(day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const dateLabel = (day) =>
  new Date(day.slice(0, 10)).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const timeLabel = (v) => v.startsAt.slice(11, 16);
export default function Visits() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const canOpenLead = ["OWNER", "MANAGER", "SALES"].includes(user?.role);
  const [layout, setLayout] = useState("week");
  const [query, setQuery] = useState("");
  const [owner, setOwner] = useState("");
  const [saveError, setSaveError] = useState("");
  const [notice, setNotice] = useState("");
  const [start, setStart] = useState(() => monday(today()));
  const [rows, setRows] = useState([]);
  const [pending, setPending] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [selected, select] = useState(null);
  const [action, setAction] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    Promise.all([
      crmApi.visits(start, offset(start, 7)),
      crmApi.pendingVisits(),
    ])
      .then(([data, queue]) => {
        if (live) setPending(queue);
        if (live) {
          setRows(data);
          setError("");
        }
      })
      .catch((e) => {
        if (live) {
          setError(e.message);
          setRows([]);
          setPending([]);
        }
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [start, refresh]);
  function show(day) {
    setLoading(true);
    setError("");
    setNotice("");
    setStart(monday(day));
    setRefresh((n) => n + 1);
  }
  async function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    try {
      const updated = await crmApi.changeVisit(selected.id, {
        action,
        revision: selected.revision,
        startsAt: data.day ? data.day + "T" + data.hour : null,
        feedback: data.feedback,
      });
      select(null);
      show(updated.startsAt.slice(0, 10));
      setNotice("Visit updated · " + updated.status);
      if (status && updated.status !== status) setStatus("");
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const salesperson = (v) => v.owner || "Unassigned";
  const matches = (v) =>
    (!owner || salesperson(v) === owner) &&
    [v.name, v.project, salesperson(v)].some((text) =>
      String(text || "")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  const results = rows.filter(matches);
  const visible = results
    .filter((v) => !status || v.status === status)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const open = (v) => {
    select(v);
    setAction("");
    setSaveError("");
  };
  const columns = [
    {
      key: "name",
      label: "Buyer",
      render: (name, row) => (
        <RecordName name={name} onClick={() => open(row)} label="View visit" />
      ),
    },
    {
      key: "startsAt",
      label: "Date & time (IST)",
      render: (date, row) => dateLabel(date) + " · " + timeLabel(row),
    },
    { key: "project", label: "Project" },
    {
      key: "owner",
      label: "Salesperson",
      render: (_, row) => salesperson(row),
    },
    { key: "visitors", label: "Visitors" },
    { key: "status", label: "Status" },
  ];
  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Site visits"
        description="Visits last one hour. All times are in Pune (IST)."
        actionLabel={canOpenLead ? "Request visit" : undefined}
        actionIcon={<AddRounded />}
        onAction={() => navigate("/leads?requestVisit=1")}
      />
      <Stack spacing={2}>
        {!loading && pending.length > 0 && (
          <Box
            component="details"
            sx={{
              bgcolor: "#fff6e4",
              color: "#714509",
              borderRadius: 3,
              px: 2,
              py: 1.5,
            }}
          >
            <Box
              component="summary"
              sx={{ cursor: "pointer", fontWeight: 600, fontSize: 14 }}
            >
              Awaiting confirmation · {pending.length} across all dates
            </Box>
            <Stack
              sx={{
                maxHeight: 260,
                overflowY: "auto",
                mt: 1,
                alignItems: "start",
              }}
            >
              {pending.map((v) => (
                <Button
                  color="inherit"
                  key={v.id}
                  sx={{ textAlign: "left" }}
                  onClick={() => open(v)}
                >
                  {dateLabel(v.startsAt)} · {timeLabel(v)} · {v.name} ·{" "}
                  {v.project} · {salesperson(v)}
                </Button>
              ))}
            </Stack>
          </Box>
        )}
        {notice && (
          <Alert severity="success" onClose={() => setNotice("")}>
            {notice}
          </Alert>
        )}
        <SectionCard>
          <ToolbarRow>
            <Stack direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
              <IconButton
                aria-label="Previous week"
                onClick={() => show(offset(start, -7))}
              >
                <ChevronLeftRounded />
              </IconButton>
              <Typography variant="subtitle2" fontWeight={700}>
                {shortDate(start)} – {shortDate(offset(start, 6))}{" "}
                {offset(start, 6).slice(0, 4)}
              </Typography>
              <IconButton
                aria-label="Next week"
                onClick={() => show(offset(start, 7))}
              >
                <ChevronRightRounded />
              </IconButton>
            </Stack>
            <Button
              color="inherit"
              variant="outlined"
              onClick={() => show(today())}
            >
              This week
            </Button>
            <TextField
              type="date"
              size="small"
              label="Week starting"
              value={start}
              onChange={(e) => e.target.value && show(e.target.value)}
            />
            <ToggleButtonGroup
              sx={{ ml: { sm: "auto" } }}
              size="small"
              exclusive
              value={layout}
              onChange={(_, value) => value && setLayout(value)}
              color="secondary"
              aria-label="Visit view"
            >
              <ToggleButton value="week">Week</ToggleButton>
              <ToggleButton value="list">List</ToggleButton>
            </ToggleButtonGroup>
          </ToolbarRow>
          <ToolbarRow>
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Search visits"
            />
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              options={Object.keys(colors).map((s) => ({
                value: s,
                label:
                  s + " (" + results.filter((v) => v.status === s).length + ")",
              }))}
            />
            <FilterSelect
              label="Salesperson"
              value={owner}
              onChange={setOwner}
              options={[
                ...new Set([...rows.map(salesperson), owner].filter(Boolean)),
              ].sort()}
            />
            {(query || owner || status) && (
              <Button
                onClick={() => {
                  setQuery("");
                  setOwner("");
                  setStatus("");
                }}
              >
                Clear all
              </Button>
            )}
          </ToolbarRow>
          {error ? (
            <Alert
              severity="error"
              action={<Button onClick={() => show(start)}>Reload</Button>}
            >
              {error}
            </Alert>
          ) : loading ? (
            <LinearProgress aria-label="Loading visits" />
          ) : (
            <>
              <Typography
                variant="body2"
                sx={{ mb: 2, color: "text.secondary" }}
              >
                {visible.length} of {rows.length} visits this week
              </Typography>
              {layout === "list" ? (
                <DataTable
                  responsive
                  columns={columns}
                  rows={visible}
                  emptyMessage="No visits match this week and filters."
                />
              ) : (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2,minmax(0,1fr))",
                      md: "repeat(7,minmax(0,1fr))",
                    },
                    gap: 1,
                  }}
                >
                  {Array.from({ length: 7 }, (_, i) => offset(start, i)).map(
                    (day) => {
                      const slots = visible.filter((v) =>
                        v.startsAt.startsWith(day),
                      );
                      const current = day === today();
                      return (
                        <Stack
                          key={day}
                          spacing={1}
                          sx={{
                            border: "1px solid",
                            borderColor: current ? "primary.main" : "divider",
                            borderRadius: 2,
                            bgcolor: "background.default",
                            p: 0.75,
                            minHeight: { md: 280 },
                          }}
                        >
                          <Typography
                            sx={{
                              fontSize: 13,
                              fontWeight: 700,
                              p: 0.75,
                              color: current ? "primary.main" : "text.primary",
                            }}
                          >
                            {dateLabel(day)}
                          </Typography>
                          {!slots.length && (
                            <Typography
                              variant="caption"
                              sx={{ px: 0.75, color: "text.secondary" }}
                            >
                              No visits
                            </Typography>
                          )}
                          {slots.map((v) => (
                            <Button
                              key={v.id}
                              onClick={() => open(v)}
                              color="inherit"
                              sx={{
                                display: "block",
                                textAlign: "left",
                                overflowWrap: "anywhere",
                                px: 1,
                                py: 1.25,
                                bgcolor: "background.paper",
                                border: "1px solid",
                                borderColor: "divider",
                                "&:hover": { borderColor: "secondary.main" },
                              }}
                            >
                              <Typography
                                variant="caption"
                                color="secondary"
                                sx={{ fontWeight: 700 }}
                              >
                                {timeLabel(v)}
                              </Typography>
                              <Typography
                                variant="body2"
                                sx={{ fontWeight: 700 }}
                              >
                                {v.name}
                              </Typography>
                              <Typography variant="body2">
                                {v.project}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{
                                  display: "block",
                                  color: "text.secondary",
                                  mb: 1,
                                }}
                              >
                                {salesperson(v)}
                              </Typography>
                              <Chip
                                size="small"
                                variant="outlined"
                                sx={{ fontSize: 11 }}
                                color={colors[v.status]}
                                label={v.status}
                              />
                            </Button>
                          ))}
                        </Stack>
                      );
                    },
                  )}
                </Box>
              )}
            </>
          )}
        </SectionCard>
      </Stack>
      {selected && (
        <Dialog open fullWidth onClose={busy ? undefined : () => select(null)}>
          <DialogTitle>
            {selected.name} · {selected.status}
          </DialogTitle>
          <DialogContent dividers>
            <Stack component="form" id="visit" onSubmit={save} spacing={2}>
              <Typography>
                {selected.project} · {selected.visitors}{" "}
                {selected.visitors === 1 ? "visitor" : "visitors"} ·{" "}
                {dateLabel(selected.startsAt)}, {timeLabel(selected)} IST
              </Typography>
              {canOpenLead && (
                <Button
                  component={Link}
                  sx={{ alignSelf: "flex-start" }}
                  to={"/leads?leadId=" + selected.leadId}
                >
                  Open lead #{selected.leadId} ·{" "}
                  {selected.owner || "Assign salesperson"}
                </Button>
              )}
              {selected.feedback && (
                <Typography>{selected.feedback}</Typography>
              )}
              {saveError && <Alert severity="error">{saveError}</Alert>}
              {selected.status === "Pending" && !selected.assignedUserId && (
                <Alert severity="info">
                  Assign a salesperson on the lead before confirming this visit.
                </Alert>
              )}
              {["Pending", "Confirmed"].includes(selected.status) && (
                <TextField
                  select
                  label="Action"
                  required
                  value={action}
                  onChange={(e) => {
                    setAction(e.target.value);
                    setSaveError("");
                  }}
                >
                  {[
                    selected.status === "Pending" ? "Confirm" : "Complete",
                    "Reschedule",
                    "Cancel",
                  ].map((k) => (
                    <MenuItem
                      key={k}
                      value={k}
                      disabled={k === "Confirm" && !selected.assignedUserId}
                    >
                      {k}
                    </MenuItem>
                  ))}
                </TextField>
              )}
              {action === "Reschedule" && (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                    gap: 2,
                  }}
                >
                  <VisitTime initial={selected.startsAt} />
                </Box>
              )}
              {action && (
                <TextField
                  multiline
                  minRows={3}
                  label={action === "Complete" ? "Buyer feedback" : "Notes"}
                  name="feedback"
                  slotProps={{ htmlInput: { maxLength: 1500 } }}
                />
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={() => select(null)}>
              Close
            </Button>
            {action && (
              <Button
                disabled={busy}
                color={action === "Cancel" ? "error" : "primary"}
                variant="contained"
                form="visit"
                type="submit"
              >
                {action} visit
              </Button>
            )}
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
