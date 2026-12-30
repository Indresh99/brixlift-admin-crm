import React from "react";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Drawer from "@mui/material/Drawer";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import logoRef from "../assets/rect-full-logo.png";
import { appRoutes } from "../routes";
import { crmApi } from "../services/crmApi";
import { formatDateTime } from "../utils/formatDateTime";

const groups = [
  ["Workspace", ["/", "/leads", "/site-visits", "/customers"]],
  ["Inventory", ["/projects", "/properties"]],
  ["Operations", ["/visitors", "/activity", "/mail", "/careers", "/blogs", "/team", "/reports"]],
];

function notificationTarget(notification) {
  const type = String(notification.entityType || "").toLowerCase();
  const id = notification.entityId;
  if (type === "lead" && id) return `/leads?leadId=${id}`;
  if (type === "property" && id) return `/properties/${id}`;
  if (type === "customer") return "/customers";
  if (type === "user" || type === "team") return "/team";
  if (type === "activity") return "/activity";
  return null;
}

function AppBarBrix() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { pathname } = useLocation();
  const [userAnchorEl, setUserAnchorEl] = React.useState(null);
  const [notificationAnchorEl, setNotificationAnchorEl] = React.useState(null);
  const [notifications, setNotifications] = React.useState([]);
  const [notificationsLoading, setNotificationsLoading] = React.useState(false);
  const visibleRoutes = appRoutes.filter(
    (route) => !route.hidden && (!route.roles || route.roles.includes(user?.role)),
  );
  const unreadCount = notifications.filter((notification) => !notification.read).length;

  const loadNotifications = React.useCallback(async () => {
    if (!user?.id) return;
    try {
      const payload = await crmApi.getNotifications();
      setNotifications(Array.isArray(payload) ? payload : []);
    } finally {
      setNotificationsLoading(false);
    }
  }, [user?.id]);

  React.useEffect(() => {
    let active = true;
    if (!user?.id) return undefined;

    const loadInitialNotifications = async () => {
      setNotificationsLoading(true);
      try {
        const payload = await crmApi.getNotifications();
        if (active) {
          setNotifications(Array.isArray(payload) ? payload : []);
        }
      } finally {
        if (active) {
          setNotificationsLoading(false);
        }
      }
    };

    loadInitialNotifications();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const openUserMenu = (event) => {
    setUserAnchorEl(event.currentTarget);
  };

  const closeUserMenu = () => {
    setUserAnchorEl(null);
  };

  const openNotificationMenu = (event) => {
    setNotificationAnchorEl(event.currentTarget);
    setNotificationsLoading(true);
    loadNotifications();
  };

  const closeNotificationMenu = () => {
    setNotificationAnchorEl(null);
  };

  const openNotification = async (notification) => {
    let updated = notification;
    if (!notification.read) {
      updated = await crmApi.markNotificationRead(notification.id);
      setNotifications((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
    }
    closeNotificationMenu();
    const target = notificationTarget(updated);
    if (target) {
      navigate(target);
    }
  };

  const markAllRead = async () => {
    await crmApi.markAllNotificationsRead();
    setNotifications((current) =>
      current.map((notification) => ({ ...notification, read: true })),
    );
  };

  const initials =
    user?.name
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "BA";

  const current = visibleRoutes.find(({ path }) => pathname === path || pathname.startsWith(path + "/"));
  const navigation = (
    <Box component="nav" aria-label="Main" sx={{ px: 2, pb: 3 }}>
      <Box component="img" src={logoRef} alt="BrixLift" sx={{ display: "block", width: 138, mixBlendMode: "multiply", m: 1.5 }} />
      {groups.map(([title, paths]) => {
        const items = visibleRoutes.filter((route) => paths.includes(route.path));
        if (!items.length) return null;
        return (
          <Box key={title} sx={{ mt: 2.5 }}>
            <Typography sx={{ px: 1.5, mb: 1, fontSize: 11, fontWeight: 700, letterSpacing: 1.3, textTransform: "uppercase", color: "text.secondary" }}>
              {title}
            </Typography>
            {items.map((item) => (
              <Button
                key={item.path}
                component={NavLink}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                fullWidth
                startIcon={item.icon}
                sx={{
                  justifyContent: "flex-start", mb: 0.5, px: 2, gap: 0.5, color: "text.secondary",
                  "&.active": { bgcolor: "#fff0e9", color: "primary.main" },
                }}
              >
                {item.label}
              </Button>
            ))}
          </Box>
        );
      })}
    </Box>
  );

  return (
    <>
      <Drawer variant="permanent" sx={{ display: { xs: "none", lg: "block" }, "& .MuiDrawer-paper": { width: 220 } }}>
        {navigation}
      </Drawer>
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ "& .MuiDrawer-paper": { width: 250 } }}>
        {navigation}
      </Drawer>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: "background.paper",
          borderBottom: "1px solid",
          borderColor: "divider",
          color: "text.primary",
        }}
      >
        <Toolbar
          sx={{
            minHeight: { xs: 64, md: 72 },
            gap: 2,
            px: { xs: 2, sm: 3 },
          }}
        >
          <IconButton
            aria-label="Open navigation"
            edge="start"
            onClick={() => setMobileOpen(true)}
            sx={{ display: { xs: "inline-flex", lg: "none" } }}
          >
            <MenuRoundedIcon />
          </IconButton>

          <Typography variant="body2" sx={{ display: { xs: "none", sm: "block" }, color: "text.secondary" }}>
            Admin CRM /
          </Typography>
          <Typography noWrap sx={{ flexGrow: 1, fontWeight: 600 }}>{current?.label}</Typography>
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <IconButton
              aria-label="Notifications"
              aria-controls={notificationAnchorEl ? "notifications-menu" : undefined}
              aria-haspopup="true"
              onClick={openNotificationMenu}
            >
              <Badge
                color="error"
                badgeContent={unreadCount}
                invisible={unreadCount === 0}
                overlap="circular"
              >
                <NotificationsNoneRoundedIcon />
              </Badge>
            </IconButton>
            <Button
              color="inherit"
              onClick={openUserMenu}
              endIcon={<KeyboardArrowDownRoundedIcon />}
              sx={{
                ml: 0.5,
                borderRadius: 2,
                color: "text.primary",
                display: { xs: "none", sm: "inline-flex" },
                px: 1,
                textTransform: "none",
              }}
            >
              <Avatar
                sx={{
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  height: 32,
                  mr: 1,
                  width: 32,
                }}
              >
                {initials}
              </Avatar>
              <Box sx={{ textAlign: "left" }}>
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 700, lineHeight: 1.1 }}
                >
                  {user?.name || "Admin"}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                  {user?.role || "Admin"}
                </Typography>
              </Box>
            </Button>
            <IconButton
              aria-label="Open account menu"
              onClick={openUserMenu}
              sx={{ display: { xs: "inline-flex", sm: "none" } }}
            >
              <Avatar sx={{ bgcolor: "primary.main", height: 32, width: 32 }}>
                {initials}
              </Avatar>
            </IconButton>
          </Stack>
        </Toolbar>

        <Menu
          id="notifications-menu"
          anchorEl={notificationAnchorEl}
          open={Boolean(notificationAnchorEl)}
          onClose={closeNotificationMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          PaperProps={{
            sx: {
              maxWidth: { xs: "calc(100vw - 24px)", sm: 380 },
              minWidth: { xs: 320, sm: 360 },
              mt: 1,
            },
          }}
        >
          <Box sx={{ px: 2, py: 1.5 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                  Notifications
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                  {unreadCount} unread
                </Typography>
              </Box>
              <Button
                size="small"
                onClick={markAllRead}
                disabled={unreadCount === 0}
                sx={{ textTransform: "none" }}
              >
                Mark all read
              </Button>
            </Stack>
          </Box>
          <Divider />
          {notificationsLoading && (
            <Box sx={{ px: 2, py: 2 }}>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Loading notifications...
              </Typography>
            </Box>
          )}
          {!notificationsLoading && notifications.length === 0 && (
            <Box sx={{ px: 2, py: 3 }}>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                No notifications yet.
              </Typography>
            </Box>
          )}
          {!notificationsLoading &&
            notifications.slice(0, 5).map((notification) => (
              <MenuItem
                key={notification.id}
                onClick={() => openNotification(notification)}
                sx={{
                  alignItems: "flex-start",
                  bgcolor: notification.read ? "transparent" : "action.hover",
                  gap: 1.25,
                  py: 1.25,
                  whiteSpace: "normal",
                }}
              >
                <Box
                  sx={{
                    bgcolor: notification.read ? "divider" : "primary.main",
                    borderRadius: 999,
                    flex: "0 0 auto",
                    height: 8,
                    mt: 0.8,
                    width: 8,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 800 }}>
                    {notification.title || "Notification"}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ color: "text.secondary", mt: 0.25 }}
                  >
                    {notification.message || "No details provided."}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "text.disabled", display: "block", mt: 0.5 }}
                  >
                    {formatDateTime(notification.createdAt, "")}
                  </Typography>
                </Box>
              </MenuItem>
            ))}
          {!notificationsLoading && notifications.length > 0 && (
            <>
              <Divider />
              <Box sx={{ p: 1 }}>
                <Button
                  fullWidth
                  variant="text"
                  onClick={() => {
                    closeNotificationMenu();
                    navigate("/notifications");
                  }}
                  sx={{ textTransform: "none" }}
                >
                  View all notifications
                </Button>
              </Box>
            </>
          )}
        </Menu>

        <Menu
          anchorEl={userAnchorEl}
          open={Boolean(userAnchorEl)}
          onClose={closeUserMenu}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          PaperProps={{ sx: { minWidth: 210, mt: 1 } }}
        >
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="subtitle2">{user?.name}</Typography>
            <Typography variant="body2" color="text.secondary">{user?.email || user?.role}</Typography>
          </Box>
          <Divider />
          <MenuItem onClick={logout}>
            <ListItemIcon><LogoutRoundedIcon fontSize="small" /></ListItemIcon>
            Sign out
          </MenuItem>
        </Menu>
      </AppBar>
    </>
  );
}

export default AppBarBrix;
