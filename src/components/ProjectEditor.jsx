import { useEffect, useState } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, LinearProgress,
  MenuItem, Stack, TextField, Typography } from "@mui/material";
import BrochureReview from "./BrochureReview";
import { categories, mergePages, movePhoto } from "../utils/projectMedia";
import { crmApi } from "../services/crmApi";
import { emitToast } from "../toast/toastEvents";
import { newProjectPayload, projectChanges, projectForm, readPath, withField } from "../utils/projectEdit";

const sections = {
  "Project management": [
    ["name","Project name"], ["status","CRM status","status"], ["manager","Manager display name"],
    ["deadline","Deadline","date"], ["budget","Internal budget (₹)","number"], ["notes","Internal notes","long"],
  ],
  "Development": [
    ["status","Construction status"], ["property_type","Property type"], ["project_type","Project type"],
    ["configurations","Configurations"], ["bedrooms","Bedroom counts, comma separated","list"],
    ["total_units","Total units","count"], ["towers","Towers","count"], ["floors","Floors","count"],
    ["area.value","Land area","number"], ["area.unit","Area unit"],
    ["launched","Launch","month"], ["possession_by","Possession","month"],
    ["description","Overview","long"], ["specifications_text","Specifications","long"],
  ],
  "Pricing and approvals": [
    ["price.min","Minimum price (₹)","number"], ["price.max","Maximum price (₹)","number"],
    ["price.per_sqft_min","Minimum ₹ per sq ft","number"], ["price.per_sqft_max","Maximum ₹ per sq ft","number"],
    ["price.display","Price label"], ["rera.ids","RERA numbers, comma separated","list"],
    ["approved_by_banks","Approved banks, comma separated","list"],
  ],
  "Location": [
    ["location.locality.name","Locality"], ["location.city.name","City"], ["location.state","State"],
    ["location.pincode","PIN code"], ["location.latitude","Latitude","coordinate"], ["location.longitude","Longitude","coordinate"],
    ["location.address","Address","long"], ["locality.introduction","Neighbourhood overview","long"],
    ["locality.physical_infrastructure","Physical infrastructure","long"],
    ["locality.social_infrastructure","Social infrastructure","long"], ["locality.nearby_hubs","Employment hubs","long"],
  ],
  "Developer": [
    ["developer.name","Developer name"], ["developer.experience_years","Experience in years","count"],
    ["developer.total_projects","Total projects","count"], ["developer.ongoing_projects","Ongoing projects","count"],
    ["developer.completed_projects","Completed projects","count"], ["developer.about","About the developer","long"],
  ],
};
const groups = [
  ["amenities","Amenities","amenity",[["name","Amenity"]]],
  ["unit_plans","Unit plans","plan",[["configuration","Configuration"],["carpet_area.value","Carpet area","number"],["carpet_area.unit","Unit"]]],
  ["locality.nearby_places","Nearby places","place",[["name","Place"],["category","Category"],["distance_km","Distance (km)","number"]]],
  ["faqs","FAQs","question",[["question","Question","long"],["answer","Answer","long"]]],
];
const grid = { display:"grid", gap:2, gridTemplateColumns:{xs:"1fr",sm:"repeat(2,minmax(0,1fr))"} };
const panel = { border:1, borderColor:"divider", borderRadius:2, p:2, "& summary":{cursor:"pointer",fontWeight:700} };

function Field({ spec, value, change }) {
  const [key,label,kind] = spec;
  const numeric = ["number","coordinate","count"].includes(kind);
  return <TextField size="small" label={label} required={key==="name"} fullWidth
    sx={{gridColumn:kind==="long" || kind==="list" ? "1/-1" : "auto"}}
    value={Array.isArray(value) ? value.join(", ") : value ?? ""}
    type={numeric ? "number" : ["date","month"].includes(kind) ? kind : "text"}
    multiline={kind==="long"} minRows={3} maxRows={8} select={kind==="status"}
    slotProps={{inputLabel:{shrink:true},htmlInput:numeric ? {min:kind==="coordinate"?undefined:0,step:kind==="count"?1:"any"}:{}}}
    onChange={event => {
      const raw = event.target.value;
      change(numeric ? raw === "" ? null : Number(raw) : raw);
    }}>
    {kind==="status" && ["Planning","Active","Review","At risk","Closed"].map(s=><MenuItem key={s} value={s}>{s}</MenuItem>)}
  </TextField>;
}

