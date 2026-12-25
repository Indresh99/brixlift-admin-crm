import {
  Avatar,
  Box,
  Button,
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
} from "@mui/material";
import SearchRounded from "@mui/icons-material/SearchRounded";
import ClearRounded from "@mui/icons-material/ClearRounded";

export function SearchField({ value, onChange, placeholder }) {
  return (
    <TextField
      size="small"
      type="text"
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      sx={{ flex: "1 1 260px", minWidth: 0, "& input": { fontSize: 14 } }}
      slotProps={{
        htmlInput: { "aria-label": placeholder },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRounded fontSize="small" />
            </InputAdornment>
          ),
          endAdornment: value && (
            <IconButton
              size="small"
              aria-label="Clear search"
              onClick={() => onChange("")}
            >
              <ClearRounded fontSize="small" />
            </IconButton>
          ),
        },
      }}
    />
  );
}

export function FilterSelect({ label, value, options, onChange }) {
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value || ""}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{
        inputLabel: { shrink: true },
        select: { displayEmpty: true },
      }}
      sx={{ flex: { xs: "1 1 128px", md: "0 1 172px" }, minWidth: 120 }}
    >
      <MenuItem value="">All</MenuItem>
      {options.map((option) => (
        <MenuItem key={option.value ?? option} value={option.value ?? option}>
          {option.label ?? option}
        </MenuItem>
      ))}
    </TextField>
  );
}

export function ToolbarRow({ children }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        gap: 1.5,
        alignItems: "center",
        mb: 2,
      }}
    >
      {children}
    </Box>
  );
}

export function RecordName({ name, onClick, disabled, label }) {
  const initials = name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <Button
      color="inherit"
      onClick={onClick}
      disabled={disabled}
      title={label}
      sx={{
        gap: 1,
        minWidth: 0,
        p: 0,
        justifyContent: "flex-start",
        textAlign: "left",
        fontWeight: 700,
        overflowWrap: "anywhere",
        "&:hover": { color: "primary.main" },
      }}
    >
      <Avatar
        aria-hidden="true"
        sx={{
          width: 32,
          height: 32,
          fontSize: 12,
          bgcolor: "#e5f2f2",
          color: "secondary.main",
        }}
      >
        {initials || "?"}
      </Avatar>
      {name || "Unnamed"}
    </Button>
  );
}
