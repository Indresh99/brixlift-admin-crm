import { useEffect, useRef, useState } from "react";
import { Box, ButtonBase, Chip, Dialog, IconButton, Skeleton, Stack, Typography } from "@mui/material";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import LandscapeOutlined from "@mui/icons-material/LandscapeOutlined";
import PhotoLibraryOutlined from "@mui/icons-material/PhotoLibraryOutlined";
import { magicbricksPhotos, previewPhotos, previewRequest } from "../utils/magicbricks";
import { crmApi } from "../services/crmApi";
import { formatIndianMoney } from "../utils/money";

function Photos({ row, title, locationSearch, similar }) {
  const [failed, setFailed] = useState([]);
  const [index, setIndex] = useState(null);
  const [fallback, setFallback] = useState(null);
  const placeholder = useRef(null);
  const photos = (fallback ?? magicbricksPhotos(row)).filter(url => !failed.includes(url));
  const needsPreview = !photos.length && !fallback && Boolean(locationSearch || similar);
  useEffect(() => {
    if (!needsPreview) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const lookup = previewRequest(row, locationSearch, locationSearch?.city, locationSearch?.listing_type);
      if (!lookup) {
        setFallback([]);
        return;
      }
      const [path, params] = lookup;
      crmApi.magicbricksPreview(path, params, controller.signal)
        .then(data => setFallback(previewPhotos(data, params.locality)))
        .catch(() => { if (!controller.signal.aborted) setFallback([]); });
    });
    observer.observe(placeholder.current);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, [needsPreview, row, locationSearch]);
  const current = Math.min(index ?? 0, photos.length - 1);
  const move = delta => setIndex((current + delta + photos.length) % photos.length);
  const frame = { width: "100%", aspectRatio: "16 / 9", bgcolor: "action.hover", position: "relative" };
  if (needsPreview) return <Skeleton ref={placeholder} variant="rectangular" sx={{ ...frame, height: "auto" }} />;
  if (!photos.length) return (
    <Stack sx={{ ...frame, alignItems: "center", justifyContent: "center", color: "text.secondary" }}>
      <LandscapeOutlined fontSize="large" />
      <Typography variant="caption">No photo available</Typography>
    </Stack>
  );
  const photo = (url, expanded) => (
    <Box component="img" alt={title} src={url} referrerPolicy="no-referrer"
      loading={expanded ? "eager" : "lazy"} onError={() => setFailed(prev => [...prev, url])}
      sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: expanded ? "contain" : "cover" }} />
  );
  return <>
    <ButtonBase sx={frame} onClick={() => setIndex(0)} aria-label={"View photos of " + title}>
      {photo(photos[0], false)}
      <Stack direction="row" alignItems="center" spacing={0.75}
        sx={{ position: "absolute", right: 12, bottom: 12, bgcolor: "#101828cc", color: "white", px: 1, py: 0.5, borderRadius: 1.5 }}>
        <PhotoLibraryOutlined sx={{ fontSize: 16 }} />
        <Typography variant="caption" fontWeight={700}>{photos.length}</Typography>
      </Stack>
    </ButtonBase>
    <Dialog open={index !== null} onClose={() => setIndex(null)} fullWidth maxWidth="md"
      aria-label={title + " photos"} onKeyDown={e => {
        if (e.key === "ArrowLeft") move(-1);
        if (e.key === "ArrowRight") move(1);
      }}>
      <Box sx={{ bgcolor: "#101828", color: "white" }}>
        <Stack direction="row" alignItems="center" sx={{ pl: 2, pr: 1, py: 1 }}>
          <Typography noWrap sx={{ flex: 1 }}>{title}</Typography>
          <IconButton color="inherit" aria-label="Close photos" onClick={() => setIndex(null)}><CloseRounded /></IconButton>
        </Stack>
        <Box sx={{ position: "relative", height: "min(60vh, 580px)" }}>{photo(photos[current], true)}</Box>
        <Stack direction="row" justifyContent="center" alignItems="center" spacing={2} py={1}>
          <IconButton color="inherit" aria-label="Previous photo" disabled={photos.length < 2} onClick={() => move(-1)}><ChevronLeftRounded /></IconButton>
          <Typography aria-live="polite">{current + 1} / {photos.length}</Typography>
          <IconButton color="inherit" aria-label="Next photo" disabled={photos.length < 2} onClick={() => move(1)}><ChevronRightRounded /></IconButton>
        </Stack>
      </Box>
    </Dialog>
  </>;
}

export default function MagicbricksCard({ row, children, locationSearch, similar }) {
  const title = row.title || row.name || row.project?.name || row.property_type || "Listing " + row.id;
  if (locationSearch) {
    const hasPreview = previewRequest(row, true, locationSearch.city, locationSearch.listing_type);
    return (
      <Stack component="article" sx={{ minWidth: 0, borderRadius: 3, border: 1, borderColor: "divider", overflow: "hidden", bgcolor: "background.paper" }}>
        {hasPreview && <Photos row={row} title={title} locationSearch={locationSearch} />}
        <Stack spacing={0.75} sx={{ p: 2 }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase" }}>
            {[row.type?.replaceAll("_", " "), row.city?.name, row.id && "#" + row.id].filter(Boolean).join(" · ")}
          </Typography>
          <Typography fontWeight={700}>{title}</Typography>
          {hasPreview && <Typography variant="caption" color="text.secondary">
            {row.type === "project" ? "Project photos" : row.type === "landmark"
              ? "Listing photos from the surrounding locality" : "Listing photos in " + title}
          </Typography>}
          <Box>{children}</Box>
        </Stack>
      </Stack>
    );
  }
  const location = [row.location?.locality?.name, row.location?.city?.name].filter(Boolean).join(", ");
  const area = row.area?.carpet || row.area?.covered || row.area?.super || row.area?.plot;
  const facts = [
    row.bedrooms && String(row.bedrooms) && String(row.bedrooms) + " BHK",
    row.bathrooms && row.bathrooms + " bath",
    area?.value && [area.value, area.unit, row.area.carpet ? "carpet" : ""].join(" ").trim(),
    row.possession?.status || row.status || (typeof row.possession === "string" && row.possession),
  ].filter(Boolean);
  const price = row.price?.amount ? formatIndianMoney(row.price.amount) : row.price?.display;
  return (
    <Stack component="article" sx={{ minWidth: 0, borderRadius: 3, border: 1, borderColor: "divider", overflow: "hidden", bgcolor: "background.paper" }}>
      <Photos row={row} title={title} similar={similar} />
      <Stack spacing={1} sx={{ p: 2, flex: 1 }}>
        <Typography variant="h6" fontWeight={800} lineHeight={1.25}>
          {price || "Price on request"}{price && row.listing_type === "rent" && " / month"}
        </Typography>
        <Typography variant="subtitle2" title={title} sx={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">{[location, row.id && "#" + row.id].filter(Boolean).join(" · ")}</Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, flex: 1, alignContent: "start" }}>
          {facts.map(fact => <Chip key={fact} size="small" label={fact} />)}
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, pt: 1 }}>{children}</Box>
      </Stack>
    </Stack>
  );
}
