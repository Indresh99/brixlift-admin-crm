import { useState } from "react";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  List, ListItem, ListItemButton, ListItemText, TextField, Typography,
} from "@mui/material";
import { emitToast } from "../toast/toastEvents";
import { projectsFromExport } from "../utils/projectExport";
import ProjectEditor from "./ProjectEditor";
import { BrochureLink, ProjectGallery } from "./ProjectReferenceMedia";

function summary(edits) {
  const place = [edits["details.location.locality.name"], edits["details.location.city.name"]]
    .filter(Boolean).join(", ");
  return [edits["details.developer.name"], place, edits["details.price.display"]]
    .filter(Boolean).join(" · ");
}

export default function ProjectImport({ saved }) {
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState("");

  async function readFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const drafts = projectsFromExport(JSON.parse(await file.text()));
      setQuery("");
      if (drafts.length === 1) setSelected(drafts[0]);
      else setProjects(drafts);
    } catch (error) {
      emitToast(error instanceof SyntaxError ? "Choose a valid JSON file." : error.message);
    }
  }

  const search = query.trim().toLowerCase();
  const matches = projects.filter(({ edits }) => !search ||
    (edits && (edits.name + " " + summary(edits)).toLowerCase().includes(search)));

  return <>
    <Button component="label" variant="outlined" startIcon={<UploadFileRoundedIcon />}>
      Import JSON
      <input hidden type="file" accept="application/json,.json" onChange={readFile} />
    </Button>
    <Dialog open={projects.length > 0 && !selected} onClose={() => setProjects([])}
      fullWidth maxWidth="md" aria-labelledby="project-picker-title">
      <DialogTitle id="project-picker-title">
        Choose a project
        <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
          {search ? `${matches.length} of ${projects.length}` : `${projects.length} in file`}
        </Typography>
      </DialogTitle>
      <Box sx={{ px: 3, pb: 2 }}>
        <TextField fullWidth size="small" type="search" label="Search by project, developer or location"
          value={query} onChange={event => setQuery(event.target.value)} />
      </Box>
      {projects.some(project => project.media?.missingGallery) &&
        <Typography variant="body2" sx={{ px: 3, pb: 2 }} color="text.secondary">
          Some project galleries are incomplete. Export again with galleries to include more photos.
        </Typography>}
      <DialogContent dividers sx={{ p: 0 }}>
        <List disablePadding aria-label="Projects in file">
          {matches.map(project => {
            const { position, error, edits, media } = project;
            return <ListItem key={position} divider sx={{ px: { xs: 1, sm: 2 }, gap: 1 }}>
              <Box sx={{ width: 104, flexShrink: 0, textAlign: "center" }}>
                {media && <ProjectGallery media={media} name={edits.name} onSelect={() => setSelected(project)} />}
                {media?.brochure && <BrochureLink url={media.brochure} name={edits.name} />}
              </Box>
              <ListItemButton disabled={!!error} onClick={() => setSelected(project)}
                sx={{ minWidth: 0, alignSelf: "stretch", gap: 1, px: 1, borderRadius: 1 }}>
                <ListItemText primary={`${position}. ${edits?.name || "Unavailable project"}`}
                  secondary={error || summary(edits)}
                  sx={{ overflowWrap: "anywhere" }} slotProps={{ primary: { fontWeight: 700 } }} />
                {!error && <ChevronRightRoundedIcon color="primary" />}
              </ListItemButton>
            </ListItem>;
          })}
        </List>
        {!matches.length && <Typography sx={{ p: 3 }}>No matching projects. Try another search.</Typography>}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setProjects([])}>Cancel</Button>
      </DialogActions>
    </Dialog>
    {selected && <ProjectEditor id={null} imported={selected} close={() => setSelected(null)}
      saved={() => {
        setSelected(null);
        setProjects([]);
        saved();
      }} />}
  </>;
}
