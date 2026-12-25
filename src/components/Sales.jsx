import BlogCardOrigin from "./BlogCardOrigin";
import { useState, useEffect } from "react";
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  Typography,
  Divider,
  MenuItem,
  Box,
  Alert,
} from "@mui/material";
import { crmApi } from "../services/crmApi";

const date = (value) => (value ? new Date(value).toLocaleString("en-IN") : "—");
const channels = ["call", "email", "WhatsApp"].flatMap((c) => [
  "Inbound " + c,
  "Outbound " + c,
]);
const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit,minmax(155px,1fr))",
  gap: 2,
  my: 2,
};

export function VisitTime({ initial }) {
  return (
    <>
      <TextField
        name="day"
        label="Date in Pune"
        type="date"
        defaultValue={initial?.slice(0, 10)}
        required
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <TextField
        select
        name="hour"
        label="Start time (IST)"
        required
        defaultValue={initial?.slice(11, 16) || "10:00"}
      >
        {Array.from(
          { length: 10 },
          (_, i) => String(i + 9).padStart(2, "0") + ":00",
        ).map((t) => (
          <MenuItem key={t} value={t}>
            {t}
          </MenuItem>
        ))}
      </TextField>
    </>
  );
}

export function SalesPanel({
  lead,
  close,
  refresh,
  canAssign,
  requestingVisit,
}) {
  const [events, setEvents] = useState(null);
  const [kind, setKind] = useState(
    requestingVisit ? "Site visit" : "Follow-up",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    crmApi
      .salesHistory(lead.id)
      .then(setEvents)
      .catch((e) => setError(e.message));
  }, [lead.id]);
  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {
      if (kind === "Site visit")
        await crmApi.requestVisit({
          leadId: lead.id,
          project: data.project,
          visitors: Number(data.visitors),
          startsAt: data.day + "T" + data.hour,
        });
      else
        await crmApi.salesAction(lead.id, {
          kind,
          detail: data.detail,
          dueAt: data.due ? new Date(data.due).toISOString() : null,
          amount: data.amount ? Number(data.amount) : null,
        });
      refresh();
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open fullWidth onClose={busy ? undefined : close}>
      <DialogTitle>
        {lead.name} · {lead.temperature} {lead.leadScore}
      </DialogTitle>
      <DialogContent dividers>
        <BlogCardOrigin origin={lead.blogCardOrigin} />
        <Typography variant="body2" color="text.secondary">
          Added {date(lead.createdAt)}
          {lead.convertedAt && " · Converted " + date(lead.convertedAt)}
        </Typography>
        {lead.lastContactAt && (
          <Typography variant="body2" color="text.secondary">
            Last contact {date(lead.lastContactAt)}
          </Typography>
        )}
        {error && <Alert severity="error">{error}</Alert>}
        {events && !["Booked", "Lost", "Closed"].includes(lead.status) && (
          <Stack component="form" spacing={2} onSubmit={submit} sx={{ my: 2 }}>
            <TextField
              select
              label="Sales action"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              {[
                "Follow-up",
                ...(lead.followUpAt ? ["Completed"] : []),
                ...channels,
                "Compared",
                "Shortlisted",
                "Pricing enquiry",
                "Site visit",
                "Recalculate",
                ...(canAssign && !lead.assignedUserId ? ["Route"] : []),
                "Booked",
                "Lost",
              ].map((k) => (
                <MenuItem key={k} value={k}>
                  {k === "Completed"
                    ? "Complete follow-up"
                    : k === "Recalculate"
                      ? "Recalculate score"
                      : k}
                </MenuItem>
              ))}
            </TextField>
            {kind === "Follow-up" && (
              <TextField
                required
                name="due"
                type="datetime-local"
                label="Next follow-up (local time)"
                slotProps={{ inputLabel: { shrink: true } }}
              />
            )}
            {kind === "Site visit" && (
              <>
                <TextField
                  name="project"
                  label="Project"
                  required
                  defaultValue={lead.projectName}
                />
                <TextField
                  name="visitors"
                  label="Visitors"
                  type="number"
                  defaultValue={1}
                  required
                  slotProps={{ htmlInput: { min: 1, max: 100 } }}
                />
                <Box sx={grid}>
                  <VisitTime />
                </Box>
                <Typography>
                  Requests stay pending until confirmed in Site visits.
                </Typography>
              </>
            )}
            {kind === "Booked" && (
              <TextField
                required
                name="amount"
                type="number"
                label="Booking value (₹)"
                slotProps={{ htmlInput: { min: 1 } }}
              />
            )}
            {!["Route", "Recalculate", "Site visit"].includes(kind) && (
              <TextField
                name="detail"
                multiline
                required
                label={
                  kind === "Lost"
                    ? "Reason for loss"
                    : kind === "Booked"
                      ? "Project, unit and reference"
                      : "Notes or outcome"
                }
              />
            )}
            <Button variant="contained" disabled={busy} type="submit">
              {kind === "Site visit"
                ? "Request visit"
                : "Record " + kind.toLowerCase()}
            </Button>
          </Stack>
        )}
        <Divider />
        <Typography variant="h6" sx={{ my: 2 }}>
          History
        </Typography>
        {!events && !error && "Loading…"}
        {events?.length === 0 && "No activity recorded yet."}
        {events?.map((e, i) => (
          <Box key={i} sx={{ mb: 2 }}>
            <Typography fontWeight={600}>
              {e.kind} {e.amount && "₹" + e.amount.toLocaleString("en-IN")}{" "}
              {e.dueAt && date(e.dueAt)}
            </Typography>
            <Typography sx={{ overflowWrap: "anywhere" }}>
              {e.detail}
            </Typography>
            <Typography variant="caption">
              {date(e.occurredAt)} ·{" "}
              {e.actorId ? "Staff #" + e.actorId : "System"}{" "}
              {e.assignee && " · Assigned #" + e.assignee}
            </Typography>
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={close}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function SalesRules({ users }) {
  const [rules, setRules] = useState(null);
  const [routes, setRoutes] = useState([]);
  function openRules() {
    crmApi
      .salesRules()
      .then((data) => {
        setRules(data);
        setRoutes(Object.entries(data.routes));
      })
      .catch(() => {});
  }
  function save(event) {
    event.preventDefault();
    const points = Object.fromEntries(
      [...new FormData(event.currentTarget)].map(([key, v]) => [
        key,
        Number(v),
      ]),
    );
    crmApi
      .saveRules({ ...rules, points, routes: Object.fromEntries(routes) })
      .then(() => setRules(null))
      .catch(() => {});
  }
  return (
    <>
      <Button color="inherit" onClick={openRules}>
        Scoring and routing
      </Button>
      {rules && (
        <Dialog open fullWidth onClose={() => setRules(null)}>
          <DialogTitle>Scoring and routing</DialogTitle>
          <DialogContent>
            <Typography>
              Changes apply to new leads. Recalculate individual scores from
              sales history.
            </Typography>
            <Box component="form" id="rules" onSubmit={save} sx={grid}>
              {Object.entries(rules.points).map(([k, v]) => (
                <TextField
                  key={k}
                  name={k}
                  type="number"
                  required
                  label={k}
                  defaultValue={v}
                  slotProps={{ htmlInput: { min: 0, max: 100 } }}
                />
              ))}
            </Box>
            <TextField
              fullWidth
              select
              value={rules.strategy}
              label="Automatic assignment"
              onChange={(e) => {
                setRoutes([]);
                setRules({ ...rules, strategy: e.target.value });
              }}
            >
              {["Manual", "Round robin", "Workload", "Project", "Location"].map(
                (k) => (
                  <MenuItem key={k} value={k}>
                    {k}
                  </MenuItem>
                ),
              )}
            </TextField>
            {["Project", "Location"].includes(rules.strategy) && (
              <>
                {routes.map(([key, id], i) => (
                  <Stack
                    key={i}
                    direction={{ xs: "column", sm: "row" }}
                    spacing={1}
                    sx={{ mt: 2 }}
                  >
                    <TextField
                      label={"Exact " + rules.strategy}
                      value={key}
                      onChange={(e) =>
                        setRoutes(
                          routes.map((r, j) =>
                            i === j ? [e.target.value, id] : r,
                          ),
                        )
                      }
                    />
                    <TextField
                      label="Salesperson"
                      sx={{ minWidth: 170 }}
                      select
                      value={id}
                      onChange={(e) =>
                        setRoutes(
                          routes.map((r, j) =>
                            i === j ? [key, e.target.value] : r,
                          ),
                        )
                      }
                    >
                      {users
                        .filter((u) => u.role === "SALES")
                        .map((u) => (
                          <MenuItem key={u.id} value={u.id}>
                            {u.name}
                          </MenuItem>
                        ))}
                    </TextField>
                    <Button
                      onClick={() =>
                        setRoutes(routes.filter((_, j) => i !== j))
                      }
                    >
                      Remove
                    </Button>
                  </Stack>
                ))}
                <Button onClick={() => setRoutes([...routes, ["", ""]])}>
                  Add route
                </Button>
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRules(null)}>Cancel</Button>
            <Button
              type="submit"
              form="rules"
              disabled={routes.some(([k, v]) => !k.trim() || !v)}
            >
              Save rules
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
