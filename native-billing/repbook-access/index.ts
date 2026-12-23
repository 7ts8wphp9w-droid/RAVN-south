// Read-only account entitlement status. No client action can grant a paid receipt.
const env=(name:string)=>Deno.env.get(name)?.trim()||'';
const base=env('SUPABASE_URL'),service=env('SUPABASE_SERVICE_ROLE_KEY'),anon=env('SUPABASE_ANON_KEY');
const origins=new Set(['https://ravnsouth.com','https://www.ravnsouth.com','capacitor://localhost','https://localhost']);
Deno.serve(async req=>{
  const origin=req.headers.get('origin');
  const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin',...(origin&&origins.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}:{})};
  const reply=(data:object,status=200)=>Response.json(data,{status,headers});
  if(origin&&!origins.has(origin))return reply({},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply({},405);
  try{
    const token=req.headers.get('authorization');
    if(!token?.startsWith('Bearer '))return reply({},401);
    const r=await fetch(base+'/auth/v1/user',{headers:{apikey:anon,Authorization:token},signal:AbortSignal.timeout(6000)});
    if(!r.ok)return reply({},401);
    const u=await r.json();
    if(typeof u.id!=='string'||!u.email_confirmed_at||typeof u.created_at!=='string'||!Number.isFinite(Date.parse(u.created_at)))return reply({},403);
    const result=await fetch(base+'/rest/v1/rpc/ravn_repbook_access_status',{method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},body:JSON.stringify({p_member:u.id,p_created:u.created_at,p_confirmed:true}),signal:AbortSignal.timeout(6000)});
    if(!result.ok)return reply({},503);
    return reply(await result.json());
  }catch{return reply({},503)}
});
