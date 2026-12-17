import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle,
  LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { crmApi } from "../services/crmApi";
import { categories, pageForm } from "../utils/projectMedia";

function Preview({path,row,full=false,zoom=1}) {
  const ref = useRef();
  const [src,setSrc] = useState("");
  const [ratio,setRatio] = useState(1);
  const rotated = row.rotation%180!==0;
  const height = full ? zoom*46+"vh" : "140px";
  const [error,setError] = useState(false);
  useEffect(()=>{
    const controller = new AbortController();
    let url;
    const observer = new IntersectionObserver(([entry])=>{
      if (!entry.isIntersecting) return;
      observer.disconnect();
      crmApi.pagePreview(path,row.page,full,controller.signal).then(blob=>{
        if (!controller.signal.aborted) {
          url=URL.createObjectURL(blob);
          setSrc(url);
        }
      }).catch(()=>{if (!controller.signal.aborted) setError(true);});
    },{rootMargin:"180px"});
    observer.observe(ref.current);
    return ()=>{observer.disconnect();controller.abort();if(url) URL.revokeObjectURL(url);};
  },[path,row.page,full]);
  return <Box ref={ref} sx={{height:full?"50vh":150,bgcolor:"action.hover",overflow:"auto",display:"grid",placeItems:"center"}}>
    {error ? "Preview unavailable" : src ? <Box component="img" alt={"Page "+row.page} src={src}
      onLoad={e=>setRatio(e.target.naturalWidth/e.target.naturalHeight)}
      sx={{width:"auto",height:"auto",maxHeight:rotated ? "none" : height,
        maxWidth:rotated ? height : full ? zoom*100+"%" : "100%",
        ...(rotated && {width:"min("+height+", "+(full?zoom*44*ratio+"vw":142*ratio+"px")+")"}),
        transform:`rotate(${row.rotation}deg)`,clipPath:`inset(${row.top}% ${row.right}% ${row.bottom}% ${row.left}%)`}}/> : "Loading…"}
  </Box>;
}

