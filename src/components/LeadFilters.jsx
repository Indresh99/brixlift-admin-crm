import { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  MenuItem,
} from "@mui/material";
import FilterListRounded from "@mui/icons-material/FilterListRounded";
import { FilterSelect, SearchField, ToolbarRow } from "./RecordControls";

const fields = {
  source: "Source",
  area: "Locality",
  project: "Project",
  staff: "Salesperson",
  minimum: "Min score",
  maximum: "Max score",
  budget: "Budget (₹)",
  since: "From",
  until: "Through",
};
const followOptions = [
  { value: "scheduled", label: "Scheduled" },
  { value: "overdue", label: "Overdue" },
];

export default function LeadFilters({
  search,
  setSearch,
  filters,
  apply,
  stages,
  users,
}) {
  const [draft, setDraft] = useState(null);
  const active = Object.keys(fields).filter((key) => filters[key]);
  const change = (key) => (value) => apply({ ...filters, [key]: value });
  const invalidDates =
    draft?.since && draft?.until && draft.since > draft.until;
  const invalidScores =
    draft?.minimum &&
    draft?.maximum &&
    Number(draft.minimum) > Number(draft.maximum);
  return (
    <>
      <ToolbarRow>
        <SearchField
          value={search}
          onChange={setSearch}
          placeholder="Search leads"
        />
        <FilterSelect
          label="Stage"
          value={filters.stage}
          onChange={change("stage")}
          options={[...stages, "Booked", "Lost"]}
        />
        <FilterSelect
          label="Follow-up"
          value={filters.follow}
          onChange={change("follow")}
          options={followOptions}
        />
        <Button
          variant="outlined"
          color="inherit"
          startIcon={<FilterListRounded />}
          onClick={() => setDraft(filters)}
        >
          Filters{active.length ? " (" + active.length + ")" : ""}
        </Button>
        {(search || filters.stage || filters.follow || active.length > 0) && (
          <Button
            onClick={() => {
              setSearch("");
              apply({}, "");
            }}
          >
            Clear all
          </Button>
        )}
      </ToolbarRow>
      {active.length > 0 && (
        <ToolbarRow>
          {active.map((key) => (
            <Chip
              key={key}
              size="small"
              label={
                fields[key] +
                " · " +
                (key === "staff"
                  ? users.find((u) => String(u.id) === String(filters.staff))
                      ?.name || filters.staff
                  : filters[key])
              }
              onDelete={() => change(key)("")}
            />
          ))}
        </ToolbarRow>
      )}
      {draft && (
        <Dialog open fullWidth maxWidth="sm" onClose={() => setDraft(null)}>
          <DialogTitle>More filters</DialogTitle>
          <DialogContent dividers>
            <Box
              component="form"
              id="more-filters"
              onSubmit={(e) => {
                e.preventDefault();
                apply(draft);
                setDraft(null);
              }}
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)" },
                gap: 2.5,
                pt: 1,
              }}
            >
              {Object.entries(fields).map(([key, label]) => (
                <TextField
                  key={key}
                  size="small"
                  label={label}
                  value={draft[key] ?? ""}
                  type={
                    ["minimum", "maximum", "budget"].includes(key)
                      ? "number"
                      : ["since", "until"].includes(key)
                        ? "date"
                        : "text"
                  }
                  select={key === "staff"}
                  slotProps={{ inputLabel: { shrink: true } }}
                  error={Boolean(
                    (key === "until" && invalidDates) ||
                    (key === "maximum" && invalidScores),
                  )}
                  helperText={
                    key === "until" && invalidDates
                      ? "Choose a later end date"
                      : key === "maximum" && invalidScores
                        ? "Below minimum score"
                        : ""
                  }
                  onChange={(e) =>
                    setDraft({ ...draft, [key]: e.target.value })
                  }
                >
                  {key === "staff" && [
                    <MenuItem key="all" value="">
                      All
                    </MenuItem>,
                    ...users.map((u) => (
                      <MenuItem key={u.id} value={u.id}>
                        {u.name}
                      </MenuItem>
                    )),
                  ]}
                </TextField>
              ))}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button
              sx={{ mr: "auto" }}
              onClick={() =>
                setDraft({ stage: filters.stage, follow: filters.follow })
              }
            >
              Reset
            </Button>
            <Button onClick={() => setDraft(null)}>Cancel</Button>
            <Button
              form="more-filters"
              type="submit"
              variant="contained"
              disabled={Boolean(invalidDates || invalidScores)}
            >
              Apply filters
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
}
