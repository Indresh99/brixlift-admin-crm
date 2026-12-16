import { Button, Grid, MenuItem, Stack, TextField, Typography } from "@mui/material";
import SectionCard from "./SectionCard";

const groups = {
  "Home details": [
    ["description", "Description", "lines"], ["highlights", "Highlights · one per line", "lines"],
    ["extraAmenities", "Additional amenities · one per line", "lines"],
    ["transactionType", "Transaction type"], ["ownership", "Ownership"], ["facing", "Facing"],
    ["overlooking", "View"], ["additionalRooms", "Additional rooms"], ["flooring", "Flooring"],
    ["water", "Water supply"], ["electricity", "Electricity"], ["unitsOnFloor", "Units on floor", "count"],
  ],
  "Project and timeline": [
    ["possessionStatus", "Possession status"], ["availableMonth", "Unit availability", "month"],
    ["launchMonth", "Project launch", "month"], ["projectPossessionMonth", "Project possession", "month"],
    ["totalUnits", "Total units", "count"], ["towers", "Towers", "count"],
    ["projectConfigurations", "Project configurations"], ["approvedBanks", "Approved banks"],
  ],
  "Costs and terms": [
    ["ratePerSqFt", "Listed ₹ per sq ft", "number"], ["bookingAmount", "Booking amount (₹)", "number"],
    ["securityDeposit", "Deposit (₹)", "number"], ["brokerage", "Brokerage"],
    ["maintenanceTerms", "Maintenance incl. frequency"], ["includesOtherCharges", "Other charges included", "choice"],
  ],
};
const tables = [
  ["nearbyPlaces", "Nearby places", "Add place", [
    ["name", "Place"], ["category", "Category"], ["distanceKm", "Distance (km)", "number"],
  ]],
  ["monthlyRates", "Monthly rates · ₹ per sq ft", "Add month", [
    ["month", "Month", "month"], ["project", "Project", "number"], ["locality", "Locality", "number"],
  ]],
];

function fields(schema, data, change) {
  return <Grid container spacing={2} sx={{ flex: 1 }}>
    {schema.map(([key, label, type]) => {
      const numeric = type === "number" || type === "count";
      const choice = type === "choice";
      return <Grid key={key} size={{ xs: 12, sm: type === "lines" ? 12 : 4 }}>
        <TextField fullWidth size="small" label={label} select={choice}
          type={numeric ? "number" : type === "month" ? "month" : "text"}
          multiline={type === "lines"} minRows={2} maxRows={5}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: numeric
            ? { min: type === "count" ? 1 : 0, step: type === "count" ? 1 : "any" } : {} }}
          value={data[key] ?? ""} onChange={event => {
            const raw = event.target.value;
            change({ ...data, [key]: raw === "" ? "" : choice ? raw === "true" : numeric ? Number(raw) : raw });
          }}>
          {choice && ["", "true", "false"].map((v,i) =>
            <MenuItem key={v} value={v}>{["Unknown", "Yes", "No"][i]}</MenuItem>)}
        </TextField>
      </Grid>;
    })}
  </Grid>;
}

export default function PropertyInsights({ value, onChange }) {
  return <SectionCard title="Property details" subtitle="Public information. Verify imported costs, dates and distances before saving.">
    <Stack spacing={3}>
      {Object.entries(groups).map(([title, schema]) => <Stack key={title} spacing={2}>
        <Typography fontWeight={700}>{title}</Typography>
        {fields(schema, value, onChange)}
      </Stack>)}
      {tables.map(([key, title, add, schema]) => {
        const rows = value[key] || [];
        const update = next => onChange({ ...value, [key]: next });
        return <details key={key}>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>{title} ({rows.length})</summary>
          <Stack spacing={2} mt={2}>
            {rows.map((row, index) => <Stack key={index} direction="row" spacing={1}>
              {fields(schema, row, next => update(rows.map((r,i) => i === index ? next : r)))}
              <Button color="error" onClick={() => update(rows.filter((_,i) => i !== index))}>Remove</Button>
            </Stack>)}
            <Button variant="outlined" onClick={() => update([...rows, {}])}>{add}</Button>
          </Stack>
        </details>;
      })}
    </Stack>
  </SectionCard>;
}
