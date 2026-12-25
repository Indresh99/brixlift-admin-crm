import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

function PageHeader({
  title,
  eyebrow,
  description,
  actionLabel,
  actionIcon,
  onAction,
  secondaryAction,
}) {
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      spacing={2}
      sx={{
        mb: 3,
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", md: "center" },
      }}
    >
      <Box>
        {eyebrow ? (
          <Typography
            variant="overline"
            sx={{
              color: "primary.main",
              fontWeight: 800,
              letterSpacing: 1.4,
              lineHeight: 2.3,
            }}
          >
            {eyebrow}
          </Typography>
        ) : null}
        <Typography component="h1" variant="h4" sx={{ fontWeight: 800 }}>
          {title}
        </Typography>
        {description ? (
          <Typography
            sx={{
              color: "text.secondary",
              fontSize: 15,
              mt: 0.75,
              maxWidth: 720,
            }}
          >
            {description}
          </Typography>
        ) : null}
      </Box>
      {actionLabel || secondaryAction ? (
        <Stack
          direction="row"
          sx={{ gap: 1, flexWrap: "wrap", maxWidth: "100%" }}
        >
          {secondaryAction}
          {actionLabel && (
            <Button
              variant="contained"
              startIcon={actionIcon}
              onClick={onAction}
              sx={{ borderRadius: 2, boxShadow: "none", textTransform: "none" }}
            >
              {actionLabel}
            </Button>
          )}
        </Stack>
      ) : null}
    </Stack>
  );
}

export default PageHeader;