function Review({path,add,photos,onDirty}) {
  const [job,setJob]=useState(null);
  const [pages,setPages]=useState([]);
  const [filter,setFilter]=useState("ALL");
  const [focus,setFocus]=useState(null);
  const [zoom,setZoom]=useState(1);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [dirty,setDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  // Only consume a job started here. Reopening a completed review must never
  // put deliberately removed photos back into the gallery.
  const [pending,setPending]=useState(false);
  const finishApproval=useEffectEvent(result=>{
    if (!pending) return;
    if (result.state==="COMPLETED") {
      add(result.pages);
      setPending(false);
    } else if (result.state==="FAILED") setPending(false);
  });
  useEffect(()=>{
    onDirty(pending ? "preparing" : dirty || busy);
    return ()=>onDirty(false);
  },[dirty,busy,pending,onDirty]);
  useEffect(()=>{
    let active=true,timer;
    async function poll() {
      try {
        const result=await crmApi.brochureJob(path);
        if (!active) return;
        setJob(result);
        finishApproval(result);
        if (result.pages) {
          setPages(result.pages.map(pageForm));
          setDirty(false);
        } else if (result.state!=="FAILED") timer=setTimeout(poll,2000);
      } catch(err) { if(active) setError(err.message); }
    }
    poll();
    return ()=>{active=false;clearTimeout(timer);};
  },[path,refresh]);

  async function submit(approve,retry=false) {
    setError(""); setBusy(true);
    try {
      if(retry) await crmApi.retryBrochure(path);
      else await crmApi.reviewBrochure(path,pages,approve);
      setPending(retry ? job.task==="APPROVE" : approve);
      setDirty(false);
      setJob(null);
      setRefresh(n=>n+1);
    } catch(err) {setError(err.message);}
    finally {setBusy(false);}
  }

  const selected=pages.filter(p=>p.decision==="SELECTED").length;
  const visible=pages.filter(p=>filter==="ALL" || filter===p.decision);
  const row=pages.find(p=>p.page===focus);
  function update(target,changes) {
    setPages(prev=>prev.map(p=>target(p)?{...p,...changes}:p));
    setDirty(true);
  }
  const edit = changes=>update(p=>p.page===focus,changes);
  const ready=job?.pages;
  const fresh=ready?.filter(p=>p.url && !photos.some(photo=>photo.link===p.url)) || [];
  return <Stack spacing={2}>
    {error && <Alert severity="error" action={<Button onClick={()=>{setError("");setRefresh(n=>n+1);}}>Reload</Button>}>{error}</Alert>}
    {job?.state==="FAILED" ? <Alert severity="error" action={<Button disabled={busy} onClick={()=>submit(false,true)}>Retry</Button>}>{job.message}</Alert>
    : !ready ? <Box role="status">
      <Typography variant="body2">{job?.task==="APPROVE"?"Preparing selected images":"Converting brochure"} · {job?.progress||0} / {job?.total||"…"}</Typography>
      <LinearProgress variant={job?.total?"determinate":"indeterminate"} value={job?.total?job.progress*100/job.total:0}/>
    </Box> : <>
      <Typography variant="body2">{pages.length} pages · {selected} selected · {pages.filter(p=>p.decision==="EXCLUDED").length} excluded</Typography>
      <Stack direction="row" useFlexGap sx={{flexWrap:"wrap",gap:1}}>
        <TextField label="Show pages" size="small" select value={filter} onChange={e=>setFilter(e.target.value)}>
          {["ALL","UNREVIEWED","SELECTED","EXCLUDED"].map(v=><MenuItem key={v} value={v}>{v}</MenuItem>)}
        </TextField>
        <Button onClick={()=>update(p=>visible.includes(p)&&p.decision!=="EXCLUDED",{decision:"SELECTED"})}>Select visible</Button>
        <Button onClick={()=>update(p=>p.decision==="SELECTED",{decision:"UNREVIEWED"})}>Clear selection</Button>
        <Button disabled={busy||!dirty} onClick={()=>submit(false)}>Save review only</Button>
        <Button variant="contained" disabled={!selected||busy} onClick={()=>submit(true)}>Approve {selected} {selected===1?"page":"pages"} and add to gallery</Button>
      </Stack>
      {job.state==="COMPLETED" && !dirty && <Alert severity="success" action={fresh.length>0 && <Button onClick={()=>add(fresh)}>Add to gallery</Button>}>
        {fresh.length ? "Some approved images are outside the gallery. Add them if you want them included." : "Approved images are in Project photos. Save project changes to update the website."}
      </Alert>}
      <Box sx={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(165px,1fr))",gap:1.5,maxHeight:520,overflowY:"auto"}}>
        {visible.map(p=><Box key={p.page} sx={{p:1,border:1,borderRadius:2,borderColor:p.decision==="SELECTED"?"primary.main":"divider",bgcolor:p.decision==="SELECTED"?"action.selected":"background.paper"}}>
          <Box component="button" type="button" aria-label={"Inspect page "+p.page} sx={{border:0,p:0,width:"100%",cursor:"zoom-in"}} onClick={()=>{setZoom(1);setFocus(p.page);}}>
            <Preview path={path} row={p}/>
          </Box>
          <Stack direction="row" sx={{alignItems:"center"}}>
            <Checkbox size="small" slotProps={{input:{"aria-label":"Select page "+p.page}}} checked={p.decision==="SELECTED"} disabled={p.decision==="EXCLUDED"}
              onChange={e=>update(x=>x===p,{decision:e.target.checked?"SELECTED":"UNREVIEWED"})}/>
            <Typography variant="body2">Page {p.page} · {p.decision==="EXCLUDED"?"Excluded":p.category}</Typography>
          </Stack>
          <Button size="small" onClick={()=>{setZoom(1);setFocus(p.page);}}>Edit</Button>
          <Button size="small" color={p.decision==="EXCLUDED"?"primary":"error"}
            onClick={()=>update(x=>x===p,p.decision==="EXCLUDED"?{decision:"UNREVIEWED",reason:""}:{decision:"EXCLUDED",reason:"Watermark"})}>
            {p.decision==="EXCLUDED"?"Restore":"Exclude"}</Button>
        </Box>)}
      </Box>
      {row && <Dialog open fullWidth maxWidth="md" onClose={()=>setFocus(null)}>
        <DialogTitle>Brochure page {row.page}</DialogTitle>
        <DialogContent><Stack spacing={2}>
          <Preview key={row.page} path={path} row={row} full zoom={zoom}/>
          <Stack direction="row" spacing={1}>
            <Button onClick={()=>setZoom(zoom===1?2:1)}>{zoom===1?"Zoom 2×":"Fit"}</Button>
            <Button onClick={()=>edit({rotation:(row.rotation+90)%360})}>Rotate 90°</Button>
            <Button onClick={()=>edit({left:0,top:0,right:0,bottom:0,rotation:0})}>Reset crop</Button>
          </Stack>
          <Typography variant="body2">Trim each original edge by percentage before rotation</Typography>
          <Stack direction="row" spacing={1}>
            {["left","top","right","bottom"].map(k=><TextField key={k} label={k+" %"} size="small" type="number" value={row[k]}
              onChange={e=>edit({[k]:Math.max(0,Math.min(95,Math.round(Number(e.target.value))))})}/>)}
          </Stack>
          <TextField select size="small" label="Category" value={row.category} onChange={e=>edit({category:e.target.value})}>
            {categories.map(c=><MenuItem key={c} value={c}>{c}</MenuItem>)}</TextField>
          {["caption","alt","reason"].map(k=><TextField key={k} size="small" label={{caption:"Caption",alt:"Alternative text",reason:"Exclusion reason"}[k]}
            value={row[k]} onChange={e=>edit({[k]:e.target.value})}/>)}
        </Stack></DialogContent>
        <DialogActions>
          <Button color="error" onClick={()=>{edit({decision:"EXCLUDED",reason:row.reason||"Watermark"});setFocus(null);}}>Exclude</Button>
          <Button onClick={()=>setFocus(null)}>Done</Button>
          <Button variant="contained" onClick={()=>{edit({decision:"SELECTED",reason:""});setFocus(null);}}>Select page</Button>
        </DialogActions>
      </Dialog>}
    </>}
  </Stack>;
}

export default function BrochureReview({session,url,photos,add,onDirty,reviewDirty}) {
  const [versions,setVersions]=useState([]);
  const [version,setVersion]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    crmApi.brochures(session).then(rows=>{
      if(active) {setVersions(rows); setVersion(rows.find(r=>r.url===url)?.id || "");}
    }).catch(err=>{if(active)setError(err.message);});
    return ()=>{active=false;};
  },[session,url]);
  return <Stack spacing={2} sx={{border:1,borderRadius:2,borderColor:"divider",p:2}}>
    <Typography fontWeight={700}>Brochure pages</Typography>
    <Typography variant="body2">Exclude watermarked pages or select pages for the gallery. Save review before switching versions. The downloadable PDF stays unchanged.</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    {versions.length>1 && <TextField select disabled={reviewDirty} size="small" label="Review version" value={version} onChange={e=>setVersion(e.target.value)}>
      {versions.map(v=><MenuItem key={v.id} value={v.id}>Version {v.version}{v.url===url?" · Current PDF":""}</MenuItem>)}</TextField>}
    {!version && !error && !versions.length && <LinearProgress/>}
    {version && <Review key={version} path={`/projects/media/${session}/brochures/${version}`} photos={photos} add={add} onDirty={onDirty}/>}
  </Stack>;
}
