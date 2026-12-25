import directory from './directory.json' with { type: 'json' };

export const {locations} = directory;
const validSlug = value => typeof value === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
const tools = [
  ...directory.calculators.map(({key,title}) => ({
    title, detail:'Property calculator', path:`/buyer-tools/?calculator=${key}#calculate`
  })),
  ...[['compare','Compare projects'],['matches','Find matches'],['reports','Saved reports']]
    .map(([id,title]) => ({title,detail:'Buyer tools',path:'/buyer-tools/#'+id})),
  {title:'Compare neighbourhoods',detail:'Locality comparison',path:'/locations/compare/'}
];

export function choices(category, rows, currentId, query='') {
  if (category==='Properties') return rows
    .filter(p=>p.status==='AVAILABLE' && /^\d+$/.test(p.id) && (p.projectName||p.title))
    .map(p=>({title:p.projectName||p.title,detail:[p.locality,p.title,p.builderName,'#'+p.id].filter(Boolean).join(' · '),path:'/property/?id='+p.id}));
  if (category==='Projects') return rows
    .filter(p=>validSlug(p.slug) && p.name)
    .map(p=>({title:p.name,detail:[p.locality,p.developer].filter(Boolean).join(' · '),path:'/projects/'+p.slug+'/'}));
  const list=category==='Tools'?tools:category==='Neighbourhoods'?
    locations.map(l=>({title:l.name,detail:l.region+' Pune',path:'/locations/'+l.slug+'/'})):
    rows.filter(p=>p.published && p.id!==currentId && validSlug(p.slug))
      .map(p=>({title:p.title,detail:p.slug,keywords:[p.excerpt,...(p.tags||[])].join(' '),path:'/blog/'+p.slug+'/'}));
  const term=query.trim().toLowerCase().replaceAll('hinjawadi','hinjewadi');
  return list.filter(item=>[item.title,item.detail,item.keywords,item.path].join(' ').toLowerCase().includes(term));
}
