import {useEffect,useState} from 'react';
import {Box,Button,Dialog,DialogActions,DialogContent,DialogTitle,List,ListItemButton,ListItemText,Stack,Tab,Tabs,TextField,Typography} from '@mui/material';
import LinkIcon from '@mui/icons-material/Link';
import Quill from 'quill';
import {crmApi} from '../services/crmApi';
import {choices} from './destinations';
import LinkPreview from './LinkPreview';

const categories=['Properties','Projects','Neighbourhoods','Tools','Blogs'];
const Delta=Quill.import('delta');
const pageSize=12;

function Results({category,query,posts,currentId,selected,onChoose}){
  const remote=category==='Properties'||category==='Projects';
  const [page,setPage]=useState(0);
  const [result,setResult]=useState(null);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(!remote)return;
    const controller=new AbortController();
    const timer=setTimeout(async()=>{
      try{
        const rows=await crmApi.searchLinkTargets(category,{q:query.trim(),page,size:pageSize},controller.signal);
        if(!controller.signal.aborted)setResult({rows});
      }catch{
        if(!controller.signal.aborted)setResult({error:true});
      }
    },250);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[remote,category,query,page,attempt]);
  if(remote && !result)return <Typography role="status">Searching…</Typography>;
  if(result?.error)return <Button onClick={()=>{setResult(null);setAttempt(attempt+1);}}>Search unavailable · Retry</Button>;
  const items=choices(category,remote?result.rows:posts,currentId,query);
  const change=next=>{setResult(null);setPage(next);};
  return <>
    <List dense aria-label="Link destinations" sx={{maxHeight:240,overflowY:'auto',p:0}}>
      {items.map(item=><ListItemButton key={item.path} selected={selected?.path===item.path} onClick={()=>onChoose(item)} sx={{borderRadius:1}}>
        <ListItemText primary={item.title} secondary={item.detail}/>
      </ListItemButton>)}
      {!items.length && <Typography role="status">No matches. Try another search.</Typography>}
    </List>
    {remote && (page>0 || result.rows.length===pageSize) && <Stack direction="row" spacing={1}>
      <Button disabled={!page} onClick={()=>change(page-1)}>Previous</Button>
      <Button disabled={result.rows.length<pageSize} onClick={()=>change(page+1)}>Next</Button>
    </Stack>}
  </>;
}

function Picker({context,posts,currentId,site,close}){
  const [category,setCategory]=useState(categories[0]);
  const [query,setQuery]=useState('');
  const [selected,setSelected]=useState(null);
  const [label,setLabel]=useState('');
  const [card,setCard]=useState(!context.selectedText);
  const href=selected?site+selected.path:'';
  const text=label.trim();
  const anchor=document.createElement('a');
  anchor.setAttribute('href',href);
  anchor.textContent=text;
  const paragraph=document.createElement('p');
  if(card)paragraph.append(anchor);
  else paragraph.append(context.before,anchor,context.afterText);
  const preview=paragraph.outerHTML;
  function insert(){
    const {quill,range}=context;
    // Cards get a plain paragraph after the current line. Keep the original text.
    const index=card?context.after:range.index;
    const delta=new Delta().retain(index);
    if(!card && range.length && text===context.selectedText){
      delta.retain(range.length,{link:href});
    }else{
      if(!card)delta.delete(range.length);
      delta.insert(text,{link:href});
    }
    if(card && !context.blank)delta.insert('\n');
    quill.history.cutoff();
    quill.updateContents(delta,'user');
    quill.history.cutoff();
    close();
    quill.setSelection(index+text.length,0,'silent');
  }
  return <Dialog open fullWidth maxWidth="sm" onClose={close} aria-labelledby="internal-link-title">
    <DialogTitle id="internal-link-title">Insert internal link</DialogTitle>
    <DialogContent dividers>
      <Stack spacing={2}>
        <Tabs value={category} variant="scrollable" scrollButtons="auto" onChange={(_,next)=>{setCategory(next);setSelected(null);setQuery('');}}>
          {categories.map(name=><Tab key={name} label={name} value={name}/>)}
        </Tabs>
        <TextField autoFocus size="small" label={'Search '+category.toLowerCase()} value={query}
          onChange={e=>{setQuery(e.target.value);setSelected(null);}}/>
        <Results key={category+':'+query} {...{category,query,posts,currentId,selected}}
          onChoose={item=>{setSelected(item);setLabel(context.selectedText||item.title);}}/>
        {selected && <>
          <TextField label="Link text" value={label} size="small" onChange={e=>setLabel(e.target.value)}
            helperText={href} sx={{overflowWrap:'anywhere'}}/>
          <Stack direction="row" spacing={1}>
            <Button variant={card?'contained':'outlined'} onClick={()=>setCard(true)}>Card after paragraph</Button>
            <Button variant={!card?'contained':'outlined'} disabled={!context.inline} onClick={()=>setCard(false)}>Inline text</Button>
          </Stack>
          <Box sx={{bgcolor:'white',p:1.5,border:'1px solid',borderColor:'divider',borderRadius:2}}>
            <Typography variant="overline" color="text.secondary">Reader preview</Typography>
            {text && <LinkPreview html={preview} site={site} posts={posts}/>}
            {!context.inline && <Typography variant="caption">For an inline link, place the cursor inside a sentence or select part of it.</Typography>}
          </Box>
        </>}
      </Stack>
    </DialogContent>
    <DialogActions>
      <Button onClick={close}>Cancel</Button>
      <Button variant="contained" disabled={!selected||!text} onClick={insert}>Insert link</Button>
    </DialogActions>
  </Dialog>;
}

export default function InternalLink({editor,posts,currentId,site}){
  const [context,setContext]=useState(null);
  function open(){
    const quill=editor.current;
    if(!quill)return;
    const range=quill.getSelection(true);
    if(!range)return;
    const [line]=quill.getLine(range.index);
    const start=quill.getIndex(line);
    const end=start+line.length()-1;
    const blank=line.length()===1 && line.domNode.tagName==='P';
    // Leave surrounding whitespace outside the linked text.
    const selected=quill.getText(range);
    const singleLine=range.index+range.length<=end && selected.length===range.length;
    const selectedText=singleLine?selected.trim():'';
    const target=selectedText?{
      index:range.index+selected.length-selected.trimStart().length,
      length:selectedText.length
    }:range;
    const before=quill.getText(start,target.index-start);
    const next=target.index+target.length;
    const afterText=singleLine?quill.getText(next,end-next):'';
    const inline=singleLine && !!(before+afterText).trim();
    setContext({quill,range:target,blank,after:blank?start:end+1,inline,before,afterText,
      selectedText:inline?selectedText:''});
  }
  return <>
    <Button variant="outlined" size="small" startIcon={<LinkIcon/>} onMouseDown={e=>e.preventDefault()} onClick={open}>Internal link</Button>
    {context && <Picker {...{context,posts,currentId,site}} close={()=>setContext(null)}/>}
  </>;
}
