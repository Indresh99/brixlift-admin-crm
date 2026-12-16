import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  LinearProgress, MenuItem, Stack, TextField, Typography,
} from "@mui/material";
import { crmApi } from "../services/crmApi";
import { mapMagicbricks } from "../utils/magicbricks";
import MagicbricksCard from "./MagicbricksCard";
import SearchRounded from "@mui/icons-material/SearchRounded";

const defaults = { city: "Pune", listing_type: "sale", sort: "relevance" };
const options = {
  listing_type: { sale: "For sale", rent: "For rent" },
  sort: { relevance: "Relevance", newest: "Newest first", price_low_to_high: "Lowest price",
    price_high_to_low: "Highest price", rate_low_to_high: "Lowest ₹/sq ft", rate_high_to_low: "Highest ₹/sq ft" },
};

const lookups = {
  "properties/search": ["Find properties", "city", "locality", "listing_type", "bedrooms", "min_price", "max_price", "keyword", "sort"],
  "properties/details": ["Property by ID or URL", "property"],
  "properties/similar": ["Similar properties", "property"],
  "locations/search": ["Find locations", "query", "city"],
  "projects/search": ["Find projects", "city", "locality"],
  "projects/listings": ["Project listings", "project", "listing_type"],
  "projects/details": ["Project details", "project"],
  "projects/reviews": ["Project reviews", "project"],
  "projects/rera": ["Project RERA", "project"],
  "agents/search": ["Find agents", "city", "locality", "listing_type"],
  "agents/listings": ["Agent listings", "agent", "listing_type", "city"],
  "localities/trends": ["Locality price trends", "locality", "city", "listing_type"],
};

const labels = {
  city: "City", locality: "Locality", listing_type: "Listing type", bedrooms: "Bedrooms (e.g. 2,3)",
  min_price: "Min price (₹)", max_price: "Max price (₹)", keyword: "Keyword",
  query: "Location name", property: "Property ID or URL", project: "Project ID or URL",
  agent: "Agent ID or URL", sort: "Sort by",
};

function Details({ data }) {
  if (data == null || data === "") return null;
  if (typeof data !== "object") return String(data);
  return Object.entries(data).map(([key, value]) => {
    if (value == null || value === "") return null;
    const label = Array.isArray(data) ? String(value.name || value.title || Number(key) + 1) : key.replaceAll("_", " ");
    return typeof value === "object" ? (
      <Box component="details" key={key} sx={{ ml: 1, my: 0.5 }}>
        <summary style={{ cursor: "pointer" }}>{String(label)}</summary>
        <Details data={value} />
      </Box>
    ) : <div key={key}><strong>{label}</strong> · {String(value)}</div>;
  });
}

