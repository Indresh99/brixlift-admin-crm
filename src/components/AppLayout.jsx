import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import { Outlet } from "react-router-dom";
import AppBarBrix from "./AppBar";

function AppLayout() {
  return (
    <Box sx={{ ml: { lg: "220px" }, minHeight: "100vh" }}>
      <AppBarBrix />
      <Container component="main" maxWidth="xl" sx={{ py: { xs: 3, md: 4 } }}>
        <Outlet />
      </Container>
    </Box>
  );
}

export default AppLayout;
