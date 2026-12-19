import { useState } from "react";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Link, Stack, Typography } from "@mui/material";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";

export function BrochureLink({ url, name }) {
  return <Button size="small" href={url} target="_blank" rel="noopener noreferrer"
    aria-label={`Open brochure for ${name} in a new tab`}
    startIcon={<PictureAsPdfRoundedIcon />} sx={{ textTransform: "none", whiteSpace: "nowrap" }}>
    Brochure
  </Button>;
}

function ImagePreview({ image, compact }) {
  const [failed, setFailed] = useState(false);
  return <Box component="span" sx={{ display: "grid", placeItems: "center", borderRadius: 1.5,
    overflow: "hidden", width: "100%", height: compact ? 68 : 144, bgcolor: "action.hover" }}>
    {failed ? <Typography variant="caption">{compact ? "View gallery" : "Open image"}</Typography> :
      <Box component="img" src={image.url} alt={compact ? "" : image.label} loading="lazy" referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        sx={{ width: "100%", height: "100%", minHeight: 0, minWidth: 0, objectFit: compact ? "cover" : "contain" }} />}
  </Box>;
}

function ImageGrid({ images, name }) {
  return <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(170px, 100%), 1fr))", gap: 2 }}>
    {images.map((image, index) => (
      <Link key={image.url} href={image.url} target="_blank" rel="noopener noreferrer" underline="hover"
        aria-label={`Open ${name} image ${index + 1} · ${image.label} in a new tab`}
        sx={{ minWidth: 0, textAlign: "center" }}>
        <ImagePreview image={image} />
        <Typography variant="caption" component="div" title={image.label} noWrap>{index + 1}. {image.label}</Typography>
      </Link>
    ))}
  </Box>;
}

export function ProjectGallery({ media, name, onSelect }) {
  const [open, setOpen] = useState(false);
  const images = media.images.filter(image => image.kind !== "logo");
  if (!images.length) return null;
  const count = images.length === 1 ? "1 image" : `${images.length} images`;
  return <>
    <Button onClick={() => setOpen(true)} aria-label={`View ${count} for ${name}`}
      sx={{ p: 0, width: "100%", flexDirection: "column", textTransform: "none" }}>
      <ImagePreview image={images[0]} compact />
      {count}
    </Button>
    {open && <Dialog open fullWidth maxWidth="lg" aria-labelledby="gallery-title" onClose={() => setOpen(false)}>
      <DialogTitle id="gallery-title">{name} · {count}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Open an image in a new tab to save it locally.
          {media.missingGallery && " Some links are missing. Export again with galleries to see more."}
        </Typography>
        <ImageGrid images={images} name={name} />
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap" }}>
        {media.brochure && <BrochureLink url={media.brochure} name={name} />}
        <Button onClick={() => setOpen(false)}>Back to list</Button>
        <Button variant="contained" onClick={() => { setOpen(false); onSelect(); }}>Review project</Button>
      </DialogActions>
    </Dialog>}
  </>;
}

export default function ProjectReferenceMedia({ media, name }) {
  if (!media.images.length && !media.brochure) return null;
  return <Box component="section" sx={{ minWidth: 0, p: 2, border: 1, borderColor: "divider", borderRadius: 2 }}>
    <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" }}>
      <Typography fontWeight={700}>Files from export</Typography>
      {media.brochure && <BrochureLink url={media.brochure} name={name} />}
    </Stack>
    <Typography variant="body2" color="text.secondary">
      Open a file in a new tab to save it locally. Only files you upload under Media will be saved to the project.
    </Typography>
    {media.images.length > 0 && <Box sx={{ mt: 1.5, maxHeight: 360, overflowY: "auto" }}>
      <ImageGrid images={media.images} name={name} />
    </Box>}
  </Box>;
}
