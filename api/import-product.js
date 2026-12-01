import {createHmac,timingSafeEqual} from 'node:crypto';
function auth(req){const [exp,sig]=((req.headers.cookie||'').match(/(?:^|; )vcr_session=([^;]+)/)?.[1]||'').split('.');if(!process.env.SESSION_SECRET||!sig||!(Number(exp)>Date.now()))return false;const a=Buffer.from(sig),b=Buffer.from(createHmac('sha256',process.env.SESSION_SECRET).update(exp).digest('hex'));return a.length===b.length&&timingSafeEqual(a,b)}
function allowed(s){const u=new URL(s);if(u.protocol!=='https:'||u.port||u.username||u.password||!(u.hostname==='meli.la'||u.hostname==='mercadolivre.com.br'||u.hostname.endsWith('.mercadolivre.com.br')))throw Error('Link não permitido');return u}
function clean(s){return String(s||'').replace(/<[^>]*>/g,' ').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").trim().slice(0,4000)}

function amount(v){if(typeof v==='string'){v=v.trim().replace(/^R\$\s*/,'');if(v.includes(','))v=v.replace(/\./g,'').replace(',','.')}const n=Number(v);return Number.isFinite(n)&&n>0?n:null}
function meta(html,key){for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const attrs={};for(const a of m[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/g))attrs[a[1].toLowerCase()]=a[3];if([attrs.property,attrs.name,attrs.itemprop].includes(key))return clean(attrs.content)}return ''}
export default async function handler(req,res){
res.setHeader('Cache-Control','no-store');
if(req.method!=='POST'||!auth(req)||req.headers.origin!=='https://vale-cada-real.vercel.app')return res.status(403).json({error:'Sessão inválida. Entre novamente.'});
try{
let u=allowed(req.body?.url),r;const signal=AbortSignal.timeout(9000);
for(let i=0;i<7;i++){r=await fetch(u,{redirect:'manual',signal,headers:{Accept:'text/html,application/xhtml+xml','Accept-Language':'pt-BR,pt;q=0.9'}});if(r.status>=300&&r.status<400){const loc=r.headers.get('location');if(!loc)break;u=allowed(new URL(loc,u).href);continue}break}
if(!r.ok)return res.status(422).json({error:'Mercado Livre não disponibilizou a página (HTTP '+r.status+'). Tente o link completo do anúncio ou preencha manualmente.'});
const html=(await r.text()).slice(0,3500000);let product;
function walk(x){if(!x||typeof x!=='object')return;if(x['@type']==='Product'||(Array.isArray(x['@type'])&&x['@type'].includes('Product')))product??=x;for(const v of Object.values(x))if(typeof v==='object')walk(v)}
for(const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{walk(JSON.parse(m[1]))}catch{}}
const offer=Array.isArray(product?.offers)?product.offers[0]:product?.offers;
const metaPrice=amount(meta(html,'product:price:amount')||meta(html,'price'));
const name=clean(product?.name||meta(html,'og:title'));
const price=(!offer?.priceCurrency||offer.priceCurrency==='BRL')?amount(offer?.price)||metaPrice:null;
if(!product&&(!name||!price))return res.status(422).json({error:'O link abriu uma página intermediária ou sem dados públicos do produto. Tente o endereço completo do anúncio no campo de importação.'});
const specs=Array.isArray(offer?.priceSpecification)?offer.priceSpecification:[offer?.priceSpecification].filter(Boolean);
const originalPrice=amount(specs.find(s=>/strikethroughprice/i.test(s.priceType||''))?.price);
const pixSpec=specs.find(s=>/\bpix\b/i.test(String(s.name||s.description||'')));
const pixPrice=amount(pixSpec?.price);
return res.json({name,description:clean(product?.description||meta(html,'og:description')),price:pixPrice||price,originalPrice,otherPrice:pixPrice&&price&&price>pixPrice?price:null,pix:pixPrice?true:null});
}catch(e){return res.status(422).json({error:e.name==='TimeoutError'?'Tempo de consulta esgotado. Tente novamente.':'Não foi possível consultar o anúncio. Confira o link ou preencha manualmente.'})}
}
