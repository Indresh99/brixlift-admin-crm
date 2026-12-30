import { Box, Button, Checkbox, FormControlLabel, Stack, TextField, Typography } from "@mui/material";

const types = { availability: "Availability", pricing: "Quoted price", milestone: "Construction milestone" };

export default function ProjectEvidence({ get, set, panel, grid }) {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
  return <Box component="details" sx={panel}>
    <summary>Project evidence</summary>
    {Object.entries(types).map(([type, label]) => {
      const path = "evidence." + type;
      const check = get(path);
      if (!check) return <Box key={type} sx={{ my: 2 }}>
        <Button type="button" onClick={() => set(path, { published: false, observed: today })}>
          Add {label.toLowerCase()} check
        </Button>
      </Box>;
      const change = (key, value) => set(path, { ...check, [key]: value });
      return <Stack key={type} spacing={2} sx={{ mt: 3 }}>
        <Typography fontWeight={700}>{label}</Typography>
        <TextField label="Public summary" multiline required value={check.summary || ""}
          slotProps={{ htmlInput: { maxLength: 400 } }} onChange={e => change("summary", e.target.value)} />
        <TextField label="Source reference (staff only)" required value={check.source || ""}
          slotProps={{ htmlInput: { maxLength: 300 } }} onChange={e => change("source", e.target.value)} />
        <Box sx={grid}>
          {Object.entries({ observed: "Checked on", due: "Review due" }).map(([key, title]) =>
            <TextField key={key} type="date" required label={title} value={check[key] || ""}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: key === "observed" ? today : undefined } }}
              onChange={e => change(key, e.target.value)} />)}
        </Box>
        <Typography variant="body2">Buyer preview · {check.summary} · Checked {check.observed} ·
          {check.due <= today ? " Review overdue since " : " Review due "}{check.due}</Typography>
        <FormControlLabel label="Publish this check when the project is public"
          control={<Checkbox checked={check.published} onChange={e => change("published", e.target.checked)} />} />
        {!check.revision && <Button type="button" onClick={() => set(path, undefined)}>Remove new check</Button>}
      </Stack>;
    })}
  </Box>;
}
