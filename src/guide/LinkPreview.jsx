import DOMPurify from 'dompurify';
import {loadListingCards} from './linked-listings';
import directory from './directory.json';
import {crmApi} from '../services/crmApi';
import {useMemo,useEffect,useRef} from 'react';
import {locations} from './destinations';
import {styleLinks,updateLinkedGuides} from './reader';
import './reader.css';
import './preview.css';

export default function LinkPreview({html,posts,site}) {
  const root=useRef(null);
  const cache=useRef(new Map());
  const preview=useMemo(()=>{
    const body=DOMPurify.sanitize(html,{
      RETURN_DOM:true, ALLOW_DATA_ATTR:false,
      ALLOWED_TAGS:'p a br strong em b i u s ul ol li blockquote h1 h2 h3 h4 h5 h6 img figure figcaption table thead tbody tr th td section details summary sub sup hr'.split(' '),
      ALLOWED_ATTR:['src','href','alt','colspan','rowspan']
    });
    styleLinks(body,site,locations);
    updateLinkedGuides(body,posts.filter(p=>p.published));
    for(const node of body.querySelectorAll('a,img')){
      const attr=node.matches('img')?'src':'href';
      const value=node.getAttribute(attr);
      if(!value || !/^(https?:\/\/|\/(?![/\\]))/i.test(value) || !URL.canParse(value,site)){
        node.removeAttribute(attr);
        continue;
      }
      node.setAttribute(attr,new URL(value,site).href);
      if(attr==='href'){
        node.target='_blank';
        node.rel='noopener noreferrer';
      }
    }
    return body.innerHTML;
  },[html,posts,site]);
  useEffect(()=>{
    const target=root.current;
    target.innerHTML=preview;
    function request(path){
      const entries=cache.current;
      const previous=entries.get(path);
      if(previous && previous.expires>Date.now())return previous.promise;
      const promise=crmApi.getLinkListing(path).catch(error=>{
        entries.delete(path);
        throw error;
      });
      entries.set(path,{promise,expires:Date.now()+60000});
      return promise;
    }
    loadListingCards(target,{site,routes:directory.propertyRoutes,request,preview:true});
  },[preview,site]);
  return <div ref={root} className="journal-copy crm-guide" onError={event=>{
    if(event.target.matches('.guide-listing-photo img'))event.target.remove();
  }}/>;
}
