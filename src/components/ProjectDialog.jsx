import { useEffect, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  LinearProgress, Stack, TextField, Typography } from "@mui/material";
import { crmApi } from "../services/crmApi";
import { importProject, projectSummary } from "../utils/projectImport";

const label = key => key.replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
const wait = () => new Promise(resolve => setTimeout(resolve, 1500));

function Fields({ data, saved }) {
  if (typeof data !== "object" || !data) {
    if (/^https?:\/\//i.test(String(data))) {
      if (!saved) return "Source link";
      const image = /\.(png|jpg|jpeg|gif|webp)$/i.test(data);
      return <a href={data} target="_blank" rel="noreferrer">
        {image ? <img loading="lazy" src={data} width="120" alt="View full size" /> : "Download file"}
      </a>;
    }
    return String(data);
  }
  return Object.entries(data).map(([key, value]) => {
    if (value == null || value === "" || (typeof value === "object" && !Object.keys(value).length)) return null;
    const title = Array.isArray(data) ? value.name || value.caption || value.configuration || Number(key) + 1 : label(key);
    return typeof value === "object" ?
      <Box key={key} component="details" sx={{ my: 1, borderTop: 1, borderColor: "divider", pt: 1 }}>
        <Box component="summary" sx={{ cursor: "pointer", fontWeight: 700 }}>
          {String(title)} {Array.isArray(value) && `(${value.length})`}
        </Box>
        <Box sx={{ pl: 2 }}><Fields data={value} saved={saved} /></Box>
      </Box> :
      <Box key={key} sx={{ display: "grid", gridTemplateColumns: "minmax(85px, 26%) 1fr", gap: 1, py: 0.6 }}>
        <Box color="text.secondary">{title}</Box><span><Fields data={value} saved={saved} /></span>
      </Box>;
  });
}

function ProjectRecord({ data, saved }) {
  const facts = [
    ["Total units", data.total_units], ["Towers", data.towers], ["Floors", data.floors],
    ["Launch", data.launched], ["Possession", data.possession_by], ["Rating", data.rating],
    ["RERA numbers", data.rera?.ids?.join(", ")],
  ].filter(([, value]) => value != null && value !== "");
  const gallery = data.gallery || {};
  const images = [...(gallery.photos || []).map(item => item?.link), ...(gallery.floor_plans || []),
    ...(gallery.construction_photos || [])].filter(Boolean);
  return <Stack spacing={2} sx={{ overflowWrap: "anywhere" }}>
    <Box>
      <Typography variant="h5" fontWeight={800}>{data.name}</Typography>
      <Typography color="text.secondary">{projectSummary(data)}</Typography>
    </Box>
    {saved && data.media_warnings?.length > 0 && <Alert severity="warning">
      The source no longer had {data.media_warnings.length} optional files. See Media warnings below for details.
    </Alert>}
    {facts.length > 0 && <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))" }}>
      {facts.map(([name, value]) => <Box key={name}>
        <Typography variant="caption" color="text.secondary">{name}</Typography>
        <Typography fontWeight={700}>{value}</Typography>
      </Box>)}
    </Box>}
    <Box sx={{ bgcolor: "action.hover", borderRadius: 2, p: 2 }}>
      <Typography fontWeight={600}>{images.length} gallery files · {gallery.brochure ? "Brochure available" : "No brochure"}</Typography>
      {saved && gallery.brochure && <Button href={gallery.brochure} target="_blank" rel="noreferrer">Download brochure</Button>}
      {saved && images.length > 0 && <Stack direction="row" spacing={1} sx={{ overflowX: "auto", mt: 1 }}>
        {images.map((url, i) => <a key={i} href={url} target="_blank" rel="noreferrer">
          <Box component="img" src={url} alt={gallery.photos?.[i]?.caption || `Project image ${i + 1}`}
            loading="lazy" sx={{ width: 190, height: 130, borderRadius: 1, objectFit: "cover" }} />
        </a>)}
      </Stack>}
    </Box>
    {!saved && <Alert severity="info">Confirm you have permission to copy the files. Images and PDFs will be copied to Brixlift S3 before saving. External pages and video embeds are excluded.</Alert>}
    <Box sx={{ typography: "body2" }}><Fields data={data} saved={saved} /></Box>
  </Stack>;
}

