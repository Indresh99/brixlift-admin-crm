import { createTheme } from "@mui/material/styles";

export default createTheme({
  palette: {
    primary: { main: "#b83c12", dark: "#96300f", light: "#ff7948" },
    secondary: { main: "#116b76" },
    text: { primary: "#0c2937", secondary: "#566875" },
    background: { default: "#f5f7f9" },
    divider: "#dfe6eb",
  },
  typography: {
    fontFamily:
      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
    button: { textTransform: "none", fontWeight: 600 },
    h4: { fontSize: "clamp(1.6rem, 3vw, 2rem)", letterSpacing: "-0.035em" },
    h6: { fontSize: "1.1rem", letterSpacing: "-0.02em", lineHeight: 1.4 },
  },
  components: {
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 16,
          "@media (max-width: 599px)": {
            "&:not(.MuiDialog-paperFullScreen)": {
              margin: 12,
              width: "calc(100% - 24px)",
              maxHeight: "calc(100% - 24px)",
            },
          },
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: { padding: "14px 20px", flexWrap: "wrap", rowGap: 8 },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 9 },
        sizeMedium: { minHeight: 40 },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 9 },
        notchedOutline: { borderColor: "#cbd5dc" },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: "#f4f7fa",
          fontSize: 13,
          whiteSpace: "nowrap",
        },
        sizeSmall: { padding: "11px 14px" },
      },
    },
    MuiMenuItem: { styleOverrides: { root: { fontSize: 14 } } },
  },
});
