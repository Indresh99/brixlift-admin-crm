import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

const site = (import.meta.env.VITE_PUBLIC_SITE_URL || "https://brixlift.com").replace(/\/$/, "");

export default function BlogCardOrigin({ origin, compact = false }) {
  if (!origin) return null;
  const project = origin.listingType === "PROJECT";
  const type = project ? "Project" : "Property";
  const listing = project && origin.projectSlug
    ? "/projects/" + encodeURIComponent(origin.projectSlug) + "/"
    : (project ? "/project/" : "/property/") + "?id=" + encodeURIComponent(origin.listingId);
  return (
    <Stack spacing={0.5} sx={{
      my: 1, px: 1.5, py: 1, borderLeft: "3px solid", borderColor: "primary.main",
      bgcolor: "action.hover", whiteSpace: "normal", overflowWrap: "anywhere",
      ...(compact && { minWidth: 175, maxWidth: 275 }),
    }}>
      <Typography variant="caption" color="text.secondary" fontWeight={700}>
        Blog enquiry
      </Typography>
      <Link variant="body2" href={site + "/blog/" + encodeURIComponent(origin.blogSlug) + "/"}
        target="_blank" rel="noopener noreferrer" underline="hover">
        {origin.blogTitle} ↗
      </Link>
      <Typography variant="caption">
        {type} #{origin.listingId} ·{" "}
        <Link href={site + listing} target="_blank" rel="noopener noreferrer" color="inherit">
          {origin.listingName} ↗
        </Link>
      </Typography>
    </Stack>
  );
}