export default function ProjectEditor({ id, close, saved }) {
  const creating = id == null;
  const [original,setOriginal] = useState(() => creating ? { name:"", status:"Review", details:{} } : null);
  const [edits,setEdits] = useState({});
  const [error,setError] = useState("");
  const [busy,setBusy] = useState("");
  const [reviewState,setReviewState] = useState(false);
  const reviewDirty = Boolean(reviewState);
  const [session,setSession] = useState(null);
  const [discard,setDiscard] = useState(false);

  useEffect(()=>{
    if (id == null) return;
    let active = true;
    crmApi.getProject(id).then(async row=>{
      if (!active) return;
      setOriginal(projectForm(row));
      if (row.details?.gallery?.brochure) {
        setBusy("Loading brochure…");
        try {
          const space=await crmApi.openMedia(id,row.name);
          if(active) setSession(space.id);
        } finally { if(active) setBusy(""); }
      }
    })
      .catch(err=>{ if(active) setError(err.message); });
    return ()=>{active=false;};
  },[id]);

  const get = path => Object.hasOwn(edits,path) ? edits[path] : readPath(original,path);
  const set = (path,value) => setEdits(prev=>({...prev,[path]:value}));
  const dirty = Object.keys(edits).length > 0;
  const cancel = () => dirty || reviewDirty ? setDiscard(true) : close();

  async function save(event) {
    event.preventDefault();
    if (busy || !original) return;
    if (reviewDirty) return setError("Save or approve your brochure review before saving the project.");
    setError("");
    try {
      const patch = creating ? newProjectPayload(edits) : projectChanges(original,edits);
      if (!Object.keys(patch).length) return close();
      setBusy("Saving changes…");
      if (creating) await crmApi.createProject(session ? {...patch,mediaSession:session} : patch);
      else await crmApi.editProject(id,patch);
      emitToast(creating ? "Project created." : "Project updated.","success");
      saved();
    } catch(err) { setError(err.message); }
    finally { setBusy(""); }
  }

  function upload(label, apply, multiple=false, category="gallery") {
    return <Button component="label" variant="outlined" size="small" disabled={!!busy || reviewState==="preparing"}>{label}
      <input hidden type="file" accept={category==="video"?"video/mp4":category==="brochure"?"application/pdf":"image/jpeg,image/png,image/webp"} multiple={multiple}
        onChange={async event=>{
          const files = Array.from(event.target.files);
          event.target.value="";
          if(!files.length) return;
          setBusy("Uploading to S3…");
          setError("");
          try {
            const token = session || (await crmApi.openMedia(id,get("name"))).id;
            setSession(token);
            const result = [];
            for (const file of files) {
              setBusy("Uploading file "+(result.length+1)+" of "+files.length+"…");
              result.push((await crmApi.uploadProjectMedia(token,file,category)).url);
            }
            if(result?.length!==files.length || !result.every(Boolean)) throw Error("Incomplete upload. Retry before saving.");
            apply(result);
          } catch(err) { setError(err.message); }
          finally { setBusy(""); }
        }} />
    </Button>;
  }

  function single(label,url,change,category="floor-plan") {
    return <Stack spacing={1} sx={{alignItems:"flex-start"}}>
      <Typography variant="subtitle2">{label}</Typography>
      {url && <a href={url} target="_blank" rel="noreferrer">{category==="brochure"?"View PDF":category==="video"?"View MP4":<img src={url} height="76" alt={label}/>}</a>}
      <Stack direction="row" spacing={1}>
        {category==="brochure" && reviewDirty ? <Typography variant="caption">Save review to replace the PDF.</Typography> : upload(url?"Replace":"Upload",urls=>change(urls[0]),false,category)}
        {url && <Button disabled={category==="brochure" && reviewDirty} color="error" onClick={()=>change(null)}>Remove</Button>}
      </Stack>
    </Stack>;
  }

  function gallery(key,label) {
    const path = "details.gallery."+key;
    const rows = get(path) || [];
    const photos = key==="photos";
    return <Box component="details" sx={panel} key={key}>
      <summary>{label} ({rows.length})</summary>
      <Box sx={{my:2}}>{upload("Add images",urls=>set(path,photos ? mergePages(rows,urls.map(url=>({url,decision:"SELECTED",category:"gallery"}))) :
        [...new Set([...rows,...urls])]),true,photos?"gallery":key==="floor_plans"?"floor-plan":"construction")}</Box>
      <Box sx={{...grid,gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))"}}>
        {rows.map((item,i)=><Stack key={i} spacing={1} onDragOver={e=>e.preventDefault()} onDrop={e=>{
            e.preventDefault();
            const idx=e.dataTransfer.getData("application/x-"+key);
            if(idx) set(path,movePhoto(rows,Number(idx),i));
          }}>
          <Box component="img" draggable onDragStart={e=>e.dataTransfer.setData("application/x-"+key,String(i))} loading="lazy" alt={item.caption || label} src={photos?item.link:item}
            sx={{width:"100%",height:124,objectFit:"contain",bgcolor:"action.hover"}} />
          {photos && <TextField label="Caption" size="small" value={item.caption || ""}
            onChange={event=>set(path,rows.map((x,j)=>i===j?{...x,caption:event.target.value}:x))}/>}
          {photos && <>
            <TextField label="Alternative text" size="small" value={item.alt || ""}
              onChange={event=>set(path,rows.map((x,j)=>i===j?{...x,alt:event.target.value}:x))}/>
            <TextField select label="Category" size="small" value={item.category || "gallery"}
              onChange={event=>set(path,rows.map((x,j)=>i===j?{...x,category:event.target.value}:x))}>
              {categories.map(c=><MenuItem key={c} value={c}>{c}</MenuItem>)}</TextField>
          </>}
          <Button size="small" disabled={!i} onClick={()=>set(path,movePhoto(rows,i,i-1))}>Move earlier</Button>
          <Stack direction="row" sx={{justifyContent:"space-between"}}>
            {photos && <Button size="small" disabled={!i || !!busy} onClick={()=>set(path,[item,...rows.filter((_,j)=>i!==j)])}>{i?"Make cover":"Cover"}</Button>}
            <Button color="error" size="small" onClick={()=>set(path,rows.filter((_,j)=>i!==j))}>Remove</Button>
          </Stack>
        </Stack>)}
      </Box>
    </Box>;
  }

  return <Dialog open fullWidth maxWidth="md" onClose={busy?undefined:cancel}>
    <DialogTitle>{creating ? "Add project" : "Edit project"}</DialogTitle>
    <DialogContent dividers>
      {!original && !error && <LinearProgress/>}
      {original && <Box component="form" id="edit-project" onSubmit={save}>
        <Box component="fieldset" disabled={!!busy} sx={{border:0,p:0,m:0,minWidth:0,display:"grid",gap:2}}>
          {original.details && <Alert severity="info">{original.details.is_blacklisted ? "This project is blacklisted and cannot be published." :
            get("status")==="Active" ? "Saving publishes these project details. Manager, budget, deadline and notes stay private." :
            "This project will be hidden from the public catalogue."}</Alert>}
          {Object.entries(sections).map(([title,fields],index)=>{
            if(index && !original.details) return null;
            return <Box component="details" key={title} sx={panel} open={index===0 || (creating && index===1)}>
              <summary>{title}</summary>
              <Box sx={{...grid,mt:2}}>{fields.map(spec=>{
                const path = (index?"details.":"")+spec[0];
                return <Field key={path} spec={spec} value={get(path)} change={value=>set(path,value)}/>;
              })}</Box>
            </Box>;
          })}
          {original.details && <>
            <Typography fontWeight={700}>Media</Typography>
            <Box sx={grid}>
              {single("Brochure",get("details.gallery.brochure"),url=>set("details.gallery.brochure",url),"brochure")}
              {single("Developer logo",get("details.developer.logo"),url=>set("details.developer.logo",url),"logo")}
              {single("Project video (MP4)",get("details.gallery.video"),url=>set("details.gallery.video",url),"video")}
            </Box>
            {session && get("details.gallery.brochure") && <BrochureReview key={get("details.gallery.brochure")}
              session={session} onDirty={setReviewState} reviewDirty={reviewDirty} url={get("details.gallery.brochure")} photos={get("details.gallery.photos") || []}
              add={pages=>set("details.gallery.photos",mergePages(get("details.gallery.photos") || [],pages))}/>}
            {gallery("photos","Project photos")}
            {gallery("floor_plans","Floor plan images")}
            {gallery("construction_photos","Construction photos")}
            {groups.map(([key,label,noun,fields])=>{
              const path="details."+key;
              const rows=get(path) || [];
              return <Box component="details" key={key} sx={panel}>
                <summary>{label} ({rows.length})</summary>
                {rows.map((row,i)=>{
                  const change=(field,value)=>set(path,rows.map((r,j)=>i===j?withField(r,field,value):r));
                  return <Box key={i} sx={{...grid,mt:2,mb:1,pb:1,borderBottom:1,borderColor:"divider"}}>
                    {fields.map(spec=><Field key={spec[0]} spec={spec} value={readPath(row,spec[0])} change={v=>change(spec[0],v)}/>)}
                    {key==="unit_plans" && single("Plan image",row.floor_plan,url=>change("floor_plan",url))}
                    <Button color="error" sx={{justifySelf:"start"}} onClick={()=>set(path,rows.filter((_,j)=>i!==j))}>Remove {noun}</Button>
                  </Box>;
                })}
                <Button onClick={()=>set(path,[...rows,{}])}>Add {noun}</Button>
              </Box>;
            })}
          </>}
        </Box>
      </Box>}
    </DialogContent>
    {error && <Alert severity="error">{error}</Alert>}
    {busy && <Box role="status" sx={{px:3}}>{busy}<LinearProgress/></Box>}
    <DialogActions>
      <Button onClick={cancel} disabled={!!busy}>Cancel</Button>
      {reviewDirty && <Typography variant="caption">{reviewState==="preparing" ? "Adding approved pages to Project photos…" : "Save or approve the brochure review first."}</Typography>}
      <Button variant="contained" type="submit" form="edit-project" disabled={!dirty || !!busy || reviewDirty}>{creating ? "Create project" : "Save changes"}</Button>
    </DialogActions>
    <Dialog open={discard} onClose={()=>setDiscard(false)}>
      <DialogTitle>Discard unsaved changes?</DialogTitle>
      <DialogActions><Button onClick={()=>setDiscard(false)}>Keep editing</Button><Button color="error" onClick={close}>Discard</Button></DialogActions>
    </Dialog>
  </Dialog>;
}