export default function MagicbricksImport() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState("properties/search");
  const [inputs, setInputs] = useState(defaults);
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fields = lookups[path].slice(1);
  const rows = result?.results ?? (result?.similar && [...result.similar, ...(result.also_viewed || [])]);
  const showCards = path !== "agents/search";
  const showDetail = ["properties/details", "projects/details"].includes(path);

  function goBack() {
    const previous = history.at(-1);
    setHistory(history.slice(0, -1));
    change(previous.path, previous.inputs);
    setResult(previous.result);
  }

  function change(nextPath, values) {
    setPath(nextPath);
    setInputs(values);
    setResult(null);
    setError("");
  }

  async function search(nextPath = path, extra = {}) {
    const values = { ...inputs, ...extra };
    if (result && (nextPath !== path || extra.property)) {
      setHistory(prev => [...prev, { path, inputs, result }].slice(-10));
    }
    change(nextPath, values);
    setBusy(true);
    try {
      const params = {};
      for (const key of lookups[nextPath].slice(1)) {
        const value = String(values[key] ?? "").trim();
        if (value) params[key] = value;
      }
      if (extra.page) params.page = extra.page;
      setResult(await crmApi.magicbricks(nextPath, params));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function review(id) {
    setBusy(true);
    setError("");
    try {
      const record = path === "properties/details" ? result
        : await crmApi.magicbricks("properties/details", { property: id });
      navigate("/properties/new", { state: { magicbricks: mapMagicbricks(record) } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function actions(row) {
    if (path === "locations/search" && row.type === "landmark" && row.locality?.id) {
      return <Button onClick={() => search("properties/search", { city: row.city?.name || inputs.city, locality: row.locality.id })}>Nearby properties</Button>;
    }
    if (!row.id) return null;
    if (path === "projects/search") {
      return ["listings", "details", "reviews", "rera"].map(action =>
        <Button key={action} onClick={() => search("projects/" + action, { project: row.id })}>{action}</Button>);
    }
    if (path === "agents/search") {
      return <Button onClick={() => search("agents/listings", { agent: row.id })}>Listings</Button>;
    }
    if (path === "locations/search") {
      if (row.type === "project") return <Button onClick={() => search("projects/listings", { project: row.id })}>Listings</Button>;
      if (row.type === "city") return <Button onClick={() => search("properties/search", { city: row.name, locality: "" })}>Properties</Button>;
      if (row.type !== "locality") return null;
      return <>
        <Button onClick={() => search("properties/search", { city: row.city?.name || inputs.city, locality: row.id })}>Properties</Button>
        <Button onClick={() => search("localities/trends", { city: row.city?.name || inputs.city, locality: row.id })}>Trends</Button>
      </>;
    }
    return <>
      <Button variant="contained" disableElevation onClick={() => review(row.id)}>Review import</Button>
      <Button onClick={() => search("properties/similar", { property: row.id })}>Similar</Button>
    </>;
  }

  return <>
    <Button variant="outlined" onClick={() => setOpen(true)}>Import from Magicbricks</Button>
    <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="lg"
      slotProps={{ paper: { sx: { m: { xs: 1, sm: 4 }, width: { xs: "calc(100% - 16px)", sm: "100%" }, borderRadius: 3 } } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>Import from Magicbricks</DialogTitle>
      <DialogContent dividers sx={{ bgcolor: "background.default", px: { xs: 1.5, sm: 3 } }}>
        <Stack spacing={2} sx={{ overflowWrap: "anywhere" }}>
          <Box component="form" onSubmit={event => { event.preventDefault(); search(); }}
            sx={{ display: "grid", gap: 2, pt: 1, gridTemplateColumns: { xs: "minmax(0,1fr)", sm: "repeat(2,minmax(0,1fr))", md: "repeat(4,minmax(0,1fr))" } }}>
            <TextField select size="small" label="Look up" disabled={busy} value={path}
              onChange={e => change(e.target.value, inputs)}>
              {Object.entries(lookups).map(([key, [title]]) => <MenuItem key={key} value={key}>{title}</MenuItem>)}
            </TextField>
            {fields.map(key => (
              <TextField key={key} size="small" label={labels[key]} select={Boolean(options[key])}
                type={key.endsWith("_price") ? "number" : "text"}
                sx={{ gridColumn: { md: ["property","project","agent"].includes(key) ? "span 2" : "auto" } }}
                disabled={busy} value={inputs[key] ?? ""}
                required={["property", "project", "agent", "query"].includes(key)
                  || (key === "city" && ["properties/search", "projects/search"].includes(path))
                  || (key === "locality" && path === "localities/trends")}
                onChange={e => change(path, { ...inputs, [key]: e.target.value })}>
                {options[key] && Object.entries(options[key]).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
              </TextField>
            ))}
            <Stack direction="row" spacing={1} sx={{ gridColumn: { md: path === "properties/search" ? "span 3" : "auto" } }} justifyContent="flex-end">
              <Button disabled={busy} onClick={() => { setHistory([]); change(path, defaults); }}>Reset</Button>
              <Button type="submit" variant="contained" disabled={busy} startIcon={<SearchRounded />} disableElevation>Search</Button>
            </Stack>
          </Box>
          {busy && <LinearProgress />}
          {error && <Alert severity="error">{error}</Alert>}
          {result && !busy && <>
            {rows ? <>
              <Typography variant="subtitle2" role="status">
                {rows.length ? [(result.count ?? rows.length).toLocaleString("en-IN") + " results",
                  result.current_page && "Page " + result.current_page].filter(Boolean).join(" · ")
                  : "No matches. Try another location or remove a filter."}
              </Typography>
              {showCards ? <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))" } }}>
                {rows.map((row, index) => (
                  <MagicbricksCard key={row.id + "-" + index} row={row}
                    locationSearch={path === "locations/search" ? inputs : null}
                    similar={path === "properties/similar"}>{actions(row)}</MagicbricksCard>
                ))}
              </Box> : rows.map((row, index) => (
                <Box key={index} sx={{ borderTop: 1, borderColor: "divider", pt: 1 }}>
                  <Typography fontWeight={600}>{row.title || row.name || row.company || row.id}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {[row.type, row.price?.display, row.location?.locality?.name, row.id].filter(Boolean).join(" · ")}
                  </Typography>
                  {actions(row)}
                </Box>
              ))}
              {result.current_page && <Stack direction="row" spacing={2} alignItems="center">
                <Button disabled={!result.previous} onClick={() => search(path, { page: result.current_page - 1 })}>Previous</Button>
                <span>Page {result.current_page}</span>
                <Button disabled={!result.next} onClick={() => search(path, { page: result.current_page + 1 })}>Next</Button>
              </Stack>}
            </> : <>
              <Box sx={{ display: "grid", gap: 3, alignItems: "start", gridTemplateColumns: showDetail ? { md: "2fr 3fr" } : "1fr" }}>
                {showDetail && <MagicbricksCard row={result}>
                  {path === "properties/details" ? actions(result) : <Button onClick={() => search("projects/listings")}>View listings</Button>}
                </MagicbricksCard>}
                <Box sx={{ typography: "body2" }}>
                  {!showDetail && path.startsWith("projects/") && <Button onClick={() => search("projects/listings")}>View listings</Button>}
                  <Details data={result} />
                </Box>
              </Box>
            </>}
          </>}
        </Stack>
      </DialogContent>
      <DialogActions>
        {history.length > 0 && <Button disabled={busy} onClick={goBack} sx={{ mr: "auto" }}>Back to results</Button>}
        <Button onClick={() => setOpen(false)}>Close</Button>
      </DialogActions>
    </Dialog>
  </>;
}
