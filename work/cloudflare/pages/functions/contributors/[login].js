import {catalog} from '../../catalog.js';
import {validLogin} from '../../../../pack-schema.mjs';

export async function onRequestGet({params}){
  const name=params.login;
  if(!validLogin(name))return new Response(null,{status:404});
  const packs=(await catalog()).filter(p=>p.author.toLowerCase()===name.toLowerCase());
  if(!packs.length)return new Response(null,{status:404});
  const login=packs[0].author;
  // Labels, IDs and logins are constrained by the same schema used by the game.
  const rows=packs.map(p=>'<li><a href="/?creation='+p.id+'">'+p.id+'</a> · '+p.site+'</li>').join('');
  return new Response('<!doctype html><html lang="en-CA"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PlayUBC · @'+login+'</title><main><h1>PlayUBC · <a href="https://github.com/'+login+'">@'+login+'</a></h1><ol>'+rows+'</ol><a href="/create/">Contribute</a></main></html>',
    {headers:{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'",'cache-control':'public,max-age=60'}});
}