export default function ProjectDialog({ projectId, close, onSaved, edit }) {
  const [savedId, setSavedId] = useState(projectId);
  const [city, setCity] = useState("Pune");
  const [locality, setLocality] = useState("");
  const [reference, setReference] = useState("");
  const [results, setResults] = useState(null);
  const [record, setRecord] = useState(null);
  const [saved, setSaved] = useState(Boolean(projectId));
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!projectId) return;
    crmApi.getProject(projectId).then(row => setRecord(row.details)).catch(err => setError(err.message));
  }, [projectId]);

  async function run(message, action) {
    setError("");
    setBusy(message);
    try { await action(); }
    catch (err) { setError(err.message); }
    finally { setBusy(""); }
  }

  function lookup(project, page = 1) {
    run("Loading project data", async () => {
      if (project) setRecord(await crmApi.magicbricks("projects/details", { project }));
      else setResults(await crmApi.magicbricks("projects/search", {
        city: city.trim(), ...(locality.trim() && { locality: locality.trim() }), page,
      }));
    });
  }

  function save() {
    run("Copying media to S3. Large galleries may take a few minutes.", async () => {
      const id = await importProject(crmApi, record.id, wait);
      onSaved();
      setSavedId(id);
      setSaved(true);
      setRecord(null);
      setRecord((await crmApi.getProject(id)).details);
    });
  }

  return <Dialog open maxWidth="md" fullWidth onClose={busy ? undefined : close}>
    <DialogTitle>{saved ? "Project details" : record ? "Review project" : "Import from Magicbricks"}</DialogTitle>
    <DialogContent dividers key={record?.id || "search"}>
      {projectId && !record && !error && <LinearProgress />}
      {!saved && !record && <Stack spacing={2}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} component="form"
          onSubmit={event => { event.preventDefault(); lookup(reference.trim()); }}>
          <TextField fullWidth size="small" label="Project ID or URL" value={reference} onChange={e => setReference(e.target.value)} />
          <Button type="submit" variant="contained" disabled={!!busy || !reference.trim()}>Review</Button>
        </Stack>
        <Typography variant="subtitle2">Or search by location</Typography>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} component="form"
          onSubmit={event => { event.preventDefault(); lookup(); }}>
          <TextField size="small" label="City" required value={city} onChange={e => setCity(e.target.value)} />
          <TextField size="small" label="Locality" value={locality} onChange={e => setLocality(e.target.value)} />
          <Button type="submit" variant="outlined" disabled={!!busy || !city.trim()}>Search</Button>
        </Stack>
        {results?.results?.length === 0 && <Alert severity="info">No matching projects.</Alert>}
        {results?.results?.map(item => <Stack key={item.id} direction="row" justifyContent="space-between"
          sx={{ borderTop: 1, borderColor: "divider", pt: 2 }}>
          <Box><Typography fontWeight={700}>{item.name}</Typography>
            <Typography variant="body2" color="text.secondary">{projectSummary(item)}</Typography></Box>
          <Button disabled={!!busy} onClick={() => lookup(item.id)}>Review</Button>
        </Stack>)}
        {results?.current_page && <Stack direction="row">
          <Button disabled={!!busy || !results.previous} onClick={() => lookup(null, results.current_page - 1)}>Previous</Button>
          <Button disabled={!!busy || !results.next} onClick={() => lookup(null, results.current_page + 1)}>Next</Button>
        </Stack>}
      </Stack>}
      {saved && !projectId && <Alert severity="success" sx={{ mb: 2 }}>Saved to Projects with Review status.</Alert>}
      {record && <ProjectRecord data={record} saved={saved} />}
    </DialogContent>
    {error && <Alert severity="error">{error}</Alert>}
    {busy && <Box sx={{ px: 3, pt: 1 }} role="status">{busy}<LinearProgress /></Box>}
    <DialogActions>
      {record && !saved && <Button disabled={!!busy} sx={{ mr: "auto" }} onClick={() => { setRecord(null); setError(""); }}>Back</Button>}
      <Button disabled={!!busy} onClick={close}>Close</Button>
      {saved && savedId && <Button variant="contained" disabled={!!busy} onClick={() => edit(savedId)}>Edit project</Button>}
      {record && !saved && <Button disabled={!!busy || !record.id} variant="contained" onClick={save}>Import project</Button>}
    </DialogActions>
  </Dialog>;
}
