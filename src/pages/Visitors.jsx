import { useEffect, useState } from "react";
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Chip, LinearProgress, Stack, Typography } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PageHeader from "../components/PageHeader";
import SectionCard from "../components/SectionCard";
import { useCrmResourceState } from "../hooks/useCrmResource";
import { crmApi } from "../services/crmApi";

const clock = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", timeStyle: "medium" });
const time = value => clock.format(new Date(value));
const label = value => value?.replaceAll(/[-_]/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const pages = { detail: "Property details", project: "Project details", "buyer-tools": "Buyer tools" };
const subject = event => event.name || (Object.hasOwn(pages, event.subject) && pages[event.subject]) || label(event.subject);
const isListing = event => ["PROPERTY_VIEWED", "PROJECT_VIEWED"].includes(event.kind);

function SessionDetails({ session, asOf }) {
  const { id, events } = session;
  const latest = events[0];
  const first = events.at(-1);
  const active = Date.parse(asOf) - Date.parse(latest.time) <= 300000;
  const seconds = Math.floor((Date.parse(latest.time) - Date.parse(first.time)) / 1000);
  const span = seconds ? Math.floor(seconds / 60) + "m " + seconds % 60 + "s" : "Under 1s";
  const count = kind => events.filter(event => event.kind === kind).length;
  const homes = new Map();
  for (const event of events.filter(isListing)) {
    const key = event.kind + event.subject;
    homes.set(key, { event, views: (homes.get(key)?.views || 0) + 1 });
  }
  // A generic page load often immediately precedes the resolved listing event.
  const timeline = events.filter((event, i) => {
    const next = events[i - 1];
    if (!next || event.kind !== "PAGE_VIEWED") return true;
    const matching = { detail: "PROPERTY_VIEWED", project: "PROJECT_VIEWED", locations: "LOCALITY_VIEWED" };
    return matching[event.subject] !== next.kind || Date.parse(next.time) - Date.parse(event.time) > 10000;
  });
  const metrics = [
    ["Arrival source", session.referral || "Unknown"],
    ["Device", session.device || "Unknown"], ["Browser", session.browser || "Unknown"],
    ["IP address", session.ip || "Unavailable"],
    ["First activity", time(first.time)], ["Activity span", span], ["Page views", count("PAGE_VIEWED")],
    ["Comparisons", count("PROJECT_COMPARED")], ["Shortlists", count("SHORTLIST_CREATED")],
    ["Brochure opens", count("BROCHURE_OPENED")], ["Floor plans", count("FLOOR_PLAN_OPENED")],
    ["Enquiry forms opened", count("ENQUIRY_FORM_OPENED")]
  ];
  return <Accordion disableGutters elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
      <Stack spacing={0.5} sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography fontWeight={700}>Session #{id}</Typography>
          <Chip size="small" color={active ? "success" : "default"} label={active ? "Active" : "Inactive"} />
        </Stack>
        <Typography variant="body2">{[session.referral, session.device, session.browser].filter(Boolean).join(" · ")}</Typography>
        <Typography variant="body2">Last seen {time(latest.time)} · {events.length} events · {span}</Typography>
        <Typography variant="body2" color="text.secondary">
          {[...homes.values()].slice(0, 3).map(({event}) => subject(event)).join(" · ") || subject(latest) || label(latest.kind)}
        </Typography>
      </Stack>
    </AccordionSummary>
    <AccordionDetails>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2, bgcolor: "action.hover", p: 2, borderRadius: 2 }}>
        {metrics.map(([name, value]) => <Box key={name}>
          <Typography variant="caption" color="text.secondary">{name}</Typography>
          <Typography fontWeight={600} sx={{ overflowWrap: "anywhere" }}>{value}</Typography>
        </Box>)}
      </Box>
      <Typography variant="body2" sx={{ mt: 2, overflowWrap: "anywhere" }}>
        Approximate location · {session.location
          ? <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(session.location)}`}
              target="_blank" rel="noopener noreferrer">{session.location} · View map</a>
          : "Not shared"}
      </Typography>
      <Typography variant="body2" sx={{ mt: 1, overflowWrap: "anywhere" }}>
        First recorded activity · {subject(timeline.at(-1)) || label(first.kind)}
      </Typography>
      {homes.size > 0 && <>
        <Typography fontWeight={700} sx={{ mt: 2 }}>Properties and projects viewed</Typography>
        {[...homes].map(([key, {event, views}]) => <Box key={key} sx={{ py: 1, overflowWrap: "anywhere" }}>
          <Typography fontWeight={500}>{subject(event)} · {views}×</Typography>
          <Typography variant="body2" color="text.secondary">
            {[event.kind === "PROPERTY_VIEWED" ? "Property" : "Project", event.locality,
              event.bedrooms && event.bedrooms + " BHK", event.price && money.format(event.price)].filter(Boolean).join(" · ")}
          </Typography>
        </Box>)}
      </>}
      <Typography fontWeight={700} sx={{ my: 2 }}>Activity timeline · Newest first</Typography>
      {timeline.map((event, index) => <Box key={index} sx={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 1, py: 1, borderTop: 1, borderColor: "divider" }}>
        <Typography variant="body2" color="text.secondary">{time(event.time)}</Typography>
        <Box sx={{ overflowWrap: "anywhere", minWidth: 0 }}>
          <Typography variant="body2" fontWeight={600}>{label(event.kind)}</Typography>
          <Typography variant="body2">{subject(event)}</Typography>
        </Box>
      </Box>)}
    </AccordionDetails>
  </Accordion>;
}

export default function Visitors() {
  const [refresh, setRefresh] = useState(0);
  const { data, status } = useCrmResourceState(crmApi.getVisitors, null, refresh);
  useEffect(() => {
    const reload = () => {
      if (!document.hidden) setRefresh(value => value + 1);
    };
    const timer = setInterval(reload, 60000);
    document.addEventListener("visibilitychange", reload);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", reload);
    };
  }, []);
  return <>
    <PageHeader title="Visitors" eyebrow="Website" description="Today in Pune · Sessions with analytics enabled"
      actionLabel="Refresh" onAction={() => setRefresh(value => value + 1)} />
    {status === "loading" && <LinearProgress />}
    {status === "error" && <Alert severity="error">Visitor activity could not be loaded.</Alert>}
    {data && <Stack spacing={2}>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" }, gap: 2 }}>
        {[["Sessions", data.sessions], ["Active in last 5 min", data.active],
          ["Project views", data.projectViews], ["Shared sessions", data.shared]].map(([label, count]) =>
          <SectionCard key={label} title={label}><Typography variant="h4">{count}</Typography></SectionCard>)}
      </Box>
      <SectionCard title="Recent unlinked sessions"
        subtitle={`Latest 25 · Updated at ${time(data.asOf)} IST · Refreshes every minute`}>
        {!data.anonymous.length && <Typography>No unlinked sessions today.</Typography>}
        {data.anonymous.map(session =>
          <SessionDetails key={session.id} session={session} asOf={data.asOf} />)}
      </SectionCard>
      <Typography variant="body2">Activity shared on an enquiry appears in the buyer’s customer record.</Typography>
    </Stack>}
  </>;
}
