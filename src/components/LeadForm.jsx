import { useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { parseIndianMoney } from "../utils/money";
import { crmApi } from "../services/crmApi";

const sources = [
  "Website",
  "Referral",
  "Campaign",
  "LinkedIn",
  "Walk-in",
  "99Acres",
  "Instagram",
  "Other",
];

export default function LeadForm({
  lead,
  users,
  locations,
  stages,
  canAssign,
  close,
  onSaved,
}) {
  const editing = Boolean(lead);
  const [location, setLocation] = useState(lead?.location || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const field = (name, label, props = {}) => (
    <TextField
      key={name}
      name={name}
      label={label}
      size="small"
      fullWidth
      defaultValue={lead?.[name] ?? ""}
      {...props}
    />
  );
  const heading = (text) => (
    <Typography
      variant="subtitle2"
      sx={{ gridColumn: "1/-1", fontWeight: 700 }}
    >
      {text}
    </Typography>
  );
  async function submit(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    if (!data.name.trim() || !data.contact.trim())
      return setError("Enter a name and phone number.");
    const value = parseIndianMoney(data.value);
    if (
      data.value.trim() &&
      (!/\d/.test(data.value) || value == null || value < 0)
    )
      return setError("Enter a valid deal value.");
    const payload = {
      ...data,
      name: data.name.trim(),
      contact: data.contact.trim(),
      location: location.trim(),
      status: data.status || lead?.status || "New",
      value,
      assignedUserId: canAssign
        ? Number(data.assignedUserId) || null
        : lead?.assignedUserId || null,
    };
    setSaving(true);
    try {
      if (editing) await crmApi.updateLead(lead.id, payload);
      else await crmApi.createLead(payload);
      onSaved();
    } catch (err) {
      setError(err.message || "Could not save this lead.");
      setSaving(false);
    }
  }
  return (
    <Dialog open fullWidth maxWidth="sm" onClose={saving ? undefined : close}>
      <DialogTitle>{editing ? "Edit lead" : "Add lead"}</DialogTitle>
      <DialogContent dividers>
        <Box
          component="form"
          id="lead-details"
          onSubmit={submit}
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2,minmax(0,1fr))" },
            gap: 2,
          }}
        >
          {heading("Contact details")}
          {field("name", "Full name", { required: true, autoFocus: true })}
          {field("contact", "Phone", { required: true, type: "tel" })}
          {field("email", "Email", { type: "email" })}
          {field("source", "Source", {
            select: true,
            defaultValue: lead?.source || "Website",
            children: [
              ...new Set([...sources, lead?.source].filter(Boolean)),
            ].map((s) => (
              <MenuItem key={s} value={s}>
                {s}
              </MenuItem>
            )),
          })}
          {heading("Property interest")}
          <Autocomplete
            freeSolo
            options={locations}
            inputValue={location}
            onInputChange={(_, value) => setLocation(value)}
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                label="Location"
                placeholder="Select or type a location"
              />
            )}
          />
          {editing && field("projectName", "Project")}
          {field("enqueryType", "Requirement")}
          {field("value", "Deal value (₹)", { placeholder: "e.g. 50 Lakh" })}
          {canAssign &&
            field("assignedUserId", "Salesperson", {
              select: true,
              children: [
                <MenuItem key="none" value="">
                  Unassigned
                </MenuItem>,
                ...users.map((u) => (
                  <MenuItem key={u.id} value={u.id}>
                    {u.name}
                  </MenuItem>
                )),
              ],
            })}
          {editing &&
            field("status", "Stage", {
              select: true,
              disabled: lead.status === "Site visit scheduled",
              defaultValue: lead.status || "New",
              children: [
                ...new Set(
                  [
                    lead.status,
                    ...stages.filter(
                      (s) => !["Site visit scheduled", "Visited"].includes(s),
                    ),
                  ].filter(Boolean),
                ),
              ].map((s) => (
                <MenuItem key={s} value={s}>
                  {s}
                </MenuItem>
              )),
            })}
          {heading("Additional details")}
          {(editing ? ["remarks", "message", "notes"] : ["remarks"]).map(
            (name) =>
              field(name, name[0].toUpperCase() + name.slice(1), {
                multiline: true,
                minRows: 2,
                sx: { gridColumn: "1/-1" },
              }),
          )}
        </Box>
      </DialogContent>
      {error && <Alert severity="error">{error}</Alert>}
      <DialogActions>
        <Button disabled={saving} onClick={close}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={saving}
          form="lead-details"
          type="submit"
        >
          {saving ? "Saving…" : editing ? "Save changes" : "Add lead"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
